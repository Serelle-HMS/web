import { z } from 'zod';
import { DOCTOR_TITLES, PASSWORD_MIN_LENGTH } from '../../config/rules.js';
import { idSchema, pageSchema, searchTextSchema } from '../../lib/listQuery.js';

export const doctorsQuerySchema = z.object({
  status: z
    .enum(['ALL', 'ACTIVE', 'LOCKED'], 'Bộ lọc trạng thái không hợp lệ.')
    .optional()
    .default('ALL'),
  accepting: z
    .enum(['ALL', 'ACCEPTING', 'PAUSED'], 'Bộ lọc nhận khám không hợp lệ.')
    .optional()
    .default('ALL'),
  specialtyId: idSchema('Chuyên khoa không hợp lệ.').optional(),
  q: searchTextSchema,
  // Không gửi page thì trả tất cả (tab Nhận khám).
  page: pageSchema.optional(),
});

/** Chuỗi bắt buộc đã cắt khoảng trắng hai đầu. */
const requiredText = (label: string, max: number) =>
  z
    .string(`Vui lòng nhập ${label}.`)
    .trim()
    .min(1, `Vui lòng nhập ${label}.`)
    .max(max, `${label[0].toUpperCase()}${label.slice(1)} tối đa ${max} ký tự.`);

export const createDoctorSchema = z.object({
  fullName: z
    .string('Vui lòng nhập họ và tên.')
    .trim()
    .min(2, 'Họ và tên từ 2 đến 100 ký tự.')
    .max(100, 'Họ và tên từ 2 đến 100 ký tự.'),
  title: z.enum(DOCTOR_TITLES, 'Vui lòng chọn học hàm.'),
  email: z.string('Vui lòng nhập email.').trim().toLowerCase().email('Email không đúng định dạng.'),
  tempPassword: z
    .string('Vui lòng nhập mật khẩu tạm thời.')
    .min(PASSWORD_MIN_LENGTH, `Mật khẩu phải có ít nhất ${PASSWORD_MIN_LENGTH} ký tự.`),
  specialtyId: z
    .number('Vui lòng chọn chuyên khoa.')
    .int('Vui lòng chọn chuyên khoa.')
    .positive('Vui lòng chọn chuyên khoa.'),
  room: requiredText('phòng', 50),
  floor: requiredText('tầng', 50),
});

export const doctorIdParamsSchema = z.object({ id: idSchema('Mã bác sĩ không hợp lệ.') });

export const acceptingBodySchema = z.object({
  isAcceptingBookings: z.boolean('Cần gửi isAcceptingBookings là true hoặc false.'),
});

export type DoctorsQuery = z.infer<typeof doctorsQuerySchema>;
export type CreateDoctorInput = z.infer<typeof createDoctorSchema>;
