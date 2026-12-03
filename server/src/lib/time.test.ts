import { afterEach, describe, expect, it, vi } from 'vitest';
import { BOOKING_WINDOW_DAYS } from '../config/rules.js';
import {
  addDays,
  fromDbDate,
  isSlotEnded,
  isSlotPassed,
  isWeekday,
  isWithinBookingWindow,
  mondayOf,
  toDbDate,
  todayVN,
} from './time.js';

describe('server/src/lib/time.ts', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  describe('todayVN — ranh giới 23:59 và 00:00 giờ Việt Nam (UTC+7)', () => {
    it('trả về ngày cũ lúc 23:59:59 giờ Việt Nam (16:59:59 UTC)', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-12-03T16:59:59.000Z'));
      expect(todayVN()).toBe('2026-12-03');
    });

    it('chuyển sang ngày mới đúng 00:00:00 giờ Việt Nam (17:00:00 UTC)', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-12-03T17:00:00.000Z'));
      expect(todayVN()).toBe('2026-12-04');
    });

    it('xử lý đúng ranh giới giao thừa theo giờ Việt Nam', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-12-31T16:59:59.000Z'));
      expect(todayVN()).toBe('2026-12-31');

      vi.setSystemTime(new Date('2026-12-31T17:00:00.000Z'));
      expect(todayVN()).toBe('2027-01-01');
    });
  });

  describe('isSlotPassed & isSlotEnded — khung 07:00 lúc 08:59 và 09:00', () => {
    it('chưa kết thúc lúc 08:59 giờ Việt Nam', () => {
      vi.useFakeTimers();
      // 08:59 +07:00 = 01:59 UTC
      vi.setSystemTime(new Date('2026-12-03T01:59:00.000Z'));
      expect(isSlotPassed('2026-12-03', '07:00')).toBe(false);
      expect(isSlotEnded('2026-12-03', '07:00')).toBe(false);
    });

    it('đã kết thúc đúng 09:00 giờ Việt Nam', () => {
      vi.useFakeTimers();
      // 09:00 +07:00 = 02:00 UTC
      vi.setSystemTime(new Date('2026-12-03T02:00:00.000Z'));
      expect(isSlotPassed('2026-12-03', '07:00')).toBe(true);
      expect(isSlotEnded('2026-12-03', '07:00')).toBe(true);
      // Khung 09:00–11:00 lúc 09:00 vẫn đang diễn ra (chưa kết thúc)
      expect(isSlotPassed('2026-12-03', '09:00')).toBe(false);
    });

    it('trả về true cho ngày quá khứ và false cho ngày tương lai', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-12-03T01:00:00.000Z')); // 08:00 VN
      expect(isSlotPassed('2026-12-02', '15:00')).toBe(true);
      expect(isSlotPassed('2026-12-04', '07:00')).toBe(false);
    });
  });

  describe('isWeekday — Thứ 2 đến Thứ 6, loại Thứ 7 / Chủ nhật', () => {
    it('nhận Thứ 2 đến Thứ 6', () => {
      expect(isWeekday('2026-11-30')).toBe(true); // Thứ Hai
      expect(isWeekday('2026-12-01')).toBe(true); // Thứ Ba
      expect(isWeekday('2026-12-02')).toBe(true); // Thứ Tư
      expect(isWeekday('2026-12-03')).toBe(true); // Thứ Năm
      expect(isWeekday('2026-12-04')).toBe(true); // Thứ Sáu
    });

    it('từ chối Thứ 7 và Chủ nhật', () => {
      expect(isWeekday('2026-12-05')).toBe(false); // Thứ Bảy
      expect(isWeekday('2026-12-06')).toBe(false); // Chủ Nhật
    });

    it('từ chối chuỗi ngày không hợp lệ', () => {
      expect(isWeekday('2026-02-30')).toBe(false);
      expect(isWeekday('04/12/2026')).toBe(false);
      expect(isWeekday('')).toBe(false);
    });
  });

  describe('dải 30 ngày đặt khám (tính cả hai đầu, mục 5.30)', () => {
    it('cho phép từ hôm nay đến hôm nay + BOOKING_WINDOW_DAYS, chặn ngoài dải', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-12-03T02:00:00.000Z')); // 2026-12-03 09:00 VN
      const today = todayVN();
      expect(today).toBe('2026-12-03');

      const yesterday = addDays(today, -1);
      const lastDay = addDays(today, BOOKING_WINDOW_DAYS);
      const dayAfterLast = addDays(today, BOOKING_WINDOW_DAYS + 1);

      expect(lastDay).toBe('2027-01-02');
      expect(isWithinBookingWindow(yesterday)).toBe(false);
      expect(isWithinBookingWindow(today)).toBe(true);
      expect(isWithinBookingWindow(lastDay)).toBe(true);
      expect(isWithinBookingWindow(dayAfterLast)).toBe(false);
    });
  });

  describe('toDbDate, fromDbDate, addDays, mondayOf', () => {
    it('chuyển đổi qua lại giữa YYYY-MM-DD và Date UTC 00:00', () => {
      const dbDate = toDbDate('2026-12-04');
      expect(dbDate.toISOString()).toBe('2026-12-04T00:00:00.000Z');
      expect(fromDbDate(dbDate)).toBe('2026-12-04');
      expect(() => toDbDate('2026-02-30')).toThrow(RangeError);
    });

    it('cộng trừ ngày chính xác qua ranh giới tháng/năm', () => {
      expect(addDays('2026-12-03', 30)).toBe('2027-01-02');
      expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
      expect(addDays('2028-02-28', 1)).toBe('2028-02-29'); // năm nhuận
    });

    it('tìm đúng Thứ 2 của tuần cho mọi ngày từ Thứ 2 đến Chủ nhật', () => {
      expect(mondayOf('2026-11-30')).toBe('2026-11-30'); // Thứ Hai
      expect(mondayOf('2026-12-03')).toBe('2026-11-30'); // Thứ Năm
      expect(mondayOf('2026-12-05')).toBe('2026-11-30'); // Thứ Bảy
      expect(mondayOf('2026-12-06')).toBe('2026-11-30'); // Chủ Nhật
      expect(mondayOf('2026-12-07')).toBe('2026-12-07'); // Thứ Hai tuần sau
    });
  });
});
