import { describe, expect, it } from 'vitest';
import { PAGE_SIZE, SUMMARY_MAX_LENGTH } from '../../config/rules.js';
import { prisma } from '../../lib/prisma.js';
import { api, apiAs, expectApiError } from '../../test/api.js';
import { createAppointment, createDoctor, createPatient } from '../../test/factories.js';

describe('d5b-prescriptions — đơn thuốc đã kê', () => {
  describe('GET /api/doctor/prescriptions', () => {
    it('kiểm tra 401/403 và 400 VALIDATION_ERROR với query không hợp lệ', async () => {
      const { user: patientUser } = await createPatient();
      const { user: doctorUser } = await createDoctor();

      expectApiError(await api().get('/api/doctor/prescriptions'), 401, 'UNAUTHENTICATED');
      expectApiError(await apiAs(patientUser).get('/api/doctor/prescriptions'), 403, 'FORBIDDEN');
      expectApiError(
        await apiAs(doctorUser).get('/api/doctor/prescriptions?filter=INVALID'),
        400,
        'VALIDATION_ERROR',
        ['filter'],
      );
      expectApiError(
        await apiAs(doctorUser).get('/api/doctor/prescriptions?page=0'),
        400,
        'VALIDATION_ERROR',
        ['page'],
      );
      expectApiError(
        await apiAs(doctorUser).get('/api/doctor/prescriptions?page=abc'),
        400,
        'VALIDATION_ERROR',
        ['page'],
      );
    });

    it('chỉ trả đơn của bác sĩ đang đăng nhập, hỗ trợ tìm q, lọc ALLERGY, sắp xếp mới nhất và ẩn nhắc thuốc P15', async () => {
      const { user: doctorAUser, doctor: doctorA } = await createDoctor();
      const { doctor: doctorB } = await createDoctor();

      const { patient: allergyPatient } = await createPatient({
        fullName: 'Trần Minh Châu',
        patientCode: 'BN000101',
        allergyStatus: 'HAS',
        allergyNote: 'Dị ứng Penicillin',
      });
      const { patient: normalPatient } = await createPatient({
        fullName: 'Lê Hoàng Nam',
        patientCode: 'BN000202',
        allergyStatus: 'NONE',
        allergyNote: null,
      });

      const longFirstLine = 'C'.repeat(SUMMARY_MAX_LENGTH + 12);

      // Đơn cũ hơn của bệnh nhân có dị ứng (đã thanh toán)
      const apptOldAllergy = await createAppointment({
        patient: allergyPatient,
        doctor: doctorA,
        date: '2026-12-08',
        status: 'PAID',
        visitStatus: 'COMPLETED',
      });
      await prisma.examResult.create({
        data: {
          appointmentId: apptOldAllergy.id,
          resultText: `${longFirstLine}\nHướng dẫn theo dõi thêm.`,
          prescriptionItems: {
            create: [
              { name: 'Vitamin B6', dosage: '1 viên/tối', instructions: 'Sau ăn', sortOrder: 1 },
              {
                name: 'Amoxicillin 500mg',
                dosage: '2 viên/ngày',
                instructions: 'Sáng/tối',
                sortOrder: 0,
              },
            ],
          },
        },
      });
      // Tạo nhắc thuốc P15 để đảm bảo API D5b không trả dữ liệu nhắc uống thuốc
      await prisma.medicationReminder.create({
        data: {
          patientId: allergyPatient.id,
          appointmentId: apptOldAllergy.id,
          time: '07:30',
          enabled: true,
          medications: [{ name: 'Amoxicillin 500mg', dosage: '1 viên' }],
        },
      });

      // Đơn mới hơn của bệnh nhân không dị ứng (phiếu đã thanh toán rồi bị hủy vẫn thuộc 5.34)
      const apptNewNormal = await createAppointment({
        patient: normalPatient,
        doctor: doctorA,
        date: '2026-12-12',
        status: 'CANCELLED',
        paid: true,
      });
      await prisma.examResult.create({
        data: {
          appointmentId: apptNewNormal.id,
          resultText: 'Cảm cúm nhẹ.',
          prescriptionItems: {
            create: [
              {
                name: 'Paracetamol 500mg',
                dosage: '1 viên/lần',
                instructions: 'Khi sốt',
                sortOrder: 0,
              },
            ],
          },
        },
      });

      // Lượt khám của bác sĩ A có ExamResult nhưng 0 thuốc -> KHÔNG xuất hiện
      const apptNoMeds = await createAppointment({
        patient: normalPatient,
        doctor: doctorA,
        date: '2026-12-13',
        status: 'PAID',
      });
      await prisma.examResult.create({
        data: {
          appointmentId: apptNoMeds.id,
          resultText: 'Không cần kê đơn.',
        },
      });

      // Lượt chưa thanh toán có ExamResult -> KHÔNG xuất hiện
      const apptPending = await createAppointment({
        patient: allergyPatient,
        doctor: doctorA,
        date: '2026-12-14',
        status: 'PENDING_PAYMENT',
      });
      await prisma.examResult.create({
        data: {
          appointmentId: apptPending.id,
          resultText: 'Nháp chưa thanh toán.',
          prescriptionItems: {
            create: [{ name: 'Thuốc nháp', dosage: '1 viên', instructions: '' }],
          },
        },
      });

      // Đơn của bác sĩ B -> KHÔNG xuất hiện
      const apptDoctorB = await createAppointment({
        patient: allergyPatient,
        doctor: doctorB,
        date: '2026-12-15',
        status: 'PAID',
      });
      await prisma.examResult.create({
        data: {
          appointmentId: apptDoctorB.id,
          resultText: 'Đơn bác sĩ khác.',
          prescriptionItems: {
            create: [{ name: 'Amoxicillin 500mg', dosage: '1 viên', instructions: '' }],
          },
        },
      });

      // 1. Lấy tất cả -> mới nhất ở trên
      const allRes = await apiAs(doctorAUser).get('/api/doctor/prescriptions');
      expect(allRes.status).toBe(200);
      expect(allRes.body).toEqual({
        counts: { all: 2, allergy: 1 },
        items: [
          {
            appointmentId: apptNewNormal.id,
            date: '2026-12-12',
            patient: {
              id: normalPatient.id,
              fullName: 'Lê Hoàng Nam',
              patientCode: 'BN000202',
              allergyStatus: 'NONE',
              allergyNote: null,
            },
            summary: 'Cảm cúm nhẹ.',
            medications: [
              { name: 'Paracetamol 500mg', dosage: '1 viên/lần', instructions: 'Khi sốt' },
            ],
          },
          {
            appointmentId: apptOldAllergy.id,
            date: '2026-12-08',
            patient: {
              id: allergyPatient.id,
              fullName: 'Trần Minh Châu',
              patientCode: 'BN000101',
              allergyStatus: 'HAS',
              allergyNote: 'Dị ứng Penicillin',
            },
            summary: `${'C'.repeat(SUMMARY_MAX_LENGTH)}…`,
            medications: [
              { name: 'Amoxicillin 500mg', dosage: '2 viên/ngày', instructions: 'Sáng/tối' },
              { name: 'Vitamin B6', dosage: '1 viên/tối', instructions: 'Sau ăn' },
            ],
          },
        ],
        page: 1,
        pageSize: PAGE_SIZE,
        total: 2,
      });

      // Đảm bảo không lọt trường nhắc uống thuốc P15
      const rawJson = JSON.stringify(allRes.body);
      expect(rawJson).not.toContain('07:30');
      expect(rawJson).not.toContain('medicationReminder');

      // 2. Lọc ALLERGY -> counts vẫn giữ tổng gốc
      const allergyRes = await apiAs(doctorAUser).get('/api/doctor/prescriptions?filter=ALLERGY');
      expect(allergyRes.status).toBe(200);
      expect(allergyRes.body.counts).toEqual({ all: 2, allergy: 1 });
      expect(allergyRes.body.total).toBe(1);
      expect(allergyRes.body.items.map((i: { appointmentId: number }) => i.appointmentId)).toEqual([
        apptOldAllergy.id,
      ]);

      // 3. Tìm theo tên thuốc (không phân biệt hoa thường)
      const byMedRes = await apiAs(doctorAUser).get('/api/doctor/prescriptions?q=amoxicillin');
      expect(byMedRes.status).toBe(200);
      expect(byMedRes.body.total).toBe(1);
      expect(byMedRes.body.items[0].appointmentId).toBe(apptOldAllergy.id);

      // 4. Tìm theo tên bệnh nhân
      const byNameRes = await apiAs(doctorAUser).get(
        `/api/doctor/prescriptions?q=${encodeURIComponent('Hoàng Nam')}`,
      );
      expect(byNameRes.status).toBe(200);
      expect(byNameRes.body.total).toBe(1);
      expect(byNameRes.body.items[0].appointmentId).toBe(apptNewNormal.id);

      // 5. Tìm theo mã người bệnh
      const byCodeRes = await apiAs(doctorAUser).get('/api/doctor/prescriptions?q=bn000101');
      expect(byCodeRes.status).toBe(200);
      expect(byCodeRes.body.total).toBe(1);
      expect(byCodeRes.body.items[0].appointmentId).toBe(apptOldAllergy.id);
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
            prescriptionItems: {
              create: [{ name: `Thuốc ${i}`, dosage: '1 viên', instructions: 'Sau ăn' }],
            },
          },
        });
      }

      const page1 = await apiAs(doctorUser).get('/api/doctor/prescriptions?page=1');
      expect(page1.status).toBe(200);
      expect(page1.body.page).toBe(1);
      expect(page1.body.pageSize).toBe(PAGE_SIZE);
      expect(page1.body.total).toBe(12);
      expect(page1.body.items).toHaveLength(10);
      expect(page1.body.items[0].date).toBe('2026-12-12');

      const page2 = await apiAs(doctorUser).get('/api/doctor/prescriptions?page=2');
      expect(page2.status).toBe(200);
      expect(page2.body.page).toBe(2);
      expect(page2.body.pageSize).toBe(PAGE_SIZE);
      expect(page2.body.total).toBe(12);
      expect(page2.body.items).toHaveLength(2);
      expect(page2.body.items[1].date).toBe('2026-12-01');
    });
  });
});
