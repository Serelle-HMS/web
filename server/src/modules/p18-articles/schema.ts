import { z } from 'zod';

const MAX_ID = 2_147_483_647;
const INVALID_SPECIALTY = 'Mã chuyên khoa không hợp lệ.';

export const articlesQuerySchema = z.object({
  // Bỏ trống coi như không lọc.
  specialtyId: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.coerce
      .number(INVALID_SPECIALTY)
      .int(INVALID_SPECIALTY)
      .positive(INVALID_SPECIALTY)
      .max(MAX_ID, INVALID_SPECIALTY)
      .optional(),
  ),
});
