import { z } from 'zod';

export const appointmentIdParamsSchema = z.object({
  appointmentId: z.coerce.number().int().positive('Mã lịch hẹn không hợp lệ.'),
});

export const imageIdParamsSchema = z.object({
  imageId: z.coerce.number().int().positive('Mã ảnh không hợp lệ.'),
});

export type AppointmentIdParams = z.infer<typeof appointmentIdParamsSchema>;
export type ImageIdParams = z.infer<typeof imageIdParamsSchema>;
