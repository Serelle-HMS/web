import { z } from 'zod';

export const appointmentListQuerySchema = z.object({
  status: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z
      .enum(
        ['ALL', 'PENDING_PAYMENT', 'PAID', 'CANCELLED', 'EXPIRED'],
        'Bộ lọc trạng thái không hợp lệ.',
      )
      .default('ALL'),
  ),
});
