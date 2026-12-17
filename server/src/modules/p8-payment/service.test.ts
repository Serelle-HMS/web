import { describe, expect, it } from 'vitest';
import { AppError } from '../../lib/errors.js';
import { payAppointmentBodySchema, paymentAppointmentParamsSchema } from './schema.js';
import {
  assertPayableSchedule,
  buildTransferContent,
  formatInvoiceNumber,
  parseInvoiceSequence,
} from './service.js';

describe('p8-payment — unit tests', () => {
  it('buildTransferContent định dạng đúng SERELLE <patientCode> <DDMMYYYY>', () => {
    expect(buildTransferContent('BN000001', '2026-12-04')).toBe('SERELLE BN000001 04122026');
    expect(buildTransferContent('BN000123', '2026-01-09')).toBe('SERELLE BN000123 09012026');
  });

  it('formatInvoiceNumber và parseInvoiceSequence xử lý đúng chuẩn HD-YYYY-000001', () => {
    expect(formatInvoiceNumber('2026', 1)).toBe('HD-2026-000001');
    expect(formatInvoiceNumber('2026', 131)).toBe('HD-2026-000131');
    expect(parseInvoiceSequence('HD-2026-000131', '2026')).toBe(131);
    expect(parseInvoiceSequence('HD-2025-000131', '2026')).toBe(0);
    expect(parseInvoiceSequence('INVALID', '2026')).toBe(0);
  });

  it('assertPayableSchedule cho phép ngày tương lai và khung giờ hôm nay chưa kết thúc', () => {
    const now = '2026-12-07T08:59:00+07:00';
    expect(() => assertPayableSchedule('2026-12-07', '07:00', now)).not.toThrow();
    expect(() => assertPayableSchedule('2026-12-07', '09:00', now)).not.toThrow();
    expect(() => assertPayableSchedule('2026-12-08', '07:00', now)).not.toThrow();
  });

  it('assertPayableSchedule ném DATE_NOT_ALLOWED khi ngày khám đã qua', () => {
    const now = '2026-12-07T08:00:00+07:00';
    expect(() => assertPayableSchedule('2026-12-06', '15:00', now)).toThrowError(AppError);
    try {
      assertPayableSchedule('2026-12-06', '15:00', now);
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect((err as AppError).code).toBe('DATE_NOT_ALLOWED');
    }
  });

  it('assertPayableSchedule ném SLOT_PASSED khi khung giờ hôm nay đã kết thúc', () => {
    const now = '2026-12-07T09:00:00+07:00';
    try {
      assertPayableSchedule('2026-12-07', '07:00', now);
      expect.unreachable('Phải ném lỗi SLOT_PASSED');
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect((err as AppError).code).toBe('SLOT_PASSED');
    }
  });

  it('schema kiểm tra id phiếu và phương thức thanh toán', () => {
    expect(paymentAppointmentParamsSchema.safeParse({ id: '12' }).success).toBe(true);
    expect(paymentAppointmentParamsSchema.safeParse({ id: '0' }).success).toBe(false);
    expect(paymentAppointmentParamsSchema.safeParse({ id: 'abc' }).success).toBe(false);

    expect(payAppointmentBodySchema.safeParse({ method: 'QR' }).success).toBe(true);
    expect(payAppointmentBodySchema.safeParse({ method: 'EWALLET' }).success).toBe(true);
    expect(payAppointmentBodySchema.safeParse({ method: 'CASH' }).success).toBe(false);
    expect(payAppointmentBodySchema.safeParse({}).success).toBe(false);
  });
});
