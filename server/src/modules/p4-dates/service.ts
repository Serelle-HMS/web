import type { AppointmentStatus } from '@prisma/client';
import {
  BOOKING_WINDOW_DAYS,
  SLOT_CAPACITY,
  TIME_SLOTS,
  type TimeSlot,
} from '../../config/rules.js';
import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import {
  addDays,
  dayjs,
  isSlotEnded,
  isWeekday,
  toDbDate,
  todayVN,
  VN_TIMEZONE,
} from '../../lib/time.js';

const ACTIVE_BOOKING_STATUSES: AppointmentStatus[] = ['PENDING_PAYMENT', 'PAID'];
const YMD_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export type BookingDateDisallowedReason =
  'INVALID_FORMAT' | 'PAST_DATE' | 'BEYOND_WINDOW' | 'WEEKEND';

export interface BookingDateCheckResult {
  allowed: boolean;
  reason: BookingDateDisallowedReason | null;
  message: string | null;
}

function isValidYmd(date: string): boolean {
  if (!YMD_PATTERN.test(date)) return false;
  const parsed = dayjs.tz(date, 'YYYY-MM-DD', VN_TIMEZONE);
  return parsed.isValid() && parsed.format('YYYY-MM-DD') === date;
}

/**
 * Mục 5.30: Kiểm tra ngày khám hợp lệ (chỉ Thứ 2 – Thứ 6, từ hôm nay đến hôm nay + 30 ngày theo giờ VN).
 * Hàm thuần, không phụ thuộc request để các module khác (SE-37) gọi lại.
 */
export function checkBookingDate(date: string, now?: Date | string): BookingDateCheckResult {
  if (!isValidYmd(date)) {
    return {
      allowed: false,
      reason: 'INVALID_FORMAT',
      message: 'Ngày khám không hợp lệ.',
    };
  }

  const today = todayVN(now);
  if (date < today) {
    return {
      allowed: false,
      reason: 'PAST_DATE',
      message: 'Không thể chọn ngày khám đã qua.',
    };
  }

  const maxDate = addDays(today, BOOKING_WINDOW_DAYS);
  if (date > maxDate) {
    return {
      allowed: false,
      reason: 'BEYOND_WINDOW',
      message: `Chỉ được đặt lịch khám trong vòng ${BOOKING_WINDOW_DAYS} ngày tới.`,
    };
  }

  if (!isWeekday(date)) {
    return {
      allowed: false,
      reason: 'WEEKEND',
      message: 'Phòng khám chỉ nhận đặt lịch từ Thứ 2 đến Thứ 6.',
    };
  }

  return {
    allowed: true,
    reason: null,
    message: null,
  };
}

/**
 * Ném 400 DATE_NOT_ALLOWED nếu ngày khám không thuộc quy tắc đặt khám (mục 5.30).
 */
export function assertBookingDateAllowed(date: string, now?: Date | string): void {
  const result = checkBookingDate(date, now);
  if (!result.allowed) {
    throw new AppError('DATE_NOT_ALLOWED', result.message ?? undefined);
  }
}

/**
 * Trả các khung giờ còn có thể chọn trong ngày `date` tại thời điểm `now` (chưa kết thúc).
 */
export function getSelectableSlotsForDate(date: string, now?: Date | string): TimeSlot[] {
  return TIME_SLOTS.filter((slot) => !isSlotEnded(date, slot, now));
}

/**
 * Mục 5.5 & 5.3: Lọc các bác sĩ còn ít nhất 1 khung giờ chọn được (chưa qua và chưa đầy 15 chỗ)
 * trong ngày `date`. Giữ nguyên thứ tự đầu vào của danh sách bác sĩ.
 */
export async function filterAvailableDoctorsByDate<T extends { id: number }>(
  doctors: T[],
  date: string,
  now?: Date | string,
): Promise<T[]> {
  const selectableSlots = getSelectableSlotsForDate(date, now);
  if (selectableSlots.length === 0 || doctors.length === 0) {
    return [];
  }

  const counts = await prisma.appointment.groupBy({
    by: ['doctorId', 'timeSlot'],
    where: {
      doctorId: { in: doctors.map((doctor) => doctor.id) },
      date: toDbDate(date),
      timeSlot: { in: selectableSlots },
      status: { in: ACTIVE_BOOKING_STATUSES },
    },
    _count: { _all: true },
  });

  const bookedByDoctorSlot = new Map(
    counts.map(({ doctorId, timeSlot, _count }) => [`${doctorId}:${timeSlot}`, _count._all]),
  );

  return doctors.filter((doctor) =>
    selectableSlots.some(
      (slot) => (bookedByDoctorSlot.get(`${doctor.id}:${slot}`) ?? 0) < SLOT_CAPACITY,
    ),
  );
}
