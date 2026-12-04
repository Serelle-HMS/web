import { z } from 'zod';
import { toDbDate } from '../../lib/time.js';

export const doctorDayAppointmentsQuerySchema = z.object({
  date: z
    .string()
    .transform((date) => (date === '' ? undefined : date))
    .refine((date) => {
      if (date === undefined) return true;

      try {
        toDbDate(date);
        return true;
      } catch (error) {
        if (error instanceof RangeError) return false;
        throw error;
      }
    }, 'Ngày khám không hợp lệ (cần dạng YYYY-MM-DD).')
    .optional(),
});

export const doctorAppointmentParamsSchema = z.object({
  id: z.coerce.number().int().positive('Mã phiếu không hợp lệ.'),
});

export type DoctorDayAppointmentsQuery = z.infer<typeof doctorDayAppointmentsQuerySchema>;
