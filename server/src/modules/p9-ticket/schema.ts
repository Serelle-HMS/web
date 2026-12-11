import { z } from 'zod';

export const ticketParamsSchema = z.object({
  id: z.coerce.number().int().positive('Mã phiếu khám không hợp lệ.'),
});

export type TicketParams = z.infer<typeof ticketParamsSchema>;
