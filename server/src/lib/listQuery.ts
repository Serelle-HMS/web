import { z } from 'zod';

// Chặn số trang và mã quá lớn để truy vấn không tràn số.
const MAX_PAGE = 1_000_000;
const MAX_ID = 2_147_483_647;

/** Tham số `q` của các danh sách. Máy Mac có thể gửi tiếng Việt dạng tổ hợp, DB lưu dạng dựng sẵn. */
export const searchTextSchema = z
  .string()
  .trim()
  .max(100, 'Từ khóa tìm kiếm tối đa 100 ký tự.')
  .transform((value) => value.normalize('NFC'))
  .optional()
  .default('');

export const pageSchema = z.coerce
  .number('Số trang không hợp lệ.')
  .int('Số trang phải là số nguyên dương.')
  .positive('Số trang phải lớn hơn 0.')
  .max(MAX_PAGE, 'Số trang quá lớn.');

export function idSchema(message: string) {
  return z.coerce.number(message).int(message).positive(message).max(MAX_ID, message);
}

/** Điều kiện "chứa chuỗi" không phân biệt hoa thường. Prisma không tự thoát %, _ của ILIKE. */
export function containsText(value: string) {
  return { contains: value.replace(/[\\%_]/g, '\\$&'), mode: 'insensitive' } as const;
}
