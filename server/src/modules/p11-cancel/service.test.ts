import { describe, expect, it } from 'vitest';
import { cancelAppointmentParamsSchema } from './schema.js';
import { isAppointmentCancellable } from './service.js';

describe('p11-cancel — unit tests', () => {
  it('cancelAppointmentParamsSchema kiểm tra id phiếu hợp lệ', () => {
    expect(cancelAppointmentParamsSchema.safeParse({ id: '15' }).success).toBe(true);
    expect(cancelAppointmentParamsSchema.safeParse({ id: '0' }).success).toBe(false);
    expect(cancelAppointmentParamsSchema.safeParse({ id: 'abc' }).success).toBe(false);
  });

  it('isAppointmentCancellable chỉ cho phép PENDING_PAYMENT và PAID + WAITING (mục 5.25)', () => {
    expect(isAppointmentCancellable('PENDING_PAYMENT', null)).toBe(true);
    expect(isAppointmentCancellable('PAID', 'WAITING')).toBe(true);

    expect(isAppointmentCancellable('PAID', 'ARRIVED')).toBe(false);
    expect(isAppointmentCancellable('PAID', 'IN_PROGRESS')).toBe(false);
    expect(isAppointmentCancellable('PAID', 'COMPLETED')).toBe(false);
    expect(isAppointmentCancellable('PAID', 'NO_SHOW')).toBe(false);
    expect(isAppointmentCancellable('PAID', null)).toBe(false);
    expect(isAppointmentCancellable('CANCELLED', null)).toBe(false);
  });
});
