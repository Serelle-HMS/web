import { access, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { MAX_IMAGES_PER_VISIT, MAX_IMAGE_SIZE_BYTES } from '../../config/rules.js';
import { prisma } from '../../lib/prisma.js';
import { api, apiAs, expectApiError } from '../../test/api.js';
import {
  createAppointment,
  createDoctor,
  createPatient,
  createSpecialty,
} from '../../test/factories.js';
import { outbox } from '../../test/mail.js';
import { examResultRouter } from './routes.js';
import { EXAM_UPLOADS_DIR } from './service.js';

function createJpegBuffer(size = 64): Buffer {
  const buf = Buffer.alloc(size, 0xaa);
  buf[0] = 0xff;
  buf[1] = 0xd8;
  buf[2] = 0xff;
  buf[3] = 0xe0;
  return buf;
}

afterEach(async () => {
  const images = await prisma.examImage.findMany({
    select: { filePath: true },
  });
  await Promise.all(
    images.map((img) => unlink(join(EXAM_UPLOADS_DIR, img.filePath)).catch(() => undefined)),
  );
});

describe('d5-exam-result — nhập kết quả khám và ảnh đính kèm', () => {
  describe('GET /api/doctor/appointments/:id/exam-result', () => {
    it('kiểm tra phân quyền 401/403, lỗi 400 cho id sai hoặc phiếu chưa thanh toán/đã hủy, và 404', async () => {
      const { user: patientUser, patient } = await createPatient();
      const { user: doctorUser, doctor } = await createDoctor();
      const { user: otherDoctorUser } = await createDoctor();

      const paidAppt = await createAppointment({
        patient,
        doctor,
        date: '2026-12-15',
        status: 'PAID',
      });
      const pendingAppt = await createAppointment({
        patient,
        doctor,
        date: '2026-12-16',
        status: 'PENDING_PAYMENT',
      });
      const cancelledAppt = await createAppointment({
        patient,
        doctor,
        date: '2026-12-17',
        status: 'CANCELLED',
        paid: true,
      });

      expectApiError(
        await api().get(`/api/doctor/appointments/${paidAppt.id}/exam-result`),
        401,
        'UNAUTHENTICATED',
      );
      expectApiError(
        await apiAs(patientUser).get(`/api/doctor/appointments/${paidAppt.id}/exam-result`),
        403,
        'FORBIDDEN',
      );
      expectApiError(
        await apiAs(otherDoctorUser).get(`/api/doctor/appointments/${paidAppt.id}/exam-result`),
        403,
        'FORBIDDEN',
      );
      expectApiError(
        await apiAs(doctorUser).get('/api/doctor/appointments/abc/exam-result'),
        400,
        'VALIDATION_ERROR',
        ['id'],
      );
      expectApiError(
        await apiAs(doctorUser).get('/api/doctor/appointments/999999/exam-result'),
        404,
        'NOT_FOUND',
      );
      expectApiError(
        await apiAs(doctorUser).get(`/api/doctor/appointments/${pendingAppt.id}/exam-result`),
        400,
        'VALIDATION_ERROR',
      );
      expectApiError(
        await apiAs(doctorUser).get(`/api/doctor/appointments/${cancelledAppt.id}/exam-result`),
        400,
        'VALIDATION_ERROR',
      );
    });

    it('giữ đúng tên tệp tiếng Việt khi tải ảnh lên', async () => {
      const { patient } = await createPatient();
      const { user: doctorUser, doctor } = await createDoctor();
      const appt = await createAppointment({
        patient,
        doctor,
        date: '2026-12-15',
        status: 'PAID',
      });

      const uploadRes = await apiAs(doctorUser)
        .post(`/api/doctor/appointments/${appt.id}/images`)
        .attach('images', createJpegBuffer(128), {
          filename: 'ảnh siêu âm ổ bụng.jpg',
          contentType: 'image/jpeg',
        });

      expect(uploadRes.status).toBe(201);
      expect(uploadRes.body[0]).toMatchObject({
        name: 'ảnh siêu âm ổ bụng',
        fileName: 'ảnh siêu âm ổ bụng.jpg',
      });
    });

    it('chưa lưu kết quả trả về trường rỗng (createdAt: null) nhưng vẫn kèm ảnh đã tải lên', async () => {
      const { patient } = await createPatient();
      const { user: doctorUser, doctor } = await createDoctor();
      const appt = await createAppointment({
        patient,
        doctor,
        date: '2026-12-15',
        status: 'PAID',
      });

      const uploadRes = await apiAs(doctorUser)
        .post(`/api/doctor/appointments/${appt.id}/images`)
        .attach('images', createJpegBuffer(128), {
          filename: 'phim-chup.jpg',
          contentType: 'image/jpeg',
        });
      expect(uploadRes.status).toBe(201);

      const getRes = await apiAs(doctorUser).get(`/api/doctor/appointments/${appt.id}/exam-result`);
      expect(getRes.status).toBe(200);
      expect(getRes.body).toEqual({
        appointmentId: appt.id,
        resultText: '',
        labResults: null,
        followUpDate: null,
        prescription: [],
        images: [
          {
            id: uploadRes.body[0].id,
            name: 'phim-chup',
            fileName: 'phim-chup.jpg',
            size: 128,
            url: `/api/files/exam-images/${uploadRes.body[0].id}`,
          },
        ],
        createdAt: null,
        updatedAt: null,
      });
    });
  });

  describe('PUT /api/doctor/appointments/:id/exam-result', () => {
    it('từ chối dữ liệu thiếu resultText hoặc followUpDate vi phạm quy tắc', async () => {
      const { patient } = await createPatient();
      const { user: doctorUser, doctor } = await createDoctor();
      const appt = await createAppointment({
        patient,
        doctor,
        date: '2026-12-15',
        status: 'PAID',
      });

      expectApiError(
        await apiAs(doctorUser)
          .put(`/api/doctor/appointments/${appt.id}/exam-result`)
          .send({ resultText: '   ' }),
        400,
        'VALIDATION_ERROR',
        ['resultText'],
      );

      // Trùng ngày khám
      expectApiError(
        await apiAs(doctorUser)
          .put(`/api/doctor/appointments/${appt.id}/exam-result`)
          .send({ resultText: 'Ổn định', followUpDate: '2026-12-15' }),
        400,
        'VALIDATION_ERROR',
        ['followUpDate'],
      );

      // Rơi vào Thứ 7 (2026-12-19)
      expectApiError(
        await apiAs(doctorUser)
          .put(`/api/doctor/appointments/${appt.id}/exam-result`)
          .send({ resultText: 'Ổn định', followUpDate: '2026-12-19' }),
        400,
        'VALIDATION_ERROR',
        ['followUpDate'],
      );

      // Quá 180 ngày
      expectApiError(
        await apiAs(doctorUser)
          .put(`/api/doctor/appointments/${appt.id}/exam-result`)
          .send({ resultText: 'Ổn định', followUpDate: '2027-06-15' }),
        400,
        'VALIDATION_ERROR',
        ['followUpDate'],
      );
    });

    it('lưu kết quả (kể cả ngày cũ -> COMPLETED), tạo thông báo không nhân đôi (5.36), gửi email tái khám theo 5.28 và giữ nguyên MedicationReminder', async () => {
      const specialty = await createSpecialty({ name: 'Tim mạch', price: 150_000 });
      const { user: doctorUser, doctor } = await createDoctor({ specialty });
      const { user: patientUser, patient } = await createPatient({ email: 'bn.d5@serelle.test' });
      const appt = await createAppointment({
        patient,
        doctor,
        date: '2026-12-08',
        status: 'PAID',
        visitStatus: 'IN_PROGRESS',
      });

      // Tạo sẵn lịch nhắc thuốc để kiểm tra sửa đơn thuốc không đụng MedicationReminder
      const existingReminder = await prisma.medicationReminder.create({
        data: {
          patientId: patient.id,
          appointmentId: appt.id,
          time: '08:00',
          enabled: true,
          medications: [{ name: 'Thuốc cũ giữ nguyên', dosage: '1 viên', instructions: '' }],
        },
      });

      const secretDiagnosis = 'CHAN_DOAN_CHI_TIET_KHONG_DUOC_GUI_MAIL';
      const firstPut = await apiAs(doctorUser)
        .put(`/api/doctor/appointments/${appt.id}/exam-result`)
        .send({
          resultText: secretDiagnosis,
          labResults: 'Điện tâm đồ bình thường',
          followUpDate: '2026-12-22',
          prescription: [
            { name: 'Aspirin 81mg', dosage: '1 viên/ngày', instructions: 'Sau ăn sáng' },
            { name: 'Atorvastatin 10mg', dosage: '1 viên/tối', instructions: '' },
          ],
        });

      expect(firstPut.status).toBe(200);
      expect(firstPut.body).toMatchObject({
        appointmentId: appt.id,
        resultText: secretDiagnosis,
        labResults: 'Điện tâm đồ bình thường',
        followUpDate: '2026-12-22',
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      });
      expect(firstPut.body.prescription).toHaveLength(2);

      const patientResultPath = `/api/me/exam-results/${appt.id}`;
      const patientResult = await apiAs(patientUser).get(patientResultPath);
      expect(patientResult.status).toBe(200);
      expect(patientResult.body).toMatchObject({
        appointmentId: appt.id,
        resultText: secretDiagnosis,
        followUpDate: '2026-12-22',
        prescription: [
          { name: 'Aspirin 81mg', dosage: '1 viên/ngày' },
          { name: 'Atorvastatin 10mg', dosage: '1 viên/tối' },
        ],
      });
      const { user: anotherPatient } = await createPatient();
      expectApiError(await apiAs(anotherPatient).get(patientResultPath), 403, 'FORBIDDEN');

      const updatedAppt = await prisma.appointment.findUnique({ where: { id: appt.id } });
      expect(updatedAppt?.visitStatus).toBe('COMPLETED');

      const notifsAfterFirst = await prisma.notification.findMany({
        where: { patientId: patient.id },
        orderBy: { id: 'asc' },
      });
      expect(notifsAfterFirst.map((n) => n.type)).toEqual(['RESULT_READY', 'FOLLOW_UP']);

      expect(outbox).toHaveLength(1);
      expect(outbox[0].to).toBe('bn.d5@serelle.test');
      expect(outbox[0].html).toContain('22/12/2026');
      expect(outbox[0].html).toContain('Tim mạch');
      expect(outbox[0].html).not.toContain(secretDiagnosis);

      // Lần sửa 2: thay đơn thuốc, giữ nguyên ngày tái khám -> không thêm RESULT_READY hay FOLLOW_UP
      const secondPut = await apiAs(doctorUser)
        .put(`/api/doctor/appointments/${appt.id}/exam-result`)
        .send({
          resultText: 'Cập nhật kết quả lần 2',
          labResults: null,
          followUpDate: '2026-12-22',
          prescription: [{ name: 'Thuốc mới', dosage: '2 viên/ngày' }],
        });

      expect(secondPut.status).toBe(200);
      expect(secondPut.body.prescription).toHaveLength(1);
      expect(secondPut.body.prescription[0]).toMatchObject({
        name: 'Thuốc mới',
        dosage: '2 viên/ngày',
        instructions: '',
      });
      expect(await prisma.notification.count({ where: { patientId: patient.id } })).toBe(2);
      expect(outbox).toHaveLength(1);

      const reminderAfter = await prisma.medicationReminder.findUnique({
        where: { id: existingReminder.id },
      });
      expect(reminderAfter?.medications).toEqual([
        { name: 'Thuốc cũ giữ nguyên', dosage: '1 viên', instructions: '' },
      ]);

      // Lần sửa 3: đổi sang ngày tái khám mới -> tạo thêm FOLLOW_UP và gửi email mới (mục 5.28)
      const thirdPut = await apiAs(doctorUser)
        .put(`/api/doctor/appointments/${appt.id}/exam-result`)
        .send({
          resultText: 'Cập nhật kết quả lần 2',
          followUpDate: '2026-12-29',
          prescription: [],
        });
      expect(thirdPut.status).toBe(200);
      expect(await prisma.notification.count({ where: { patientId: patient.id } })).toBe(3);
      expect(outbox).toHaveLength(2);
      expect(outbox[1].html).toContain('29/12/2026');
      expect(outbox[1].html).toContain('Tim mạch');
    });
  });

  describe('POST/DELETE images và Q14', () => {
    it('tải lên nhiều ảnh JPG, xóa ảnh thật trên đĩa và chặn ảnh sai định dạng/quá dung lượng/quá 10 ảnh', async () => {
      const { patient } = await createPatient();
      const { user: doctorUser, doctor } = await createDoctor();
      const { user: otherDoctorUser } = await createDoctor();
      const appt = await createAppointment({
        patient,
        doctor,
        date: '2026-12-15',
        status: 'PAID',
      });
      const otherAppt = await createAppointment({
        patient,
        doctor,
        date: '2026-12-16',
        status: 'PAID',
      });

      // Gửi rỗng, ảnh PNG hoặc file giả .jpg đều trả 400 FILE_INVALID
      expectApiError(
        await apiAs(doctorUser).post(`/api/doctor/appointments/${appt.id}/images`),
        400,
        'FILE_INVALID',
      );

      expectApiError(
        await apiAs(doctorUser)
          .post(`/api/doctor/appointments/${appt.id}/images`)
          .attach('images', Buffer.from([0x89, 0x50, 0x4e, 0x47]), {
            filename: 'anh.png',
            contentType: 'image/png',
          }),
        400,
        'FILE_INVALID',
      );

      expectApiError(
        await apiAs(doctorUser)
          .post(`/api/doctor/appointments/${appt.id}/images`)
          .attach('images', Buffer.from('khong phai jpeg'), {
            filename: 'gia.jpg',
            contentType: 'image/jpeg',
          }),
        400,
        'FILE_INVALID',
      );

      expectApiError(
        await apiAs(doctorUser)
          .post(`/api/doctor/appointments/${appt.id}/images`)
          .attach('images', createJpegBuffer(MAX_IMAGE_SIZE_BYTES + 10), {
            filename: 'nang.jpg',
            contentType: 'image/jpeg',
          }),
        400,
        'FILE_INVALID',
      );

      // Tải lên nhiều ảnh JPG hợp lệ -> 201
      const uploadRes = await apiAs(doctorUser)
        .post(`/api/doctor/appointments/${appt.id}/images`)
        .attach('images', createJpegBuffer(80), {
          filename: 'xquang-1.jpg',
          contentType: 'image/jpeg',
        })
        .attach('images', createJpegBuffer(96), {
          filename: 'xquang-2.jpeg',
          contentType: 'image/jpeg',
        });

      expect(uploadRes.status).toBe(201);
      expect(uploadRes.body).toHaveLength(2);
      expect(uploadRes.body[0]).toMatchObject({
        id: expect.any(Number),
        name: 'xquang-1',
        fileName: 'xquang-1.jpg',
        size: 80,
        url: `/api/files/exam-images/${uploadRes.body[0].id}`,
      });

      const firstImgRow = await prisma.examImage.findUnique({
        where: { id: uploadRes.body[0].id },
      });
      expect(firstImgRow).not.toBeNull();
      await expect(access(join(EXAM_UPLOADS_DIR, firstImgRow!.filePath))).resolves.toBeUndefined();

      // Q14: d5-exam-result không khai báo route GET /api/files/exam-images/:imageId;
      // sau khi SE-59 đã gộp vào main, route ảnh dùng chung trả 200 (image/jpeg) cho bác sĩ sở hữu.
      const registeredPaths = (
        examResultRouter.stack as Array<{ route?: { path?: string | string[] } }>
      ).flatMap((layer) => {
        const path = layer.route?.path;
        if (typeof path === 'string') return [path];
        if (Array.isArray(path)) return path;
        return [];
      });
      expect(
        registeredPaths.some((path) => path.includes('exam-images') || path.includes('files')),
      ).toBe(false);

      const fileRes = await apiAs(doctorUser).get(`/api/files/exam-images/${uploadRes.body[0].id}`);
      expect(fileRes.status).toBe(200);
      expect(fileRes.headers['content-type']).toContain('image/jpeg');

      // Tải thêm vượt quá 10 ảnh -> 400 FILE_INVALID
      let batchReq = apiAs(doctorUser).post(`/api/doctor/appointments/${appt.id}/images`);
      for (let i = 0; i < MAX_IMAGES_PER_VISIT - 1; i += 1) {
        batchReq = batchReq.attach('images', createJpegBuffer(32), {
          filename: `extra-${i}.jpg`,
          contentType: 'image/jpeg',
        });
      }
      expectApiError(await batchReq, 400, 'FILE_INVALID');

      // Xóa nhầm lượt khác -> 404, bác sĩ khác -> 403
      expectApiError(
        await apiAs(doctorUser).delete(
          `/api/doctor/appointments/${otherAppt.id}/images/${uploadRes.body[0].id}`,
        ),
        404,
        'NOT_FOUND',
      );
      expectApiError(
        await apiAs(otherDoctorUser).delete(
          `/api/doctor/appointments/${appt.id}/images/${uploadRes.body[0].id}`,
        ),
        403,
        'FORBIDDEN',
      );

      // Xóa ảnh thành công -> 204 và mất cả DB lẫn file trên đĩa
      const deleteRes = await apiAs(doctorUser).delete(
        `/api/doctor/appointments/${appt.id}/images/${uploadRes.body[0].id}`,
      );
      expect(deleteRes.status).toBe(204);
      expect(await prisma.examImage.findUnique({ where: { id: uploadRes.body[0].id } })).toBeNull();
      await expect(access(join(EXAM_UPLOADS_DIR, firstImgRow!.filePath))).rejects.toThrow();
    });
  });
});
