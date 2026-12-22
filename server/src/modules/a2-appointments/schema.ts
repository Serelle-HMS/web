import { z } from 'zod';
import { CUSTOM_PERIOD_MAX_DAYS } from '../../config/rules.js';
import { idSchema, pageSchema, searchTextSchema } from '../../lib/listQuery.js';
import { countDays } from '../../lib/period.js';
import { toDbDate } from '../../lib/time.js';

function isDate(value: string) {
  try {
    toDbDate(value);
    return true;
  } catch {
    return false;
  }
}

export const appointmentsQuerySchema = z
  .object({
    status: z
      .enum(
        ['ALL', 'WAITING', 'COMPLETED', 'CANCELLED', 'NO_SHOW'],
        'Bộ lọc trạng thái không hợp lệ.',
      )
      .optional()
      .default('ALL'),
    period: z.enum(['WEEK', 'MONTH', 'CUSTOM'], 'Kỳ không hợp lệ.').optional().default('WEEK'),
    // Chỉ dùng khi period = CUSTOM nên chỉ kiểm tra lúc đó.
    from: z.string('Ngày bắt đầu không hợp lệ.').optional(),
    to: z.string('Ngày kết thúc không hợp lệ.').optional(),
    specialtyId: idSchema('Mã chuyên khoa không hợp lệ.').optional(),
    doctorId: idSchema('Mã bác sĩ không hợp lệ.').optional(),
    q: searchTextSchema,
    sort: z
      .enum(
        ['code', 'date', 'specialty', 'doctor', 'patientCode', 'price', 'status'],
        'Cột sắp xếp không hợp lệ.',
      )
      .optional()
      .default('code'),
    order: z.enum(['desc', 'asc'], 'Chiều sắp xếp không hợp lệ.').optional().default('desc'),
    page: pageSchema.optional().default(1),
  })
  .superRefine(({ period, from, to }, ctx) => {
    if (period !== 'CUSTOM') return;
    const fail = (field: 'from' | 'to', message: string) =>
      ctx.addIssue({ code: 'custom', path: [field], message });

    if (!from || !isDate(from)) fail('from', 'Chọn ngày bắt đầu (YYYY-MM-DD).');
    if (!to || !isDate(to)) fail('to', 'Chọn ngày kết thúc (YYYY-MM-DD).');
    if (!from || !to || !isDate(from) || !isDate(to)) return;

    if (to < from) {
      fail('to', 'Ngày kết thúc phải từ ngày bắt đầu trở đi.');
    } else if (countDays({ from, to }) > CUSTOM_PERIOD_MAX_DAYS) {
      fail('to', `Khoảng ngày tối đa ${CUSTOM_PERIOD_MAX_DAYS} ngày.`);
    }
  });

export type AppointmentsQuery = z.infer<typeof appointmentsQuerySchema>;
