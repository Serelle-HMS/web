import { z } from 'zod';

export const VISIT_STATUSES = [
  'WAITING',
  'ARRIVED',
  'IN_PROGRESS',
  'COMPLETED',
  'NO_SHOW',
] as const;

export const visitStatusParamsSchema = z.object({
  id: z.coerce.number().int().positive('Mã lịch hẹn không hợp lệ.'),
});

export const updateVisitStatusBodySchema = z.object({
  visitStatus: z.enum(VISIT_STATUSES, 'Trạng thái lượt khám không hợp lệ.'),
});

export type VisitStatusParams = z.infer<typeof visitStatusParamsSchema>;
export type UpdateVisitStatusBody = z.infer<typeof updateVisitStatusBodySchema>;
