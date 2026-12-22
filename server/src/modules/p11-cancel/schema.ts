import { z } from 'zod';

export const cancelAppointmentParamsSchema = z.object({
  id: z.coerce.number().int().positive('Mã phiếu khám không hợp lệ.'),
});

export type CancelAppointmentParams = z.infer<typeof cancelAppointmentParamsSchema>;
