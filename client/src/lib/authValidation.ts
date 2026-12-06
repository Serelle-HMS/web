import { PASSWORD_MIN_LENGTH } from './rules';

// Kiểm tra ở giao diện trước khi gọi API. Câu chữ lấy theo thông điệp của server (p1-auth/schema.ts).
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(value: string): string | undefined {
  const email = value.trim();
  if (!email) return 'Vui lòng nhập email.';
  if (!EMAIL_PATTERN.test(email)) return 'Email không đúng định dạng.';
  return undefined;
}

export function validateNewPassword(value: string, label = 'Mật khẩu'): string | undefined {
  if (!value) return `Vui lòng nhập ${label.toLowerCase()}.`;
  if (value.length < PASSWORD_MIN_LENGTH) {
    return `${label} phải có ít nhất ${PASSWORD_MIN_LENGTH} ký tự.`;
  }
  return undefined;
}

export function validateConfirm(password: string, confirm: string): string | undefined {
  if (!confirm) return 'Vui lòng nhập lại mật khẩu.';
  if (confirm !== password) return 'Mật khẩu nhập lại không khớp.';
  return undefined;
}

export const NETWORK_ERROR_MESSAGE = 'Không thể kết nối máy chủ. Vui lòng thử lại.';
