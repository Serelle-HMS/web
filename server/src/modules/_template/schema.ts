import { z } from 'zod';

export const exampleParamsSchema = z.object({
  id: z.coerce.number().int().positive('Mã phiếu không hợp lệ.'),
});

export const exampleQuerySchema = z.object({
  page: z.coerce.number().int().min(1, 'Số trang phải từ 1 trở lên.').optional(),
  q: z.string().trim().max(100, 'Từ khóa tối đa 100 ký tự.').optional(),
});

export const exampleBodySchema = z.object({
  note: z
    .string('Vui lòng nhập nội dung.')
    .trim()
    .min(1, 'Vui lòng nhập nội dung.')
    .max(500, 'Nội dung tối đa 500 ký tự.'),
});

export type ExampleParams = z.infer<typeof exampleParamsSchema>;
export type ExampleQuery = z.infer<typeof exampleQuerySchema>;
export type ExampleBody = z.infer<typeof exampleBodySchema>;
