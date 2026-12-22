import { z } from 'zod';
import { idSchema, pageSchema, searchTextSchema } from '../../lib/listQuery.js';

export const patientsQuerySchema = z.object({
  status: z
    .enum(['ALL', 'ACTIVE', 'LOCKED'], 'Bộ lọc trạng thái không hợp lệ.')
    .optional()
    .default('ALL'),
  profile: z
    .enum(['ALL', 'DECLARED', 'UNDECLARED'], 'Bộ lọc hồ sơ không hợp lệ.')
    .optional()
    .default('ALL'),
  q: searchTextSchema,
  page: pageSchema.optional().default(1),
});

export const userIdParamsSchema = z.object({
  userId: idSchema('Mã tài khoản không hợp lệ.'),
});

export const lockBodySchema = z.object({
  locked: z.boolean('Cần gửi locked là true hoặc false.'),
});

export type PatientsQuery = z.infer<typeof patientsQuerySchema>;
