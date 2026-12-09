import { z } from 'zod';

const emailSchema = z
  .string('Vui lòng nhập email.')
  .trim()
  .toLowerCase()
  .email('Email không đúng định dạng.');

const passwordSchema = z
  .string('Vui lòng nhập mật khẩu.')
  .min(6, 'Mật khẩu phải có ít nhất 6 ký tự.');

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string('Vui lòng nhập mật khẩu.').min(1, 'Vui lòng nhập mật khẩu.'),
});

export const resetPasswordSchema = z.object({
  resetToken: z.string().regex(/^[a-f0-9]{64}$/, 'Phiên đặt lại mật khẩu không hợp lệ.'),
  newPassword: z
    .string('Vui lòng nhập mật khẩu mới.')
    .min(6, 'Mật khẩu mới phải có ít nhất 6 ký tự.'),
});

export const requestResetSchema = z.object({ email: emailSchema });
export const verifyResetSchema = z.object({
  challengeId: z.string().uuid(),
  otp: z.string().regex(/^\d{6}$/, 'Vui lòng nhập đủ 6 chữ số.'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
