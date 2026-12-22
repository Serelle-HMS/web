import { ALMOST_FULL_THRESHOLD, SLOT_CAPACITY, TIME_SLOTS } from '../../config/rules.js';
import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import {
  addDays,
  fromDbDate,
  isSlotEnded,
  mondayOf,
  toDbDate,
  todayVN,
  type TimeSlot,
} from '../../lib/time.js';
import type { DoctorScheduleQuery } from './schema.js';

/** Lịch khám từ Thứ 2 đến Thứ 6. */
const WORKING_DAYS = 5;

function slotState(date: string, timeSlot: TimeSlot, booked: number) {
  if (isSlotEnded(date, timeSlot)) return 'PASSED';
  const remaining = SLOT_CAPACITY - booked;
  if (remaining <= 0) return 'FULL';
  if (remaining <= ALMOST_FULL_THRESHOLD) return 'ALMOST_FULL';
  return 'AVAILABLE';
}

export async function getDoctorWeekSchedule(doctorId: number | null, query: DoctorScheduleQuery) {
  if (doctorId === null) throw new AppError('FORBIDDEN');

  const weekStart = query.weekStart ?? mondayOf(todayVN());
  const dates = Array.from({ length: WORKING_DAYS }, (_, index) => addDays(weekStart, index));

  // Một truy vấn gộp cho cả tuần; phía bác sĩ chỉ đếm phiếu đã thanh toán (Danh sách API 5.3).
  const groups = await prisma.appointment.groupBy({
    by: ['date', 'timeSlot'],
    where: { doctorId, status: 'PAID', date: { in: dates.map(toDbDate) } },
    _count: { _all: true },
  });
  const counts = new Map(
    groups.map((group) => [`${fromDbDate(group.date)} ${group.timeSlot}`, group._count._all]),
  );

  const days = dates.map((date) => {
    const slots = TIME_SLOTS.map((timeSlot) => {
      const booked = counts.get(`${date} ${timeSlot}`) ?? 0;
      return {
        timeSlot,
        booked,
        capacity: SLOT_CAPACITY,
        state: slotState(date, timeSlot, booked),
      };
    });
    return { date, total: slots.reduce((sum, slot) => sum + slot.booked, 0), slots };
  });

  return { weekStart, days };
}
