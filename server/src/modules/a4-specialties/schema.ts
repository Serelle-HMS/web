import { z } from 'zod';
import { SPECIALTY_PRICE_MAX, SPECIALTY_PRICE_MIN } from '../../config/rules.js';
import { idSchema } from '../../lib/listQuery.js';

export const specialtiesQuerySchema = z.object({
  accepting: z
    .enum(['ALL', 'ACTIVE', 'PAUSED'], 'Bộ lọc nhận khám không hợp lệ.')
    .optional()
    .default('ALL'),
});

export const specialtyIdParamsSchema = z.object({ id: idSchema('Mã chuyên khoa không hợp lệ.') });

/** Đoạn chữ đã cắt khoảng trắng và đưa về dạng dựng sẵn (máy Mac có thể gửi dạng tổ hợp). */
const text = (label: string, max: number) =>
  z
    .string(`Vui lòng nhập ${label}.`)
    .trim()
    .normalize('NFC')
    .max(max, `${label[0].toUpperCase()}${label.slice(1)} tối đa ${max} ký tự.`);

const PRICE_MESSAGE = 'Giá khám là số nguyên từ 1.000 đến 10.000.000 đồng.';

export const updateSpecialtySchema = z
  .object({
    name: text('tên chuyên khoa', 100).min(1, 'Vui lòng nhập tên chuyên khoa.').optional(),
    shortDescription: text('phạm vi khám', 500).optional(),
    note: text('lưu ý trước khi khám', 1000).optional(),
    price: z
      .number(PRICE_MESSAGE)
      .int(PRICE_MESSAGE)
      .min(SPECIALTY_PRICE_MIN, PRICE_MESSAGE)
      .max(SPECIALTY_PRICE_MAX, PRICE_MESSAGE)
      .optional(),
    isActive: z.boolean('Cần gửi isActive là true hoặc false.').optional(),
  })
  .refine(
    (body) => Object.values(body).some((value) => value !== undefined),
    'Không có thông tin nào để lưu.',
  );

export type SpecialtiesQuery = z.infer<typeof specialtiesQuerySchema>;
export type UpdateSpecialtyInput = z.infer<typeof updateSpecialtySchema>;
