// Không dùng new Date() hay Date.now() trực tiếp để so sánh ngày khám. Luôn dùng các hàm này.

import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat.js';
import timezone from 'dayjs/plugin/timezone.js';
import utc from 'dayjs/plugin/utc.js';
import { BOOKING_WINDOW_DAYS, SLOT_END, TIME_SLOTS, type TimeSlot } from '../config/rules.js';

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(customParseFormat);

export const VN_TIMEZONE = 'Asia/Ho_Chi_Minh';
export { SLOT_END, TIME_SLOTS, type TimeSlot };

const YMD_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function parseDateVN(date: string) {
  if (!YMD_PATTERN.test(date)) return null;
  const parsed = dayjs.tz(date, 'YYYY-MM-DD', VN_TIMEZONE);
  if (!parsed.isValid() || parsed.format('YYYY-MM-DD') !== date) {
    return null;
  }
  return parsed;
}

export function nowVN(now?: dayjs.ConfigType) {
  return dayjs(now).tz(VN_TIMEZONE);
}

export function todayVN(now?: dayjs.ConfigType): string {
  return nowVN(now).format('YYYY-MM-DD');
}

export function toDbDate(ymd: string): Date {
  if (!parseDateVN(ymd)) {
    throw new RangeError(`Ngày không hợp lệ (cần dạng YYYY-MM-DD): ${ymd}`);
  }
  return new Date(`${ymd}T00:00:00.000Z`);
}

export function fromDbDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function isWeekday(date: string): boolean {
  const parsed = parseDateVN(date);
  if (!parsed) return false;
  const day = parsed.day();
  return day >= 1 && day <= 5;
}

export function isSlotEnded(date: string, timeSlot: TimeSlot, now?: dayjs.ConfigType): boolean {
  const today = todayVN(now);
  if (date < today) return true;
  if (date > today) return false;

  const endTime = SLOT_END[timeSlot];
  const slotEnd = dayjs.tz(`${date} ${endTime}`, 'YYYY-MM-DD HH:mm', VN_TIMEZONE);
  return !nowVN(now).isBefore(slotEnd);
}

export function isSlotPassed(date: string, timeSlot: TimeSlot, now?: dayjs.ConfigType): boolean {
  return isSlotEnded(date, timeSlot, now);
}

export function addDays(date: string, days: number): string {
  const parsed = parseDateVN(date);
  if (!parsed) {
    throw new RangeError(`Ngày không hợp lệ (cần dạng YYYY-MM-DD): ${date}`);
  }
  return parsed.add(days, 'day').format('YYYY-MM-DD');
}

export function mondayOf(date: string): string {
  const parsed = parseDateVN(date);
  if (!parsed) {
    throw new RangeError(`Ngày không hợp lệ (cần dạng YYYY-MM-DD): ${date}`);
  }
  const offset = (parsed.day() + 6) % 7;
  return parsed.subtract(offset, 'day').format('YYYY-MM-DD');
}

export function isWithinBookingWindow(date: string, now?: dayjs.ConfigType): boolean {
  if (!parseDateVN(date)) return false;
  const today = todayVN(now);
  const maxDate = addDays(today, BOOKING_WINDOW_DAYS);
  return date >= today && date <= maxDate;
}

export { dayjs };
