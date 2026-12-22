import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { SUMMARY_MAX_LENGTH } from '../../config/rules.js';
import { prisma } from '../../lib/prisma.js';
import { toDbDate } from '../../lib/time.js';
import { api, apiAs, expectApiError } from '../../test/api.js';
import {
  createAppointment,
  createDoctor,
  createPatient,
  createSpecialty,
  createUserWithoutProfile,
} from '../../test/factories.js';
import { EXAM_UPLOADS_DIR } from './service.js';

const createdUploadPaths: string[] = [];

async function createDiskExamImage(appointmentId: number, fileName: string, content: Buffer) {
  await mkdir(EXAM_UPLOADS_DIR, { recursive: true });
  const filePath = `test-p13-${appointmentId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const diskPath = join(EXAM_UPLOADS_DIR, filePath);
  await writeFile(diskPath, content);
  createdUploadPaths.push(diskPath);

  return prisma.examImage.create({
    data: {
      appointmentId,
      fileName,
      filePath,
      size: content.length,
    },
  });
}

afterEach(async () => {
  while (createdUploadPaths.length > 0) {
    const filePath = createdUploadPaths.pop();
    if (filePath) {
      await unlink(filePath).catch(() => undefined);
    }
  }
});

describe('p13-exam-results — kết quả khám bệnh nhân và tải ảnh dùng chung (Q14)', () => {
  describe('GET /api/me/exam-results', () => {
    it('kiểm tra 401/403 và trả [] khi bệnh nhân chưa có hồ sơ hoặc chưa có kết quả', async () => {
      const { user: doctorUser } = await createDoctor();
      const { user: noProfileUser } = await createUserWithoutProfile();
      const { user: patientUser } = await createPatient();

      expectApiError(await api().get('/api/me/exam-results'), 401, 'UNAUTHENTICATED');
      expectApiError(await apiAs(doctorUser).get('/api/me/exam-results'), 403, 'FORBIDDEN');

      const noProfileRes = await apiAs(noProfileUser).get('/api/me/exam-results');
      expect(noProfileRes.status).toBe(200);
      expect(noProfileRes.body).toEqual([]);

      const emptyRes = await apiAs(patientUser).get('/api/me/exam-results');
      expect(emptyRes.status).toBe(200);
      expect(emptyRes.body).toEqual([]);
    });

    it('chỉ hiện lượt đã có ExamResult (bỏ qua lượt COMPLETED chưa nhập kết quả theo 5.6), mới nhất lên trước và cắt summary đúng 5.1', async () => {
      const sp1 = await createSpecialty({ name: 'Nội tổng quát', price: 150_000 });
      const sp2 = await createSpecialty({ name: 'Thần kinh', price: 300_000 });
      const { doctor: d1 } = await createDoctor({
        specialty: sp1,
        title: 'BS.',
        fullName: 'Nguyễn Văn An',
      });
      const { doctor: d2 } = await createDoctor({
        specialty: sp2,
        title: 'ThS. BS.',
        fullName: 'Trịnh Minh Khôi',
      });
      const { user: patientUser, patient } = await createPatient();
      const { patient: otherPatient } = await createPatient();

      // Lượt COMPLETED nhưng chưa có ExamResult -> KHÔNG được xuất hiện (mục 5.6)
      await createAppointment({
        patient,
        doctor: d1,
        date: '2026-12-14',
        status: 'PAID',
        visitStatus: 'COMPLETED',
      });

      // Lượt cũ hơn có ExamResult + 2 thuốc + 1 ảnh
      const olderAppt = await createAppointment({
        patient,
        doctor: d1,
        date: '2026-12-08',
        status: 'PAID',
        visitStatus: 'COMPLETED',
      });
      await prisma.examResult.create({
        data: {
          appointmentId: olderAppt.id,
          resultText: 'Viêm họng cấp\nUống nhiều nước ấm.',
          prescriptionItems: {
            create: [
              { name: 'Thuốc 1', dosage: '1 viên', instructions: '', sortOrder: 0 },
              { name: 'Thuốc 2', dosage: '2 viên', instructions: '', sortOrder: 1 },
            ],
          },
        },
      });
      await createDiskExamImage(olderAppt.id, 'hong.jpg', Buffer.from([0xff, 0xd8, 0xff, 0x01]));

      // Lượt mới hơn có ExamResult dòng đầu dài > 80 ký tự
      const newerAppt = await createAppointment({
        patient,
        doctor: d2,
        date: '2026-12-12',
        status: 'PAID',
        visitStatus: 'COMPLETED',
      });
      const longFirstLine = 'A'.repeat(SUMMARY_MAX_LENGTH + 15);
      await prisma.examResult.create({
        data: {
          appointmentId: newerAppt.id,
          resultText: `\n${longFirstLine}\nDòng thứ hai.`,
        },
      });

      // Lượt của bệnh nhân khác -> không được trộn vào danh sách
      const otherAppt = await createAppointment({
        patient: otherPatient,
        doctor: d1,
        date: '2026-12-15',
        status: 'PAID',
        visitStatus: 'COMPLETED',
      });
      await prisma.examResult.create({
        data: { appointmentId: otherAppt.id, resultText: 'Kết quả người khác.' },
      });

      const res = await apiAs(patientUser).get('/api/me/exam-results');
      expect(res.status).toBe(200);
      expect(res.body).toEqual([
        {
          appointmentId: newerAppt.id,
          date: '2026-12-12',
          specialty: { id: sp2.id, name: 'Thần kinh' },
          doctorName: 'ThS. BS. Trịnh Minh Khôi',
          summary: `${'A'.repeat(SUMMARY_MAX_LENGTH)}…`,
          imageCount: 0,
          medicationCount: 0,
        },
        {
          appointmentId: olderAppt.id,
          date: '2026-12-08',
          specialty: { id: sp1.id, name: 'Nội tổng quát' },
          doctorName: 'BS. Nguyễn Văn An',
          summary: 'Viêm họng cấp',
          imageCount: 1,
          medicationCount: 2,
        },
      ]);
    });
  });

  describe('GET /api/me/exam-results/:appointmentId', () => {
    it('kiểm tra 401/403/400/404 và trả 200 đủ thông tin kết quả, đơn thuốc, ảnh và ngày tái khám', async () => {
      const specialty = await createSpecialty({ name: 'Tim mạch', price: 150_000 });
      const { user: doctorUser, doctor } = await createDoctor({
        specialty,
        title: 'BS. CKII',
        fullName: 'Lê Hoàng Nam',
        room: 'P.302',
      });
      const { user: patientUser, patient } = await createPatient();
      const { user: otherPatientUser } = await createPatient();
      const { user: noProfileUser } = await createUserWithoutProfile();

      const completedNoResult = await createAppointment({
        patient,
        doctor,
        date: '2026-12-09',
        status: 'PAID',
        visitStatus: 'COMPLETED',
      });

      const appt = await createAppointment({
        patient,
        doctor,
        date: '2026-12-12',
        timeSlot: '13:00',
        status: 'PAID',
        visitStatus: 'COMPLETED',
      });
      await prisma.examResult.create({
        data: {
          appointmentId: appt.id,
          resultText: 'Huyết áp ổn định.',
          labResults: 'Cholesterol toàn phần: 4.8 mmol/L',
          followUpDate: toDbDate('2026-12-23'),
          prescriptionItems: {
            create: [
              { name: 'Thuốc B', dosage: '1 viên/tối', instructions: 'Sau ăn', sortOrder: 1 },
              { name: 'Thuốc A', dosage: '1 viên/sáng', instructions: 'Trước ăn', sortOrder: 0 },
            ],
          },
        },
      });
      const img = await createDiskExamImage(
        appt.id,
        'sieu-am-tim.jpg',
        Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x11, 0x22]),
      );

      expectApiError(await api().get(`/api/me/exam-results/${appt.id}`), 401, 'UNAUTHENTICATED');
      expectApiError(
        await apiAs(doctorUser).get(`/api/me/exam-results/${appt.id}`),
        403,
        'FORBIDDEN',
      );
      expectApiError(
        await apiAs(otherPatientUser).get(`/api/me/exam-results/${appt.id}`),
        403,
        'FORBIDDEN',
      );
      expectApiError(
        await apiAs(noProfileUser).get(`/api/me/exam-results/${appt.id}`),
        403,
        'FORBIDDEN',
      );
      expectApiError(
        await apiAs(patientUser).get('/api/me/exam-results/abc'),
        400,
        'VALIDATION_ERROR',
        ['appointmentId'],
      );
      expectApiError(
        await apiAs(patientUser).get('/api/me/exam-results/0'),
        400,
        'VALIDATION_ERROR',
        ['appointmentId'],
      );
      expectApiError(await apiAs(patientUser).get('/api/me/exam-results/999999'), 404, 'NOT_FOUND');
      expectApiError(
        await apiAs(patientUser).get(`/api/me/exam-results/${completedNoResult.id}`),
        404,
        'NOT_FOUND',
      );

      const res = await apiAs(patientUser).get(`/api/me/exam-results/${appt.id}`);
      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        appointmentId: appt.id,
        date: '2026-12-12',
        timeSlot: '13:00',
        specialty: { id: specialty.id, name: 'Tim mạch' },
        doctor: {
          id: doctor.id,
          fullName: 'Lê Hoàng Nam',
          title: 'BS. CKII',
          room: 'P.302',
        },
        resultText: 'Huyết áp ổn định.',
        labResults: 'Cholesterol toàn phần: 4.8 mmol/L',
        images: [
          {
            id: img.id,
            name: 'sieu-am-tim',
            fileName: 'sieu-am-tim.jpg',
            size: 6,
            url: `/api/files/exam-images/${img.id}`,
          },
        ],
        prescription: [
          {
            id: expect.any(Number),
            name: 'Thuốc A',
            dosage: '1 viên/sáng',
            instructions: 'Trước ăn',
          },
          {
            id: expect.any(Number),
            name: 'Thuốc B',
            dosage: '1 viên/tối',
            instructions: 'Sau ăn',
          },
        ],
        followUpDate: '2026-12-23',
      });
    });
  });

  describe('GET /api/files/exam-images/:imageId', () => {
    it('phân quyền chặt theo mục 5.9 & 5.34 (kể cả bác sĩ khác từng có phiếu đã thanh toán với bệnh nhân) và trả nhị phân JPG', async () => {
      const { user: patientUser, patient } = await createPatient();
      const { user: otherPatientUser } = await createPatient();
      const { user: noProfileUser } = await createUserWithoutProfile();

      const { user: doctorAUser, doctor: doctorA } = await createDoctor();
      const { user: doctorBUser, doctor: doctorB } = await createDoctor();
      const { user: doctorCUser, doctor: doctorC } = await createDoctor();

      // Lượt khám với Bác sĩ A có tải ảnh
      const apptWithDoctorA = await createAppointment({
        patient,
        doctor: doctorA,
        date: '2026-12-10',
        status: 'PAID',
      });
      const jpgBytes = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
      const img = await createDiskExamImage(apptWithDoctorA.id, 'ket-qua-xquang.jpg', jpgBytes);

      // Bác sĩ B từng có phiếu đã thanh toán (kể cả đã hủy sau thanh toán) với cùng bệnh nhân -> được xem ảnh (5.9 & 5.34)
      await createAppointment({
        patient,
        doctor: doctorB,
        date: '2026-12-12',
        status: 'CANCELLED',
        paid: true,
      });

      // Bác sĩ C chỉ có phiếu PENDING_PAYMENT (chưa thanh toán) với bệnh nhân -> KHÔNG được xem (403 FORBIDDEN)
      await createAppointment({
        patient,
        doctor: doctorC,
        date: '2026-12-14',
        status: 'PENDING_PAYMENT',
      });

      // Bản ghi ảnh nhưng không có tệp vật lý trên đĩa -> 404 NOT_FOUND
      const missingDiskImg = await prisma.examImage.create({
        data: {
          appointmentId: apptWithDoctorA.id,
          fileName: 'thieu.jpg',
          filePath: 'khong-ton-tai-tren-dia.jpg',
          size: 100,
        },
      });

      expectApiError(await api().get(`/api/files/exam-images/${img.id}`), 401, 'UNAUTHENTICATED');
      expectApiError(
        await apiAs(patientUser).get('/api/files/exam-images/abc'),
        400,
        'VALIDATION_ERROR',
        ['imageId'],
      );
      expectApiError(
        await apiAs(patientUser).get('/api/files/exam-images/0'),
        400,
        'VALIDATION_ERROR',
        ['imageId'],
      );
      expectApiError(
        await apiAs(patientUser).get('/api/files/exam-images/999999'),
        404,
        'NOT_FOUND',
      );
      expectApiError(
        await apiAs(patientUser).get(`/api/files/exam-images/${missingDiskImg.id}`),
        404,
        'NOT_FOUND',
      );

      expectApiError(
        await apiAs(otherPatientUser).get(`/api/files/exam-images/${img.id}`),
        403,
        'FORBIDDEN',
      );
      expectApiError(
        await apiAs(noProfileUser).get(`/api/files/exam-images/${img.id}`),
        403,
        'FORBIDDEN',
      );
      expectApiError(
        await apiAs(doctorCUser).get(`/api/files/exam-images/${img.id}`),
        403,
        'FORBIDDEN',
      );

      for (const viewerUser of [patientUser, doctorAUser, doctorBUser]) {
        const res = await apiAs(viewerUser).get(`/api/files/exam-images/${img.id}`);
        expect(res.status).toBe(200);
        expect(res.headers['content-type']).toContain('image/jpeg');
        expect(res.headers['cache-control']).toBe('private, no-store');
        expect(Buffer.isBuffer(res.body)).toBe(true);
        expect((res.body as Buffer).equals(jpgBytes)).toBe(true);
      }
    });
  });
});
