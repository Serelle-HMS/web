import { z } from 'zod';

export const paymentAppointmentParamsSchema = z.object({
  id: z.coerce.number().int().positive('Mã phiếu khám không hợp lệ.'),
});

export const payAppointmentBodySchema = z.object({
  method: z.enum(['QR', 'EWALLET'], 'Phương thức thanh toán không hợp lệ.'),
});

export type PaymentAppointmentParams = z.infer<typeof paymentAppointmentParamsSchema>;
export type PayAppointmentBody = z.infer<typeof payAppointmentBodySchema>;
