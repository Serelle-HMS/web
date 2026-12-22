import { z } from 'zod';

// Chặn số trang và mã quá lớn để truy vấn không tràn số.
const MAX_PAGE = 1_000_000;
const MAX_ID = 2_147_483_647;

export const patientsQuerySchema = z.object({
  status: z
    .enum(['ALL', 'ACTIVE', 'LOCKED'], 'Bộ lọc trạng thái không hợp lệ.')
    .optional()
    .default('ALL'),
  profile: z
    .enum(['ALL', 'DECLARED', 'UNDECLARED'], 'Bộ lọc hồ sơ không hợp lệ.')
    .optional()
    .default('ALL'),
  q: z
    .string()
    .trim()
    .max(100, 'Từ khóa tìm kiếm tối đa 100 ký tự.')
    // Máy Mac có thể gửi chữ tiếng Việt dạng tổ hợp, dữ liệu trong DB là dạng dựng sẵn.
    .transform((value) => value.normalize('NFC'))
    .optional()
    .default(''),
  page: z.coerce
    .number('Số trang không hợp lệ.')
    .int('Số trang phải là số nguyên dương.')
    .positive('Số trang phải lớn hơn 0.')
    .max(MAX_PAGE, 'Số trang quá lớn.')
    .optional()
    .default(1),
});

export const userIdParamsSchema = z.object({
  userId: z.coerce
    .number('Mã tài khoản không hợp lệ.')
    .int('Mã tài khoản không hợp lệ.')
    .positive('Mã tài khoản không hợp lệ.')
    .max(MAX_ID, 'Mã tài khoản không hợp lệ.'),
});

export const lockBodySchema = z.object({
  locked: z.boolean('Cần gửi locked là true hoặc false.'),
});

export type PatientsQuery = z.infer<typeof patientsQuerySchema>;
