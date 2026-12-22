import { z } from 'zod';

const INVALID_PERIOD = 'Kỳ không hợp lệ.';
const INVALID_YEAR = 'Năm không hợp lệ.';

export const capacityQuerySchema = z.object({
  period: z.enum(['WEEK', 'MONTH'], INVALID_PERIOD).optional().default('WEEK'),
});

/** Dùng chung cho hồ sơ mới, tỷ lệ tái khám và lượt khám theo chuyên khoa. */
export const recentQuerySchema = z.object({
  period: z.enum(['LAST_7_DAYS', 'LAST_30_DAYS'], INVALID_PERIOD).optional().default('LAST_7_DAYS'),
});

export const yearQuerySchema = z.object({
  year: z.coerce
    .number(INVALID_YEAR)
    .int(INVALID_YEAR)
    .min(2000, INVALID_YEAR)
    .max(2100, INVALID_YEAR)
    .optional(),
});

export const upcomingQuerySchema = z.object({
  period: z.enum(['WEEK', 'NEXT_WEEK'], INVALID_PERIOD).optional().default('WEEK'),
});

export const weeksQuerySchema = z.object({
  weeks: z.enum(['6', '12'], 'Số tuần chỉ nhận 6 hoặc 12.').optional().default('6'),
});

export const emptyQuerySchema = z.object({});

export type CapacityPeriod = z.infer<typeof capacityQuerySchema>['period'];
export type RecentPeriod = z.infer<typeof recentQuerySchema>['period'];
export type UpcomingPeriod = z.infer<typeof upcomingQuerySchema>['period'];
