import { describe, expect, it } from 'vitest';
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

describe('p11-cancel — POST /api/appointments/:id/cancel', () => {
  it('hủy phiếu PENDING_PAYMENT trả refundAmount = 0, gửi email, không tạo notification và cho phép đặt lại đúng khung giờ', async () => {
    freezeTime('2026-12-07T08:00:00+07:00');
    const specialty = await createSpecialty({ name: 'Tiêu hóa', price: 150_000 });
    const { doctor } = await createDoctor({ specialty });
    const { user, patient } = await createPatient();

    const pending = await createAppointment({
      patient,
      doctor,
      date: '2026-12-08',
      timeSlot: '09:00',
      status: 'PENDING_PAYMENT',
      price: 150_000,
    });

    const res = await apiAs(user).post(`/api/appointments/${pending.id}/cancel`);

    expect(res.status).toBe(200);
    expect(res.body.refundAmount).toBe(0);
    expect(res.body.appointment).toMatchObject({
      id: pending.id,
      status: 'CANCELLED',
      visitStatus: null,
      ticketNumber: null,
      payment: null,
      invoiceNumber: null,
    });

    // Gửi email xác nhận hủy, không tạo thông báo trong ứng dụng (mục 5.15)
    expect(outbox).toHaveLength(1);
    expect(outbox[0].to).toBe(user.email);
    expect(outbox[0].subject).toContain('Xác nhận hủy phiếu khám');

    const notifications = await prisma.notification.findMany({ where: { patientId: patient.id } });
    expect(notifications).toHaveLength(0);

    // Sau khi hủy đặt lại được đúng khung giờ đó
    const rebookRes = await apiAs(user).post('/api/appointments').send({
      doctorId: doctor.id,
      date: '2026-12-08',
      timeSlot: '09:00',
      hasInsurance: false,
    });
    expect(rebookRes.status).toBe(201);
  });

  it('hủy phiếu PAID + WAITING hoàn 100%, chuyển payment thành REFUNDED, giữ ticketNumber và ẩn invoiceNumber', async () => {
    freezeTime('2026-12-07T08:00:00+07:00');
    const specialty = await createSpecialty({ name: 'Thần kinh', price: 300_000 });
    const { doctor } = await createDoctor({ specialty });
    const { user, patient } = await createPatient();

    const paid = await createAppointment({
      patient,
      doctor,
      date: '2026-12-08',
      timeSlot: '09:00',
      status: 'PAID',
      visitStatus: 'WAITING',
      price: 300_000,
      ticketNumber: 3,
    });

    const res = await apiAs(user).post(`/api/appointments/${paid.id}/cancel`);

    expect(res.status).toBe(200);
    expect(res.body.refundAmount).toBe(300_000);
    expect(res.body.appointment).toMatchObject({
      id: paid.id,
      status: 'CANCELLED',
      visitStatus: null,
      ticketNumber: 3,
      invoiceNumber: null,
      payment: {
        status: 'REFUNDED',
        refundedAt: expect.any(String),
      },
    });
    expect(outbox).toHaveLength(1);

    // Hủy lần 2 bị chặn 409 NOT_CANCELLABLE
    const retryRes = await apiAs(user).post(`/api/appointments/${paid.id}/cancel`);
    expectApiError(retryRes, 409, 'NOT_CANCELLABLE');
  });

  it('kiểm tra phân quyền 401/403, 404, 400 và chặn 409 NOT_CANCELLABLE cho các lượt đã đến trở đi', async () => {
    const { user: doctorUser, doctor } = await createDoctor();
    const { user: ownerUser, patient: owner } = await createPatient();
    const { user: otherUser } = await createPatient();

    const waiting = await createAppointment({
      patient: owner,
      doctor,
      date: '2026-12-08',
      status: 'PAID',
      visitStatus: 'WAITING',
    });
    const arrived = await createAppointment({
      patient: owner,
      doctor,
      date: '2026-12-09',
      status: 'PAID',
      visitStatus: 'ARRIVED',
    });
    const completed = await createAppointment({
      patient: owner,
      doctor,
      date: '2026-12-10',
      status: 'PAID',
      visitStatus: 'COMPLETED',
    });

    expectApiError(
      await api().post(`/api/appointments/${waiting.id}/cancel`),
      401,
      'UNAUTHENTICATED',
    );
    expectApiError(
      await apiAs(doctorUser).post(`/api/appointments/${waiting.id}/cancel`),
      403,
      'FORBIDDEN',
    );
    expectApiError(
      await apiAs(otherUser).post(`/api/appointments/${waiting.id}/cancel`),
      403,
      'FORBIDDEN',
    );
    expectApiError(
      await apiAs(ownerUser).post('/api/appointments/abc/cancel'),
      400,
      'VALIDATION_ERROR',
      ['id'],
    );
    expectApiError(
      await apiAs(ownerUser).post('/api/appointments/999999/cancel'),
      404,
      'NOT_FOUND',
    );
    expectApiError(
      await apiAs(ownerUser).post(`/api/appointments/${arrived.id}/cancel`),
      409,
      'NOT_CANCELLABLE',
    );
    expectApiError(
      await apiAs(ownerUser).post(`/api/appointments/${completed.id}/cancel`),
      409,
      'NOT_CANCELLABLE',
    );
  });
});
