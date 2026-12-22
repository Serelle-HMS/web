import { z } from 'zod';
import { mondayOf } from '../../lib/time.js';

function isMonday(date: string): boolean {
  try {
    return mondayOf(date) === date;
  } catch (error) {
    if (error instanceof RangeError) return false;
    throw error;
  }
}

export const doctorScheduleQuerySchema = z.object({
  weekStart: z
    .string()
    .transform((weekStart) => (weekStart === '' ? undefined : weekStart))
    .refine(
      (weekStart) => weekStart === undefined || isMonday(weekStart),
      'Tuần xem lịch phải bắt đầu từ Thứ 2 (dạng YYYY-MM-DD).',
    )
    .optional(),
});

export type DoctorScheduleQuery = z.infer<typeof doctorScheduleQuerySchema>;
