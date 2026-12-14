import { z } from 'zod';
import { PASSWORD_MIN_LENGTH } from '../../config/rules.js';

const emailSchema = z
  .string('Vui lòng nhập email.')
  .trim()
  .toLowerCase()
  .email('Email không đúng định dạng.');

const passwordSchema = z
  .string('Vui lòng nhập mật khẩu.')
  .min(PASSWORD_MIN_LENGTH, `Mật khẩu phải có ít nhất ${PASSWORD_MIN_LENGTH} ký tự.`);

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string('Vui lòng nhập mật khẩu.').min(1, 'Vui lòng nhập mật khẩu.'),
});

export const resetPasswordSchema = z.object({
  email: emailSchema,
  newPassword: z
    .string('Vui lòng nhập mật khẩu mới.')
    .min(PASSWORD_MIN_LENGTH, `Mật khẩu mới phải có ít nhất ${PASSWORD_MIN_LENGTH} ký tự.`),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
