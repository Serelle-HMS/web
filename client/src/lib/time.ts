import dayjs from 'dayjs';
import timezone from 'dayjs/plugin/timezone';
import utc from 'dayjs/plugin/utc';

dayjs.extend(utc);
dayjs.extend(timezone);

export const VN_TIMEZONE = 'Asia/Ho_Chi_Minh';

export const TIME_SLOTS = ['07:00', '09:00', '13:00', '15:00'] as const;
export type TimeSlot = (typeof TIME_SLOTS)[number];

const SLOT_LABELS: Record<TimeSlot, string> = {
  '07:00': '07:00 – 09:00',
  '09:00': '09:00 – 11:00',
  '13:00': '13:00 – 15:00',
  '15:00': '15:00 – 17:00',
};

const SLOT_END_TIME: Record<TimeSlot, string> = {
  '07:00': '09:00',
  '09:00': '11:00',
  '13:00': '15:00',
  '15:00': '17:00',
};

const VIETNAMESE_WEEKDAYS = [
  'Chủ Nhật',
  'Thứ Hai',
  'Thứ Ba',
  'Thứ Tư',
  'Thứ Năm',
  'Thứ Sáu',
  'Thứ Bảy',
] as const;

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

/** Ví dụ: "2026-12-04" -> "Thứ Sáu, 04/12/2026" */
export function formatDateVN(date: string): string {
  const parsed = dayjs.tz(date, 'YYYY-MM-DD', VN_TIMEZONE);
  if (!parsed.isValid()) return date;
  const weekday = VIETNAMESE_WEEKDAYS[parsed.day()];
  return `${weekday}, ${parsed.format('DD/MM/YYYY')}`;
}

/** Ví dụ: "2026-12-04" -> "04/12/2026" */
export function formatShortDateVN(date: string): string {
  const parsed = dayjs.tz(date, 'YYYY-MM-DD', VN_TIMEZONE);
  if (!parsed.isValid()) return date;
  return parsed.format('DD/MM/YYYY');
}

/** Ví dụ: "09:00" -> "09:00 – 11:00" */
export function formatTimeSlot(timeSlot: string): string {
  return SLOT_LABELS[timeSlot as TimeSlot] ?? timeSlot;
}

/** Ví dụ: 150000 -> "150.000 đ" */
export function formatVND(amount: number): string {
  return `${new Intl.NumberFormat('vi-VN').format(Math.round(amount))} đ`;
}

export { dayjs };
