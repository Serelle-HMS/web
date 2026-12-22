import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SLOT_CAPACITY } from '../../config/rules.js';
import { AppError } from '../../lib/errors.js';
import {
  assertBookingDateAllowed,
  checkBookingDate,
  filterAvailableDoctorsByDate,
  getSelectableSlotsForDate,
} from './service.js';

const { prisma } = vi.hoisted(() => ({
  prisma: {
    appointment: {
      groupBy: vi.fn(),
    },
  },
}));

vi.mock('../../lib/prisma.js', () => ({ prisma }));

describe('p4-dates — quy tắc ngày khám và lọc bác sĩ còn lịch theo ngày', () => {
  // Thứ Hai 2026-12-07 08:00 giờ Việt Nam
  const baseNow = '2026-12-07T08:00:00+07:00';

  beforeEach(() => {
    vi.resetAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('checkBookingDate & assertBookingDateAllowed', () => {
    it('chấp nhận hôm nay (Thứ 2) và ngày Thứ 2–Thứ 6 trong vòng 30 ngày', () => {
      expect(checkBookingDate('2026-12-07', baseNow)).toEqual({
        allowed: true,
        reason: null,
        message: null,
      });
      // Hôm nay + 30 ngày = 2027-01-06 (Thứ Tư) -> vẫn hợp lệ
      expect(checkBookingDate('2027-01-06', baseNow).allowed).toBe(true);
      expect(() => assertBookingDateAllowed('2027-01-06', baseNow)).not.toThrow();
    });

    it('từ chối Thứ 7 và Chủ nhật với lý do WEEKEND và mã lỗi DATE_NOT_ALLOWED', () => {
      expect(checkBookingDate('2026-12-12', baseNow)).toMatchObject({
        allowed: false,
        reason: 'WEEKEND',
      });
      expect(checkBookingDate('2026-12-13', baseNow)).toMatchObject({
        allowed: false,
        reason: 'WEEKEND',
      });

      for (const weekend of ['2026-12-12', '2026-12-13']) {
        try {
          assertBookingDateAllowed(weekend, baseNow);
          expect.unreachable('Phải ném DATE_NOT_ALLOWED');
        } catch (err) {
          expect(err).toBeInstanceOf(AppError);
          expect((err as AppError).code).toBe('DATE_NOT_ALLOWED');
          expect((err as AppError).status).toBe(400);
        }
      }
    });

    it('từ chối ngày đã qua với lý do PAST_DATE và mã lỗi DATE_NOT_ALLOWED', () => {
      expect(checkBookingDate('2026-12-06', baseNow)).toMatchObject({
        allowed: false,
        reason: 'PAST_DATE',
      });
      expect(() => assertBookingDateAllowed('2026-12-04', baseNow)).toThrowError(AppError);
    });

    it('từ chối ngày thứ 31 với lý do BEYOND_WINDOW và mã lỗi DATE_NOT_ALLOWED', () => {
      // 2026-12-07 + 31 ngày = 2027-01-07 (Thứ Năm)
      expect(checkBookingDate('2027-01-07', baseNow)).toMatchObject({
        allowed: false,
        reason: 'BEYOND_WINDOW',
      });
      try {
        assertBookingDateAllowed('2027-01-07', baseNow);
        expect.unreachable('Phải ném DATE_NOT_ALLOWED');
      } catch (err) {
        expect(err).toBeInstanceOf(AppError);
        expect((err as AppError).code).toBe('DATE_NOT_ALLOWED');
      }
    });

    it('từ chối chuỗi ngày sai định dạng với INVALID_FORMAT', () => {
      expect(checkBookingDate('2026-02-30', baseNow)).toMatchObject({
        allowed: false,
        reason: 'INVALID_FORMAT',
      });
    });

    it('hôm nay lúc 16:30 còn khung 15:00; hôm nay sau 17:00 không còn khung nào chọn được', () => {
      const at1630 = '2026-12-07T16:30:00+07:00';
      const at1705 = '2026-12-07T17:05:00+07:00';

      expect(checkBookingDate('2026-12-07', at1630).allowed).toBe(true);
      expect(getSelectableSlotsForDate('2026-12-07', at1630)).toEqual(['15:00']);

      expect(checkBookingDate('2026-12-07', at1705).allowed).toBe(true);
      expect(getSelectableSlotsForDate('2026-12-07', at1705)).toEqual([]);
    });
  });

  describe('filterAvailableDoctorsByDate', () => {
    const doctors = [
      { id: 1, fullName: 'BS. Nguyễn Văn An' },
      { id: 2, fullName: 'BS. Trần Thị Bình' },
    ];

    it('giữ bác sĩ còn ít nhất 1 khung giờ chưa đầy và ẩn bác sĩ kín cả 4 khung', async () => {
      prisma.appointment.groupBy.mockResolvedValue([
        { doctorId: 1, timeSlot: '07:00', _count: { _all: SLOT_CAPACITY } },
        { doctorId: 1, timeSlot: '09:00', _count: { _all: SLOT_CAPACITY } },
        { doctorId: 1, timeSlot: '13:00', _count: { _all: SLOT_CAPACITY } },
        { doctorId: 1, timeSlot: '15:00', _count: { _all: SLOT_CAPACITY } },
        { doctorId: 2, timeSlot: '07:00', _count: { _all: SLOT_CAPACITY } },
        { doctorId: 2, timeSlot: '09:00', _count: { _all: SLOT_CAPACITY } },
        { doctorId: 2, timeSlot: '13:00', _count: { _all: SLOT_CAPACITY } },
        { doctorId: 2, timeSlot: '15:00', _count: { _all: SLOT_CAPACITY - 1 } },
      ]);

      const result = await filterAvailableDoctorsByDate(doctors, '2026-12-08', baseNow);
      expect(result).toEqual([doctors[1]]);
      expect(prisma.appointment.groupBy).toHaveBeenCalledTimes(1);
    });

    it('hôm nay lúc 16:30 chỉ kiểm tra khung 15:00 và giữ bác sĩ còn chỗ', async () => {
      const at1630 = '2026-12-07T16:30:00+07:00';
      prisma.appointment.groupBy.mockResolvedValue([
        { doctorId: 1, timeSlot: '15:00', _count: { _all: SLOT_CAPACITY } },
        { doctorId: 2, timeSlot: '15:00', _count: { _all: SLOT_CAPACITY - 2 } },
      ]);

      const result = await filterAvailableDoctorsByDate(doctors, '2026-12-07', at1630);
      expect(result).toEqual([doctors[1]]);
      expect(prisma.appointment.groupBy).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            timeSlot: { in: ['15:00'] },
          }),
        }),
      );
    });

    it('hôm nay sau 17:00 trả mảng rỗng mà không truy vấn database', async () => {
      const at1705 = '2026-12-07T17:05:00+07:00';

      const result = await filterAvailableDoctorsByDate(doctors, '2026-12-07', at1705);
      expect(result).toEqual([]);
      expect(prisma.appointment.groupBy).not.toHaveBeenCalled();
    });
  });
});
