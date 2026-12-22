import { describe, expect, it } from 'vitest';
import { CLINIC_INFO } from '../../config/clinic.js';
import { assignTicketNumber } from '../../lib/dto/appointment.js';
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

describe('p9-ticket — phiếu khám điện tử và cấp số thứ tự', () => {
  describe('GET /api/appointments/:id', () => {
    it('kiểm tra phân quyền 401/403 (BN khác, BN chưa có hồ sơ, BS khác) và mã lỗi 400/404', async () => {
      const { user: ownerUser, patient } = await createPatient();
      const { user: otherPatientUser } = await createPatient();
      const { user: noProfileUser } = await createUserWithoutProfile();
      const { user: doctorUser, doctor } = await createDoctor();
      const { user: otherDoctorUser } = await createDoctor();

      const appt = await createAppointment({
        patient,
        doctor,
        date: '2026-12-08',
        timeSlot: '07:00',
        status: 'PAID',
      });

      expectApiError(await api().get(`/api/appointments/${appt.id}`), 401, 'UNAUTHENTICATED');
      expectApiError(
        await apiAs(otherPatientUser).get(`/api/appointments/${appt.id}`),
        403,
        'FORBIDDEN',
      );
      expectApiError(
        await apiAs(noProfileUser).get(`/api/appointments/${appt.id}`),
        403,
        'FORBIDDEN',
      );
      expectApiError(
        await apiAs(otherDoctorUser).get(`/api/appointments/${appt.id}`),
        403,
        'FORBIDDEN',
      );

      expectApiError(await apiAs(ownerUser).get('/api/appointments/abc'), 400, 'VALIDATION_ERROR', [
        'id',
      ]);
      expectApiError(await apiAs(ownerUser).get('/api/appointments/0'), 400, 'VALIDATION_ERROR', [
        'id',
      ]);
      expectApiError(await apiAs(doctorUser).get('/api/appointments/999999'), 404, 'NOT_FOUND');
    });

    it('trả 200 đúng DTO cho PENDING_PAYMENT, PAID (có examResult -> hasResult: true) và CANCELLED đã hoàn tiền', async () => {
      const specialty = await createSpecialty({ name: 'Thần kinh', price: 300_000 });
      const { user: doctorUser, doctor } = await createDoctor({
        specialty,
        fullName: 'Trịnh Minh Khôi',
        title: 'ThS. BS.',
        room: 'Phòng 205',
        floor: 'Tầng 2',
      });
      const { user: patientUser, patient } = await createPatient({
        fullName: 'Nguyễn Thị Hoa',
        patientCode: 'BN000010',
        allergyStatus: 'HAS',
        allergyNote: 'Dị ứng Aspirin',
      });

      const pendingAppt = await createAppointment({
        patient,
        doctor,
        date: '2026-12-08',
        timeSlot: '07:00',
        status: 'PENDING_PAYMENT',
        hasInsurance: false,
        price: 300_000,
      });

      const pendingRes = await apiAs(patientUser).get(`/api/appointments/${pendingAppt.id}`);
      expect(pendingRes.status).toBe(200);
      expect(pendingRes.body).toEqual({
        id: pendingAppt.id,
        status: 'PENDING_PAYMENT',
        visitStatus: null,
        ticketNumber: null,
        date: '2026-12-08',
        timeSlot: '07:00',
        specialty: { id: specialty.id, name: 'Thần kinh' },
        doctor: {
          id: doctor.id,
          fullName: 'Trịnh Minh Khôi',
          title: 'ThS. BS.',
          room: 'Phòng 205',
          floor: 'Tầng 2',
        },
        hasInsurance: false,
        price: 300_000,
        patient: {
          fullName: 'Nguyễn Thị Hoa',
          patientCode: 'BN000010',
          email: patientUser.email,
          allergyStatus: 'HAS',
          allergyNote: 'Dị ứng Aspirin',
        },
        clinic: { name: CLINIC_INFO.name, address: CLINIC_INFO.address },
        payment: null,
        invoiceNumber: null,
        hasResult: false,
        createdAt: pendingAppt.createdAt.toISOString(),
      });

      const paidAppt = await createAppointment({
        patient,
        doctor,
        date: '2026-12-09',
        timeSlot: '09:00',
        status: 'PAID',
        hasInsurance: true,
        price: 300_000,
        ticketNumber: 1,
        paymentMethod: 'EWALLET',
        invoiceNumber: 'HD-2026-000099',
      });
      await prisma.examResult.create({
        data: {
          appointmentId: paidAppt.id,
          resultText: 'Ổn định.',
        },
      });

      const paidByPatientRes = await apiAs(patientUser).get(`/api/appointments/${paidAppt.id}`);
      const paidByDoctorRes = await apiAs(doctorUser).get(`/api/appointments/${paidAppt.id}`);
      expect(paidByPatientRes.status).toBe(200);
      expect(paidByDoctorRes.status).toBe(200);
      expect(paidByPatientRes.body).toEqual(paidByDoctorRes.body);
      expect(paidByPatientRes.body).toMatchObject({
        id: paidAppt.id,
        status: 'PAID',
        visitStatus: 'WAITING',
        ticketNumber: 1,
        hasInsurance: true,
        price: 300_000,
        payment: {
          method: 'EWALLET',
          status: 'PAID',
          paidAt: expect.any(String),
          refundedAt: null,
        },
        invoiceNumber: 'HD-2026-000099',
        hasResult: true,
      });

      // Mục 5.2 & 5.18: phiếu hủy sau thanh toán giữ nguyên ticketNumber nhưng không còn invoiceNumber
      const cancelledPaidAppt = await createAppointment({
        patient,
        doctor,
        date: '2026-12-10',
        timeSlot: '13:00',
        status: 'CANCELLED',
        paid: true,
        price: 300_000,
        ticketNumber: 2,
      });

      const cancelledRes = await apiAs(patientUser).get(
        `/api/appointments/${cancelledPaidAppt.id}`,
      );
      expect(cancelledRes.status).toBe(200);
      expect(cancelledRes.body).toMatchObject({
        id: cancelledPaidAppt.id,
        status: 'CANCELLED',
        visitStatus: null,
        ticketNumber: 2,
        payment: {
          status: 'REFUNDED',
          refundedAt: expect.any(String),
        },
        invoiceNumber: null,
        hasResult: false,
      });
    });
  });

  describe('assignTicketNumber', () => {
    it('cấp số liên tục theo (doctorId, date) qua mọi khung giờ và không cấp lại số của phiếu đã hủy', async () => {
      const { doctor } = await createDoctor();
      const { doctor: otherDoctor } = await createDoctor();
      const { patient: p1 } = await createPatient();
      const { patient: p2 } = await createPatient();
      const dbDate = toDbDate('2026-12-11');

      // Chưa có phiếu nào có số -> phải ra 1
      await createAppointment({
        patient: p1,
        doctor,
        date: '2026-12-11',
        timeSlot: '07:00',
        status: 'PENDING_PAYMENT',
      });
      const firstTicket = await prisma.$transaction((tx) =>
        assignTicketNumber(tx, doctor.id, dbDate, '07:00'),
      );
      expect(firstTicket).toBe(1);

      // Phiếu #1 (PAID) và #2 (CANCELLED sau thanh toán giữ ticketNumber=2) -> phải ra 3
      await createAppointment({
        patient: p1,
        doctor,
        date: '2026-12-11',
        timeSlot: '07:00',
        status: 'PAID',
        ticketNumber: 1,
      });
      await createAppointment({
        patient: p2,
        doctor,
        date: '2026-12-11',
        timeSlot: '07:00',
        status: 'CANCELLED',
        paid: true,
        ticketNumber: 2,
      });

      const thirdTicket = await prisma.$transaction((tx) =>
        assignTicketNumber(tx, doctor.id, dbDate, '07:00'),
      );
      expect(thirdTicket).toBe(3);

      // Phiếu thanh toán sau ở khung giờ khác của cùng bác sĩ, cùng ngày vẫn đếm tiếp (mục 5.2)
      await createAppointment({
        patient: p1,
        doctor,
        date: '2026-12-11',
        timeSlot: '09:00',
        status: 'PAID',
        ticketNumber: 3,
      });
      const nextSlotTicket = await prisma.$transaction((tx) =>
        assignTicketNumber(tx, doctor.id, dbDate, '09:00'),
      );
      expect(nextSlotTicket).toBe(4);

      // Bác sĩ khác cùng ngày đếm riêng từ 1; cùng bác sĩ nhưng ngày khác cũng đếm riêng từ 1
      const otherDoctorTicket = await prisma.$transaction((tx) =>
        assignTicketNumber(tx, otherDoctor.id, dbDate, '07:00'),
      );
      const otherDayTicket = await prisma.$transaction((tx) =>
        assignTicketNumber(tx, doctor.id, toDbDate('2026-12-12'), '07:00'),
      );
      expect(otherDoctorTicket).toBe(1);
      expect(otherDayTicket).toBe(1);
    });
  });
});
