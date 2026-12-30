import { describe, expect, it } from 'vitest';
import { BANK_ACCOUNT, CLINIC_INFO } from '../../config/clinic.js';
import { prisma } from '../../lib/prisma.js';
import { api, apiAs, expectApiError } from '../../test/api.js';
import {
  createAppointment,
  createDoctor,
  createPatient,
  createSpecialty,
} from '../../test/factories.js';
import { outbox } from '../../test/mail.js';
import { freezeTime } from '../../test/time.js';

describe('p8-payment — thông tin chuyển khoản và xác nhận thanh toán mô phỏng', () => {
  it('giải phóng chỗ hết hạn và không tạo giao dịch cho phiếu cũ', async () => {
    freezeTime('2026-12-07T08:00:00+07:00');
    const { doctor } = await createDoctor();
    const { user } = await createPatient();
    const body = {
      doctorId: doctor.id,
      date: '2026-12-08',
      timeSlot: '09:00',
      hasInsurance: false,
    };
    const first = await apiAs(user).post('/api/appointments').send(body);
    expect(first.status).toBe(201);
    freezeTime('2026-12-07T08:15:00+07:00');
    const slots = await apiAs(user).get(`/api/doctors/${doctor.id}/slots?date=${body.date}`);
    expect(slots.body).toContainEqual(expect.objectContaining({ timeSlot: '09:00', booked: 0 }));
    const requests = await Promise.all([
      apiAs(user).post(`/api/appointments/${first.body.id}/pay`).send({ method: 'QR' }),
      apiAs(user).post('/api/appointments').send(body),
    ]);
    expectApiError(requests[0]!, 409, 'HOLD_EXPIRED');
    expect(requests[1]!.status).toBe(201);
    expect(await prisma.payment.count({ where: { appointmentId: first.body.id } })).toBe(0);
    const detail = await apiAs(user).get(`/api/appointments/${first.body.id}`);
    expect(detail.body).toMatchObject({ status: 'EXPIRED', ticketNumber: null });
  });

  it('thanh toán và hủy đồng thời kết thúc ở trạng thái đồng nhất', async () => {
    freezeTime('2026-12-07T08:00:00+07:00');
    const { doctor } = await createDoctor();
    const { user, patient } = await createPatient();
    const item = await createAppointment({ patient, doctor, date: '2026-12-08' });
    const route = `/api/appointments/${item.id}`;
    const [pay, cancel] = await Promise.all([
      apiAs(user)
        .post(route + '/pay')
        .send({ method: 'QR' }),
      apiAs(user).post(route + '/cancel'),
    ]);
    expect(cancel.status).toBe(200);
    expect([200, 409]).toContain(pay.status);
    const result = await prisma.appointment.findUniqueOrThrow({
      where: { id: item.id },
      include: { payment: true },
    });
    expect(result).toMatchObject({ status: 'CANCELLED', visitStatus: null });
    if (pay.status === 200) {
      expect(result.payment).toMatchObject({ status: 'REFUNDED', amount: item.price });
    } else {
      expect(result.payment).toBeNull();
    }
  });

  describe('GET /api/appointments/:id/payment-info', () => {
    it('trả 200 đúng thông tin chuyển khoản và transferContent cho phiếu PENDING_PAYMENT của chính mình', async () => {
      freezeTime('2026-12-04T08:00:00+07:00');
      const specialty = await createSpecialty({ name: 'Thần kinh', price: 300_000 });
      const { doctor } = await createDoctor({ specialty });
      const { user, patient } = await createPatient({ patientCode: 'BN000001' });
      const appointment = await createAppointment({
        patient,
        doctor,
        date: '2026-12-04',
        timeSlot: '09:00',
        status: 'PENDING_PAYMENT',
        price: 300_000,
      });

      const res = await apiAs(user).get(`/api/appointments/${appointment.id}/payment-info`);

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        amount: 300_000,
        bankName: BANK_ACCOUNT.bankName,
        accountNumber: BANK_ACCOUNT.accountNumber,
        accountName: BANK_ACCOUNT.accountName,
        transferContent: 'SERELLE BN000001 04122026',
      });
    });

    it('kiểm tra phân quyền 401/403, 404, 400 và các lỗi nghiệp vụ 409/400', async () => {
      freezeTime('2026-12-07T10:00:00+07:00');
      const { user: doctorUser, doctor } = await createDoctor();
      const { user: ownerUser, patient: owner } = await createPatient();
      const { user: otherUser } = await createPatient();

      const pending = await createAppointment({
        patient: owner,
        doctor,
        date: '2026-12-08',
        timeSlot: '09:00',
        status: 'PENDING_PAYMENT',
      });
      const paid = await createAppointment({
        patient: owner,
        doctor,
        date: '2026-12-09',
        timeSlot: '09:00',
        status: 'PAID',
      });
      const pastDate = await createAppointment({
        patient: owner,
        doctor,
        date: '2026-12-06',
        timeSlot: '15:00',
        status: 'PENDING_PAYMENT',
      });
      const passedSlot = await createAppointment({
        patient: owner,
        doctor,
        date: '2026-12-07',
        timeSlot: '07:00',
        status: 'PENDING_PAYMENT',
      });

      expectApiError(
        await api().get(`/api/appointments/${pending.id}/payment-info`),
        401,
        'UNAUTHENTICATED',
      );
      expectApiError(
        await apiAs(doctorUser).get(`/api/appointments/${pending.id}/payment-info`),
        403,
        'FORBIDDEN',
      );
      expectApiError(
        await apiAs(otherUser).get(`/api/appointments/${pending.id}/payment-info`),
        403,
        'FORBIDDEN',
      );
      expectApiError(
        await apiAs(ownerUser).get('/api/appointments/abc/payment-info'),
        400,
        'VALIDATION_ERROR',
        ['id'],
      );
      expectApiError(
        await apiAs(ownerUser).get('/api/appointments/999999/payment-info'),
        404,
        'NOT_FOUND',
      );
      expectApiError(
        await apiAs(ownerUser).get(`/api/appointments/${paid.id}/payment-info`),
        409,
        'NOT_PENDING_PAYMENT',
      );
      expectApiError(
        await apiAs(ownerUser).get(`/api/appointments/${pastDate.id}/payment-info`),
        400,
        'DATE_NOT_ALLOWED',
      );
      expectApiError(
        await apiAs(ownerUser).get(`/api/appointments/${passedSlot.id}/payment-info`),
        400,
        'SLOT_PASSED',
      );
    });
  });

  describe('POST /api/appointments/:id/pay', () => {
    it('thanh toán thành công bằng QR: chuyển PAID, visitStatus WAITING, cấp ticketNumber, invoiceNumber, tạo thông báo và gửi email', async () => {
      freezeTime('2026-12-07T08:30:00+07:00');
      const specialty = await createSpecialty({ name: 'Tiêu hóa', price: 150_000 });
      const { doctor } = await createDoctor({
        specialty,
        fullName: 'Nguyễn Văn An',
        title: 'BS.',
        room: 'Phòng 101',
        floor: 'Tầng 1',
      });
      const { user, patient } = await createPatient({
        fullName: 'Nguyễn Thị Hoa',
        patientCode: 'BN000001',
      });
      const appointment = await createAppointment({
        patient,
        doctor,
        date: '2026-12-08',
        timeSlot: '09:00',
        status: 'PENDING_PAYMENT',
        hasInsurance: true,
        price: 150_000,
      });

      const res = await apiAs(user)
        .post(`/api/appointments/${appointment.id}/pay`)
        .send({ method: 'QR' });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        id: appointment.id,
        status: 'PAID',
        visitStatus: 'WAITING',
        ticketNumber: 1,
        date: '2026-12-08',
        timeSlot: '09:00',
        specialty: { id: specialty.id, name: 'Tiêu hóa' },
        doctor: {
          id: doctor.id,
          fullName: 'Nguyễn Văn An',
          title: 'BS.',
          room: 'Phòng 101',
          floor: 'Tầng 1',
        },
        hasInsurance: true,
        price: 150_000,
        patient: {
          fullName: 'Nguyễn Thị Hoa',
          patientCode: 'BN000001',
          email: user.email,
          allergyStatus: 'NONE',
          allergyNote: null,
        },
        clinic: {
          name: CLINIC_INFO.name,
          address: CLINIC_INFO.address,
        },
        payment: {
          method: 'QR',
          status: 'PAID',
          paidAt: expect.any(String),
          refundedAt: null,
        },
        invoiceNumber: 'HD-2026-000001',
        hasResult: false,
        createdAt: expect.any(String),
      });

      // Thông báo trong ứng dụng đã được tạo
      const notifications = await prisma.notification.findMany({
        where: { patientId: patient.id },
      });
      expect(notifications).toHaveLength(1);
      expect(notifications[0]).toMatchObject({
        type: 'PAYMENT_SUCCESS',
        targetType: 'APPOINTMENT',
        targetId: appointment.id,
      });

      // Email xác nhận đặt khám đã được gửi
      expect(outbox).toHaveLength(1);
      expect(outbox[0].to).toBe(user.email);
      expect(outbox[0].subject).toContain('Xác nhận đặt lịch khám');

      // Thanh toán lại lần 2 bị chặn 409 NOT_PENDING_PAYMENT
      const retryRes = await apiAs(user)
        .post(`/api/appointments/${appointment.id}/pay`)
        .send({ method: 'EWALLET' });
      expectApiError(retryRes, 409, 'NOT_PENDING_PAYMENT');
    });

    it('cấp số thứ tự tăng dần không cấp lại số phiếu đã hủy và hỗ trợ EWALLET', async () => {
      freezeTime('2026-12-07T08:00:00+07:00');
      const { doctor } = await createDoctor();
      const { patient: p1 } = await createPatient();
      const { user: u2, patient: p2 } = await createPatient();

      // Phiếu số 1 đã thanh toán rồi bị hủy -> phiếu mới phải nhận số 2
      await createAppointment({
        patient: p1,
        doctor,
        date: '2026-12-08',
        timeSlot: '09:00',
        status: 'CANCELLED',
        paid: true,
        ticketNumber: 1,
        invoiceNumber: 'HD-2026-000005',
      });

      const pending = await createAppointment({
        patient: p2,
        doctor,
        date: '2026-12-08',
        timeSlot: '09:00',
        status: 'PENDING_PAYMENT',
        price: 150_000,
      });

      const res = await apiAs(u2)
        .post(`/api/appointments/${pending.id}/pay`)
        .send({ method: 'EWALLET' });

      expect(res.status).toBe(200);
      expect(res.body.ticketNumber).toBe(2);
      expect(res.body.payment.method).toBe('EWALLET');
      expect(res.body.invoiceNumber).toBe('HD-2026-000006');
    });

    it('mục 5.2: số thứ tự đếm liên tục theo bác sĩ trong ngày, qua mọi khung giờ', async () => {
      freezeTime('2026-12-07T08:00:00+07:00');
      const { doctor } = await createDoctor();
      const { user: u1, patient: p1 } = await createPatient();
      const { user: u2, patient: p2 } = await createPatient();

      const morning = await createAppointment({
        patient: p1,
        doctor,
        date: '2026-12-08',
        timeSlot: '09:00',
        status: 'PENDING_PAYMENT',
      });
      const afternoon = await createAppointment({
        patient: p2,
        doctor,
        date: '2026-12-08',
        timeSlot: '13:00',
        status: 'PENDING_PAYMENT',
      });

      const morningRes = await apiAs(u1)
        .post(`/api/appointments/${morning.id}/pay`)
        .send({ method: 'QR' });
      const afternoonRes = await apiAs(u2)
        .post(`/api/appointments/${afternoon.id}/pay`)
        .send({ method: 'QR' });

      expect(morningRes.status).toBe(200);
      expect(afternoonRes.status).toBe(200);
      expect(morningRes.body.ticketNumber).toBe(1);
      expect(afternoonRes.body.ticketNumber).toBe(2);
    });

    it('kiểm tra phân quyền 401/403 và các lỗi đầu vào / quá giờ / trạng thái', async () => {
      freezeTime('2026-12-07T10:00:00+07:00');
      const { user: doctorUser, doctor } = await createDoctor();
      const { user: ownerUser, patient: owner } = await createPatient();
      const { user: otherUser } = await createPatient();

      const pending = await createAppointment({
        patient: owner,
        doctor,
        date: '2026-12-08',
        timeSlot: '09:00',
        status: 'PENDING_PAYMENT',
      });
      const cancelled = await createAppointment({
        patient: owner,
        doctor,
        date: '2026-12-09',
        timeSlot: '09:00',
        status: 'CANCELLED',
      });
      const pastDate = await createAppointment({
        patient: owner,
        doctor,
        date: '2026-12-06',
        timeSlot: '15:00',
        status: 'PENDING_PAYMENT',
      });
      const passedSlot = await createAppointment({
        patient: owner,
        doctor,
        date: '2026-12-07',
        timeSlot: '07:00',
        status: 'PENDING_PAYMENT',
      });

      expectApiError(
        await api().post(`/api/appointments/${pending.id}/pay`).send({ method: 'QR' }),
        401,
        'UNAUTHENTICATED',
      );
      expectApiError(
        await apiAs(doctorUser).post(`/api/appointments/${pending.id}/pay`).send({ method: 'QR' }),
        403,
        'FORBIDDEN',
      );
      expectApiError(
        await apiAs(otherUser).post(`/api/appointments/${pending.id}/pay`).send({ method: 'QR' }),
        403,
        'FORBIDDEN',
      );
      expectApiError(
        await apiAs(ownerUser).post(`/api/appointments/${pending.id}/pay`).send({ method: 'CARD' }),
        400,
        'VALIDATION_ERROR',
        ['method'],
      );
      expectApiError(
        await apiAs(ownerUser).post('/api/appointments/999999/pay').send({ method: 'QR' }),
        404,
        'NOT_FOUND',
      );
      expectApiError(
        await apiAs(ownerUser).post(`/api/appointments/${cancelled.id}/pay`).send({ method: 'QR' }),
        409,
        'NOT_PENDING_PAYMENT',
      );
      expectApiError(
        await apiAs(ownerUser).post(`/api/appointments/${pastDate.id}/pay`).send({ method: 'QR' }),
        400,
        'DATE_NOT_ALLOWED',
      );
      expectApiError(
        await apiAs(ownerUser)
          .post(`/api/appointments/${passedSlot.id}/pay`)
          .send({ method: 'QR' }),
        400,
        'SLOT_PASSED',
      );
    });
  });
});
