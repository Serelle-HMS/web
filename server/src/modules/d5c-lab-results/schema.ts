import { z } from 'zod';

export const LAB_RESULTS_FILTERS = ['ALL', 'HAS_IMAGES', 'FOLLOW_UP'] as const;
export type LabResultsFilter = (typeof LAB_RESULTS_FILTERS)[number];

export const doctorLabResultsQuerySchema = z.object({
  filter: z.preprocess(
    (value) => (value === undefined || value === '' ? 'ALL' : value),
    z.enum(LAB_RESULTS_FILTERS, 'Bộ lọc không hợp lệ (chỉ nhận ALL, HAS_IMAGES hoặc FOLLOW_UP).'),
  ),
  page: z.preprocess(
    (value) => (value === undefined || value === '' ? 1 : value),
    z.coerce
      .number('Số trang không hợp lệ.')
      .int('Số trang phải là số nguyên dương.')
      .positive('Số trang phải là số nguyên dương.'),
  ),
});

export type DoctorLabResultsQuery = z.infer<typeof doctorLabResultsQuerySchema>;
