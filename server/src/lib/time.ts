import dayjs from 'dayjs';
import timezone from 'dayjs/plugin/timezone.js';
import utc from 'dayjs/plugin/utc.js';

dayjs.extend(utc);
dayjs.extend(timezone);

export const VN_TIMEZONE = 'Asia/Ho_Chi_Minh';

export const TIME_SLOTS = ['07:00', '09:00', '13:00', '15:00'] as const;
export type TimeSlot = (typeof TIME_SLOTS)[number];

const SLOT_END_TIME: Record<TimeSlot, string> = {
  '07:00': '09:00',
  '09:00': '11:00',
  '13:00': '15:00',
  '15:00': '17:00',
};

export function nowVN() {
  return dayjs().tz(VN_TIMEZONE);
}

export function todayVN(): string {
  return nowVN().format('YYYY-MM-DD');
}

export function isWeekday(date: string): boolean {
  const parsed = dayjs.tz(date, 'YYYY-MM-DD', VN_TIMEZONE);
  if (!parsed.isValid() || parsed.format('YYYY-MM-DD') !== date) {
    return false;
  }
  const day = parsed.day();
  return day >= 1 && day <= 5;
}

export function isSlotPassed(date: string, timeSlot: TimeSlot): boolean {
  const today = todayVN();
  if (date < today) return true;
  if (date > today) return false;

  const endTime = SLOT_END_TIME[timeSlot];
  const slotEnd = dayjs.tz(`${date} ${endTime}`, 'YYYY-MM-DD HH:mm', VN_TIMEZONE);
  return !nowVN().isBefore(slotEnd);
}

export function toDateOnly(ymd: string): Date {
  return new Date(`${ymd}T00:00:00.000Z`);
}

export function fromDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export { dayjs };
