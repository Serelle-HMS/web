import { z } from 'zod';

const TIME_HHMM_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const reminderParamsSchema = z.object({
  id: z.coerce.number().int().positive('Mã lịch nhắc không hợp lệ.'),
});

export const createReminderBodySchema = z.object({
  appointmentId: z
    .number('Vui lòng chọn lượt khám có đơn thuốc.')
    .int('Mã lượt khám không hợp lệ.')
    .positive('Mã lượt khám không hợp lệ.'),
  time: z
    .string('Vui lòng chọn giờ nhắc uống thuốc.')
    .regex(TIME_HHMM_PATTERN, 'Giờ nhắc phải đúng định dạng HH:mm (từ 00:00 đến 23:59).'),
  prescriptionItemIds: z
    .array(z.number().int().positive('Mã thuốc không hợp lệ.'), 'Vui lòng chọn ít nhất một thuốc.')
    .min(1, 'Vui lòng chọn ít nhất một thuốc.'),
});

export const toggleReminderBodySchema = z.object({
  enabled: z.boolean('Trạng thái bật/tắt không hợp lệ.'),
});

export type ReminderParams = z.infer<typeof reminderParamsSchema>;
export type CreateReminderBody = z.infer<typeof createReminderBodySchema>;
export type ToggleReminderBody = z.infer<typeof toggleReminderBodySchema>;
