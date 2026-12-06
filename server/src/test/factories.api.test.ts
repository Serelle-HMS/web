import { describe, expect, it } from 'vitest';
import { createAppointment, createDoctor, createPatient } from './factories.js';

describe('server/src/test/factories.ts — createAppointment', () => {
  it('tạo phiếu hủy sau thanh toán có Payment REFUNDED, refundedAt bằng cancelledAt, có số thứ tự và visitStatus là null', async () => {
    const { patient } = await createPatient();
    const { doctor } = await createDoctor();

    const appointment = await createAppointment({
      patient,
      doctor,
      date: '2026-12-07',
      timeSlot: '07:00',
      status: 'CANCELLED',
      paid: true,
    });

    expect(appointment.status).toBe('CANCELLED');
    expect(appointment.ticketNumber).toBe(1);
    expect(appointment.visitStatus).toBeNull();
    expect(appointment.cancelledAt).toBeInstanceOf(Date);
    expect(appointment.payment).not.toBeNull();
    expect(appointment.payment?.status).toBe('REFUNDED');
    expect(appointment.payment?.refundedAt).toEqual(appointment.cancelledAt);
  });

  it('cấp số thứ tự kế tiếp cho phiếu PAID tạo sau phiếu hủy đã thanh toán, không trùng số', async () => {
    const { patient: patient1 } = await createPatient();
    const { patient: patient2 } = await createPatient();
    const { doctor } = await createDoctor();

    const cancelledAfterPayment = await createAppointment({
      patient: patient1,
      doctor,
      date: '2026-12-07',
      timeSlot: '07:00',
      status: 'CANCELLED',
      paid: true,
    });

    const paidAppointment = await createAppointment({
      patient: patient2,
      doctor,
      date: '2026-12-07',
      timeSlot: '07:00',
      status: 'PAID',
    });

    expect(cancelledAfterPayment.ticketNumber).toBe(1);
    expect(paidAppointment.ticketNumber).toBe(2);
    expect(paidAppointment.visitStatus).toBe('WAITING');
    expect(paidAppointment.payment?.status).toBe('PAID');
  });
});
