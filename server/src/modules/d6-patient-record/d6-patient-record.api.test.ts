import { describe, expect, it } from 'vitest';
import { SUMMARY_MAX_LENGTH } from '../../config/rules.js';
import { prisma } from '../../lib/prisma.js';
import { toDbDate } from '../../lib/time.js';
import { api, apiAs, expectApiError } from '../../test/api.js';
import {
  createAppointment,
  createDoctor,
  createPatient,
  createSpecialty,
} from '../../test/factories.js';
import { freezeTime } from '../../test/time.js';

describe('d6-patient-record — hồ sơ bệnh nhân và lịch sử khám', () => {
  describe('GET /api/doctor/patients/:patientId', () => {
    it('kiểm tra 401/403 (bệnh nhân, bác sĩ không có phiếu đã thanh toán), 400 và 404', async () => {
      const { user: patientUser, patient } = await createPatient();
      const { user: doctorUser, doctor } = await createDoctor();
      const { user: pendingOnlyDoctorUser, doctor: pendingOnlyDoctor } = await createDoctor();
      const { user: unrelatedDoctorUser } = await createDoctor();

      await createAppointment({
        patient,
        doctor,
        date: '2026-12-10',
        status: 'PAID',
      });
      // Bác sĩ chỉ có phiếu PENDING_PAYMENT chưa thanh toán -> KHÔNG phải bệnh nhân của bác sĩ (5.34)
      await createAppointment({
        patient,
        doctor: pendingOnlyDoctor,
        date: '2026-12-14',
        status: 'PENDING_PAYMENT',
      });

      expectApiError(await api().get(`/api/doctor/patients/${patient.id}`), 401, 'UNAUTHENTICATED');
      expectApiError(
        await apiAs(patientUser).get(`/api/doctor/patients/${patient.id}`),
        403,
        'FORBIDDEN',
      );
      expectApiError(
        await apiAs(unrelatedDoctorUser).get(`/api/doctor/patients/${patient.id}`),
        403,
        'FORBIDDEN',
      );
      expectApiError(
        await apiAs(pendingOnlyDoctorUser).get(`/api/doctor/patients/${patient.id}`),
        403,
        'FORBIDDEN',
      );
      expectApiError(
        await apiAs(doctorUser).get('/api/doctor/patients/abc'),
        400,
        'VALIDATION_ERROR',
        ['patientId'],
      );
      expectApiError(
        await apiAs(doctorUser).get('/api/doctor/patients/0'),
        400,
        'VALIDATION_ERROR',
        ['patientId'],
      );
      expectApiError(await apiAs(doctorUser).get('/api/doctor/patients/999999'), 404, 'NOT_FOUND');
    });

    it('trả 200 đầy đủ thông tin, lịch sử chéo bác sĩ (isMine), đơn thuốc, ảnh chưa lưu kết quả và lượt khám hôm nay', async () => {
      freezeTime('2026-12-15T09:00:00+07:00');

      const sp1 = await createSpecialty({ name: 'Nội tổng quát', price: 150_000 });
      const sp2 = await createSpecialty({ name: 'Thần kinh', price: 300_000 });
      const { user: doctorAUser, doctor: doctorA } = await createDoctor({
        specialty: sp1,
        title: 'BS.',
        fullName: 'Nguyễn Văn An',
        room: 'P.101',
      });
      const { doctor: doctorB } = await createDoctor({
        specialty: sp2,
        title: 'ThS. BS.',
        fullName: 'Trịnh Minh Khôi',
        room: 'P.205',
      });

      const { patient } = await createPatient({
        email: 'hoathi@serelle.test',
        fullName: 'Nguyễn Thị Hoa',
        patientCode: 'BN000123',
        gender: 'FEMALE',
        dateOfBirth: '1995-12-20',
        phone: '0901234567',
        provinceCode: '79',
        ward: 'Phường Linh Xuân',
        street: 'Khu phố 6',
        allergyStatus: 'HAS',
        allergyNote: 'Dị ứng Aspirin',
      });

      // Lượt cũ với Bác sĩ A có kết quả, đơn thuốc và 1 ảnh
      const apptA1 = await createAppointment({
        patient,
        doctor: doctorA,
        date: '2026-12-08',
        timeSlot: '07:00',
        status: 'PAID',
        visitStatus: 'COMPLETED',
      });
      const longFirstLine = 'B'.repeat(SUMMARY_MAX_LENGTH + 10);
      await prisma.examResult.create({
        data: {
          appointmentId: apptA1.id,
          resultText: `${longFirstLine}\nChi tiết thêm.`,
          labResults: 'CRP bình thường',
          followUpDate: toDbDate('2026-12-22'),
          prescriptionItems: {
            create: [
              { name: 'Thuốc 2', dosage: '1 viên/tối', instructions: 'Sau ăn', sortOrder: 1 },
              { name: 'Thuốc 1', dosage: '1 viên/sáng', instructions: 'Trước ăn', sortOrder: 0 },
            ],
          },
        },
      });
      const imgOld = await prisma.examImage.create({
        data: {
          appointmentId: apptA1.id,
          fileName: 'noi-soi.jpg',
          filePath: 'old-noi-soi.jpg',
          size: 1024,
        },
      });

      // Lượt mới hơn với Bác sĩ B có kết quả nhưng không kê đơn -> isMine: false
      const apptB = await createAppointment({
        patient,
        doctor: doctorB,
        date: '2026-12-12',
        timeSlot: '09:00',
        status: 'PAID',
        visitStatus: 'COMPLETED',
      });
      await prisma.examResult.create({
        data: {
          appointmentId: apptB.id,
          resultText: 'Đau đầu nhẹ.',
          labResults: null,
        },
      });

      // Lượt COMPLETED nhưng chưa có ExamResult -> KHÔNG xuất hiện trong history
      await createAppointment({
        patient,
        doctor: doctorB,
        date: '2026-12-14',
        timeSlot: '13:00',
        status: 'PAID',
        visitStatus: 'COMPLETED',
      });

      // Lượt hôm nay (15/12) với Bác sĩ A chưa lưu kết quả nhưng đã có 1 ảnh mới tải lên
      const todayAppt = await createAppointment({
        patient,
        doctor: doctorA,
        date: '2026-12-15',
        timeSlot: '09:00',
        status: 'PAID',
        hasInsurance: true,
        visitStatus: 'ARRIVED',
        ticketNumber: 5,
      });
      const imgToday = await prisma.examImage.create({
        data: {
          appointmentId: todayAppt.id,
          fileName: 'chup-hom-nay.jpeg',
          filePath: 'today-img.jpeg',
          size: 2048,
        },
      });

      // Lượt hôm nay của Bác sĩ B hoặc PENDING_PAYMENT của Bác sĩ A không được đè todayAppointment
      await createAppointment({
        patient,
        doctor: doctorB,
        date: '2026-12-15',
        timeSlot: '07:00',
        status: 'PAID',
        ticketNumber: 1,
      });
      await createAppointment({
        patient,
        doctor: doctorA,
        date: '2026-12-15',
        timeSlot: '07:00',
        status: 'PENDING_PAYMENT',
      });

      const res = await apiAs(doctorAUser).get(`/api/doctor/patients/${patient.id}`);
      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        patient: {
          id: patient.id,
          fullName: 'Nguyễn Thị Hoa',
          patientCode: 'BN000123',
          gender: 'FEMALE',
          dateOfBirth: '1995-12-20',
          age: 30,
          phone: '0901234567',
          email: 'hoathi@serelle.test',
          address: 'Khu phố 6, Phường Linh Xuân, Thành phố Hồ Chí Minh',
          allergyStatus: 'HAS',
          allergyNote: 'Dị ứng Aspirin',
        },
        latestPrescription: {
          appointmentId: apptA1.id,
          date: '2026-12-08',
          items: [
            { name: 'Thuốc 1', dosage: '1 viên/sáng', instructions: 'Trước ăn' },
            { name: 'Thuốc 2', dosage: '1 viên/tối', instructions: 'Sau ăn' },
          ],
        },
        history: [
          {
            appointmentId: apptB.id,
            date: '2026-12-12',
            specialty: { id: sp2.id, name: 'Thần kinh' },
            doctorName: 'ThS. BS. Trịnh Minh Khôi',
            isMine: false,
            summary: 'Đau đầu nhẹ.',
            resultText: 'Đau đầu nhẹ.',
            labResults: null,
            followUpDate: null,
            imageCount: 0,
          },
          {
            appointmentId: apptA1.id,
            date: '2026-12-08',
            specialty: { id: sp1.id, name: 'Nội tổng quát' },
            doctorName: 'BS. Nguyễn Văn An',
            isMine: true,
            summary: `${'B'.repeat(SUMMARY_MAX_LENGTH)}…`,
            resultText: `${longFirstLine}\nChi tiết thêm.`,
            labResults: 'CRP bình thường',
            followUpDate: '2026-12-22',
            imageCount: 1,
          },
        ],
        prescriptions: [
          {
            appointmentId: apptA1.id,
            date: '2026-12-08',
            doctorName: 'BS. Nguyễn Văn An',
            items: [
              { name: 'Thuốc 1', dosage: '1 viên/sáng', instructions: 'Trước ăn' },
              { name: 'Thuốc 2', dosage: '1 viên/tối', instructions: 'Sau ăn' },
            ],
          },
        ],
        images: [
          {
            id: imgToday.id,
            name: 'chup-hom-nay',
            url: `/api/files/exam-images/${imgToday.id}`,
            size: 2048,
            date: '2026-12-15',
            appointmentId: todayAppt.id,
          },
          {
            id: imgOld.id,
            name: 'noi-soi',
            url: `/api/files/exam-images/${imgOld.id}`,
            size: 1024,
            date: '2026-12-08',
            appointmentId: apptA1.id,
          },
        ],
        todayAppointment: {
          id: todayAppt.id,
          ticketNumber: 5,
          date: '2026-12-15',
          timeSlot: '09:00',
          room: 'P.101',
          specialty: { id: sp1.id, name: 'Nội tổng quát' },
          hasInsurance: true,
          visitStatus: 'ARRIVED',
        },
      });
    });

    it('theo mục 5.34: bác sĩ chỉ có phiếu đã thanh toán rồi bị hủy vẫn xem được hồ sơ (todayAppointment: null)', async () => {
      freezeTime('2026-12-15T09:00:00+07:00');
      const { patient } = await createPatient();
      const { user: doctorUser, doctor } = await createDoctor();

      await createAppointment({
        patient,
        doctor,
        date: '2026-12-15',
        status: 'CANCELLED',
        paid: true,
      });

      const res = await apiAs(doctorUser).get(`/api/doctor/patients/${patient.id}`);
      expect(res.status).toBe(200);
      expect(res.body.todayAppointment).toBeNull();
      expect(res.body.latestPrescription).toBeNull();
    });
  });
});
