import { z } from 'zod';

export const PRESCRIPTION_FILTERS = ['ALL', 'ALLERGY'] as const;
export type PrescriptionFilter = (typeof PRESCRIPTION_FILTERS)[number];

export const doctorPrescriptionsQuerySchema = z.object({
  q: z
    .string('Từ khóa tìm kiếm không hợp lệ.')
    .optional()
    .transform((value) => {
      const trimmed = value?.trim();
      return trimmed && trimmed.length > 0 ? trimmed : undefined;
    }),
  filter: z.preprocess(
    (value) => (value === undefined || value === '' ? 'ALL' : value),
    z.enum(PRESCRIPTION_FILTERS, 'Bộ lọc không hợp lệ (chỉ nhận ALL hoặc ALLERGY).'),
  ),
  page: z.preprocess(
    (value) => (value === undefined || value === '' ? 1 : value),
    z.coerce
      .number('Số trang không hợp lệ.')
      .int('Số trang phải là số nguyên dương.')
      .positive('Số trang phải là số nguyên dương.'),
  ),
});

export type DoctorPrescriptionsQuery = z.infer<typeof doctorPrescriptionsQuerySchema>;
