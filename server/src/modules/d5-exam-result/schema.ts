import { z } from 'zod';
import { toDbDate } from '../../lib/time.js';

export const appointmentIdParamsSchema = z.object({
  id: z.coerce.number().int().positive('Mã lịch hẹn không hợp lệ.'),
});

export const imageIdParamsSchema = z.object({
  id: z.coerce.number().int().positive('Mã lịch hẹn không hợp lệ.'),
  imageId: z.coerce.number().int().positive('Mã ảnh không hợp lệ.'),
});

export const prescriptionItemInputSchema = z.object({
  name: z
    .string('Vui lòng nhập tên thuốc.')
    .trim()
    .min(1, 'Vui lòng nhập tên thuốc.')
    .max(200, 'Tên thuốc tối đa 200 ký tự.'),
  dosage: z
    .string('Vui lòng nhập liều dùng.')
    .trim()
    .min(1, 'Vui lòng nhập liều dùng.')
    .max(200, 'Liều dùng tối đa 200 ký tự.'),
  instructions: z.string().trim().max(500, 'Hướng dẫn tối đa 500 ký tự.').optional().default(''),
});

export const saveExamResultBodySchema = z
  .object({
    resultText: z
      .string('Vui lòng nhập kết quả khám và điều trị.')
      .trim()
      .min(1, 'Vui lòng nhập kết quả khám và điều trị.'),
    labResults: z
      .string()
      .trim()
      .nullable()
      .optional()
      .transform((value) => (value && value.length > 0 ? value : null)),
    prescription: z.array(prescriptionItemInputSchema).optional().default([]),
    followUpDate: z
      .string()
      .trim()
      .nullable()
      .optional()
      .transform((value) => (value && value.length > 0 ? value : null)),
  })
  .superRefine((data, ctx) => {
    if (data.followUpDate === null) return;
    try {
      toDbDate(data.followUpDate);
    } catch {
      ctx.addIssue({
        code: 'custom',
        path: ['followUpDate'],
        message: 'Ngày tái khám không hợp lệ (cần dạng YYYY-MM-DD).',
      });
    }
  });

export type AppointmentIdParams = z.infer<typeof appointmentIdParamsSchema>;
export type ImageIdParams = z.infer<typeof imageIdParamsSchema>;
export type PrescriptionItemInput = z.infer<typeof prescriptionItemInputSchema>;
export type SaveExamResultBody = z.infer<typeof saveExamResultBodySchema>;
