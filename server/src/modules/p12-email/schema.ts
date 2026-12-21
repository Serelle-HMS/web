import { z } from 'zod';

export const sendReminderParamsSchema = z.object({
  id: z.coerce.number().int().positive('Mã phiếu khám không hợp lệ.'),
});

export type SendReminderParams = z.infer<typeof sendReminderParamsSchema>;
