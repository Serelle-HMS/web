import { z } from 'zod';

export const invoiceParamsSchema = z.object({
  id: z.coerce.number().int().positive('Mã phiếu khám không hợp lệ.'),
});

export type InvoiceParams = z.infer<typeof invoiceParamsSchema>;
