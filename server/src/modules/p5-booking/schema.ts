import { z } from 'zod';
import { TIME_SLOTS } from '../../config/rules.js';
import { dayjs, VN_TIMEZONE } from '../../lib/time.js';

const bookingDateSchema = z.string('Vui lòng chọn ngày khám.').refine((date) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;

  const parsed = dayjs.tz(date, 'YYYY-MM-DD', VN_TIMEZONE);
  return parsed.isValid() && parsed.format('YYYY-MM-DD') === date;
}, 'Ngày khám phải hợp lệ và có định dạng YYYY-MM-DD.');

export const specialtyParamsSchema = z.object({
  id: z.coerce.number().int().positive('Mã chuyên khoa không hợp lệ.'),
});

export const doctorsQuerySchema = z.object({
  date: bookingDateSchema.optional(),
});

export const doctorParamsSchema = z.object({
  doctorId: z.coerce.number().int().positive('Mã bác sĩ không hợp lệ.'),
});

export const slotsQuerySchema = z.object({
  date: bookingDateSchema,
});

export const createAppointmentSchema = z.object({
  doctorId: z
    .number('Vui lòng chọn bác sĩ.')
    .int('Mã bác sĩ không hợp lệ.')
    .positive('Mã bác sĩ không hợp lệ.'),
  date: bookingDateSchema,
  timeSlot: z.enum(TIME_SLOTS, 'Khung giờ khám không hợp lệ.'),
  // SE-39: bắt buộc gửi lựa chọn BHYT (true hoặc false), không nhận số thẻ
  hasInsurance: z.boolean('Vui lòng chọn tình trạng bảo hiểm y tế.'),
  // Lý do thăm khám là tùy chọn, bác sĩ đọc trước khi khám
  reason: z
    .string('Lý do thăm khám không hợp lệ.')
    .trim()
    .normalize('NFC')
    .max(500, 'Lý do thăm khám tối đa 500 ký tự.')
    .optional(),
});

export type CreateAppointmentBody = z.infer<typeof createAppointmentSchema>;
