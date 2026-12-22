import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { PAGE_SIZE } from '../../config/rules.js';
import { prisma } from '../../lib/prisma.js';
import { toDbDate } from '../../lib/time.js';
import { api, apiAs, expectApiError } from '../../test/api.js';
import { createAppointment, createDoctor, createPatient } from '../../test/factories.js';
import { freezeTime } from '../../test/time.js';

const UPLOADS_DIR = fileURLToPath(new URL('../../../uploads', import.meta.url));
const MIN_JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);

describe('d5c-lab-results — kết quả cận lâm sàng', () => {
  describe('GET /api/doctor/lab-results', () => {
    it('kiểm tra 401/403 và 400 VALIDATION_ERROR với query không hợp lệ', async () => {
      const { user: patientUser } = await createPatient();
      const { user: doctorUser } = await createDoctor();

      expectApiError(await api().get('/api/doctor/lab-results'), 401, 'UNAUTHENTICATED');
      expectApiError(await apiAs(patientUser).get('/api/doctor/lab-results'), 403, 'FORBIDDEN');
      expectApiError(
        await apiAs(doctorUser).get('/api/doctor/lab-results?filter=INVALID'),
        400,
        'VALIDATION_ERROR',
        ['filter'],
      );
      expectApiError(
        await apiAs(doctorUser).get('/api/doctor/lab-results?page=0'),
        400,
        'VALIDATION_ERROR',
        ['page'],
      );
      expectApiError(
        await apiAs(doctorUser).get('/api/doctor/lab-results?page=abc'),
        400,
        'VALIDATION_ERROR',
        ['page'],
      );
    });

    it('áp dụng phạm vi 5.20, bộ lọc HAS_IMAGES / FOLLOW_UP (5.35) và kiểm tra quyền tải ảnh SE-59', async () => {
      freezeTime('2026-12-20T09:00:00+07:00');

      const { user: doctorAUser, doctor: doctorA } = await createDoctor();
      const { user: doctorBUser, doctor: doctorB } = await createDoctor();
      const { patient } = await createPatient({
        fullName: 'Đỗ Thanh Tú',
        patientCode: 'BN000303',
      });

      const fileNameOnDisk = `test-d5c-${randomUUID()}.jpg`;
      const fullFilePath = join(UPLOADS_DIR, fileNameOnDisk);
      await mkdir(UPLOADS_DIR, { recursive: true });
      await writeFile(fullFilePath, MIN_JPEG);

      try {
        // 1. Có cả labResults + ảnh + tái khám tương lai (2026-12-25) -> ALL, HAS_IMAGES, FOLLOW_UP
        const apptBoth = await createAppointment({
          patient,
          doctor: doctorA,
          date: '2026-12-18',
          status: 'PAID',
        });
        await prisma.examResult.create({
          data: {
            appointmentId: apptBoth.id,
            resultText: 'Viêm phổi nhẹ.',
            labResults: 'X-quang mờ đáy phổi phải.',
            followUpDate: toDbDate('2026-12-25'),
          },
        });
        const imgBoth = await prisma.examImage.create({
          data: {
            appointmentId: apptBoth.id,
            fileName: 'x-quang-phoi.jpg',
            filePath: fileNameOnDisk,
            size: MIN_JPEG.length,
          },
        });

        // 2. Chỉ có ảnh, chưa có ExamResult -> ALL, HAS_IMAGES (theo 5.20)
        const apptImageOnly = await createAppointment({
          patient,
          doctor: doctorA,
          date: '2026-12-20',
          status: 'PAID',
        });
        const imgOnly = await prisma.examImage.create({
          data: {
            appointmentId: apptImageOnly.id,
            fileName: 'sieu-am-bung.jpeg',
            filePath: fileNameOnDisk,
            size: MIN_JPEG.length,
          },
        });

        // 3. Chỉ có labResults + tái khám đúng hôm nay (2026-12-20) -> ALL, FOLLOW_UP
        const apptTextTodayFollowUp = await createAppointment({
          patient,
          doctor: doctorA,
          date: '2026-12-16',
          status: 'PAID',
        });
        await prisma.examResult.create({
          data: {
            appointmentId: apptTextTodayFollowUp.id,
            resultText: 'Theo dõi đường huyết.',
            labResults: 'HbA1c 6.4%',
            followUpDate: toDbDate('2026-12-20'),
          },
        });

        // 4. Chỉ có labResults + tái khám hôm qua (2026-12-19) -> ALL (KHÔNG thuộc FOLLOW_UP)
        const apptTextPastFollowUp = await createAppointment({
          patient,
          doctor: doctorA,
          date: '2026-12-12',
          status: 'CANCELLED',
          paid: true,
        });
        await prisma.examResult.create({
          data: {
            appointmentId: apptTextPastFollowUp.id,
            resultText: 'Kiểm tra mỡ máu.',
            labResults: 'Cholesterol bình thường',
            followUpDate: toDbDate('2026-12-19'),
          },
        });

        // 5. Có ExamResult + tái khám tương lai nhưng labResults null và 0 ảnh -> NGOÀI phạm vi 5.20
        const apptOutsideScope = await createAppointment({
          patient,
          doctor: doctorA,
          date: '2026-12-19',
          status: 'PAID',
        });
        await prisma.examResult.create({
          data: {
            appointmentId: apptOutsideScope.id,
            resultText: 'Khám thường, không làm cận lâm sàng.',
            labResults: null,
            followUpDate: toDbDate('2026-12-28'),
          },
        });

        // 6. Lượt PENDING_PAYMENT có labResults -> NGOÀI phạm vi
        const apptPending = await createAppointment({
          patient,
          doctor: doctorA,
          date: '2026-12-20',
          status: 'PENDING_PAYMENT',
        });
        await prisma.examResult.create({
          data: {
            appointmentId: apptPending.id,
            resultText: 'Nháp.',
            labResults: 'Chưa thanh toán',
          },
        });

        // 7. Lượt của bác sĩ B -> NGOÀI phạm vi bác sĩ A
        const { patient: patientOnlyB } = await createPatient();
        const apptDoctorB = await createAppointment({
          patient: patientOnlyB,
          doctor: doctorB,
          date: '2026-12-20',
          status: 'PAID',
        });
        await prisma.examResult.create({
          data: {
            appointmentId: apptDoctorB.id,
            resultText: 'Kết quả bác sĩ khác.',
            labResults: 'BC 10 G/L',
          },
        });
        const imgDoctorB = await prisma.examImage.create({
          data: {
            appointmentId: apptDoctorB.id,
            fileName: 'bs-b.jpg',
            filePath: fileNameOnDisk,
            size: MIN_JPEG.length,
          },
        });

        // Kiểm tra ALL
        const allRes = await apiAs(doctorAUser).get('/api/doctor/lab-results');
        expect(allRes.status).toBe(200);
        expect(allRes.body).toEqual({
          counts: { all: 4, hasImages: 2, followUp: 2 },
          items: [
            {
              appointmentId: apptImageOnly.id,
              date: '2026-12-20',
              patient: { id: patient.id, fullName: 'Đỗ Thanh Tú', patientCode: 'BN000303' },
              labResults: null,
              images: [
                {
                  id: imgOnly.id,
                  name: 'sieu-am-bung',
                  url: `/api/files/exam-images/${imgOnly.id}`,
                  size: MIN_JPEG.length,
                },
              ],
              followUpDate: null,
            },
            {
              appointmentId: apptBoth.id,
              date: '2026-12-18',
              patient: { id: patient.id, fullName: 'Đỗ Thanh Tú', patientCode: 'BN000303' },
              labResults: 'X-quang mờ đáy phổi phải.',
              images: [
                {
                  id: imgBoth.id,
                  name: 'x-quang-phoi',
                  url: `/api/files/exam-images/${imgBoth.id}`,
                  size: MIN_JPEG.length,
                },
              ],
              followUpDate: '2026-12-25',
            },
            {
              appointmentId: apptTextTodayFollowUp.id,
              date: '2026-12-16',
              patient: { id: patient.id, fullName: 'Đỗ Thanh Tú', patientCode: 'BN000303' },
              labResults: 'HbA1c 6.4%',
              images: [],
              followUpDate: '2026-12-20',
            },
            {
              appointmentId: apptTextPastFollowUp.id,
              date: '2026-12-12',
              patient: { id: patient.id, fullName: 'Đỗ Thanh Tú', patientCode: 'BN000303' },
              labResults: 'Cholesterol bình thường',
              images: [],
              followUpDate: '2026-12-19',
            },
          ],
          page: 1,
          pageSize: PAGE_SIZE,
          total: 4,
        });

        // Kiểm tra HAS_IMAGES
        const hasImagesRes = await apiAs(doctorAUser).get(
          '/api/doctor/lab-results?filter=HAS_IMAGES',
        );
        expect(hasImagesRes.status).toBe(200);
        expect(hasImagesRes.body.counts).toEqual({ all: 4, hasImages: 2, followUp: 2 });
        expect(hasImagesRes.body.total).toBe(2);
        expect(
          hasImagesRes.body.items.map((item: { appointmentId: number }) => item.appointmentId),
        ).toEqual([apptImageOnly.id, apptBoth.id]);

        // Kiểm tra FOLLOW_UP
        const followUpRes = await apiAs(doctorAUser).get(
          '/api/doctor/lab-results?filter=FOLLOW_UP',
        );
        expect(followUpRes.status).toBe(200);
        expect(followUpRes.body.counts).toEqual({ all: 4, hasImages: 2, followUp: 2 });
        expect(followUpRes.body.total).toBe(2);
        expect(
          followUpRes.body.items.map((item: { appointmentId: number }) => item.appointmentId),
        ).toEqual([apptBoth.id, apptTextTodayFollowUp.id]);

        // Kiểm tra quyền tải ảnh dùng lại route của SE-59 (Q14)
        expectApiError(
          await api().get(`/api/files/exam-images/${imgBoth.id}`),
          401,
          'UNAUTHENTICATED',
        );
        const ownerImgRes = await apiAs(doctorAUser).get(`/api/files/exam-images/${imgBoth.id}`);
        expect(ownerImgRes.status).toBe(200);
        expectApiError(
          await apiAs(doctorAUser).get(`/api/files/exam-images/${imgDoctorB.id}`),
          403,
          'FORBIDDEN',
        );
        const doctorBImgRes = await apiAs(doctorBUser).get(
          `/api/files/exam-images/${imgDoctorB.id}`,
        );
        expect(doctorBImgRes.status).toBe(200);
      } finally {
        await unlink(fullFilePath).catch(() => undefined);
      }
    });

    it('phân trang 10 dòng mỗi trang (mục 5.19)', async () => {
      const { user: doctorUser, doctor } = await createDoctor();
      const { patient } = await createPatient();

      for (let i = 1; i <= 12; i += 1) {
        const day = String(i).padStart(2, '0');
        const appt = await createAppointment({
          patient,
          doctor,
          date: `2026-12-${day}`,
          status: 'PAID',
        });
        await prisma.examResult.create({
          data: {
            appointmentId: appt.id,
            resultText: `Kết quả ${i}`,
            labResults: `Xét nghiệm ${i}`,
          },
        });
      }

      const page1 = await apiAs(doctorUser).get('/api/doctor/lab-results?page=1');
      expect(page1.status).toBe(200);
      expect(page1.body.page).toBe(1);
      expect(page1.body.pageSize).toBe(PAGE_SIZE);
      expect(page1.body.total).toBe(12);
      expect(page1.body.items).toHaveLength(10);
      expect(page1.body.items[0].date).toBe('2026-12-12');

      const page2 = await apiAs(doctorUser).get('/api/doctor/lab-results?page=2');
      expect(page2.status).toBe(200);
      expect(page2.body.page).toBe(2);
      expect(page2.body.pageSize).toBe(PAGE_SIZE);
      expect(page2.body.total).toBe(12);
      expect(page2.body.items).toHaveLength(2);
      expect(page2.body.items[1].date).toBe('2026-12-01');
    });
  });
});
