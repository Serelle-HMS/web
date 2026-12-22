import { z } from 'zod';

export const patientIdParamsSchema = z.object({
  patientId: z.coerce.number().int().positive('Mã bệnh nhân không hợp lệ.'),
});

export type PatientIdParams = z.infer<typeof patientIdParamsSchema>;
