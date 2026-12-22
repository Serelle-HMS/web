import { z } from 'zod';

export const DOCTOR_PATIENTS_FILTERS = ['ALL', 'FOLLOW_UP', 'ALLERGY', 'UNDECLARED'] as const;
export type DoctorPatientsFilter = (typeof DOCTOR_PATIENTS_FILTERS)[number];

export const doctorPatientsQuerySchema = z.object({
  q: z.string().trim().max(100, 'Từ khóa tìm kiếm tối đa 100 ký tự.').optional().default(''),
  filter: z
    .enum(DOCTOR_PATIENTS_FILTERS, 'Bộ lọc danh sách bệnh nhân không hợp lệ.')
    .optional()
    .default('ALL'),
  page: z.coerce
    .number('Số trang không hợp lệ.')
    .int('Số trang phải là số nguyên dương.')
    .positive('Số trang phải lớn hơn 0.')
    .optional()
    .default(1),
});

export type DoctorPatientsQuery = z.infer<typeof doctorPatientsQuerySchema>;
