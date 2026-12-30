import type { ErrorCode } from '../api/types';

// Đủ 16 mã lỗi theo bảng Mã lỗi trong Danh sách API (mục 2).
export const ERROR_MESSAGES: Record<ErrorCode, string> = {
  VALIDATION_ERROR: 'Kiểm tra lại các thông tin đã nhập.',
  DATE_NOT_ALLOWED: 'Vui lòng chọn ngày khám khác.',
  SLOT_PASSED: 'Khung giờ này đã qua. Hãy chọn giờ khác.',
  FILE_INVALID: 'Ảnh không đúng định dạng JPG hoặc vượt quá dung lượng cho phép.',
  UNAUTHENTICATED: 'Bạn cần đăng nhập để tiếp tục.',
  INVALID_CREDENTIALS: 'Email hoặc mật khẩu không đúng.',
  FORBIDDEN: 'Bạn không có quyền thực hiện thao tác này.',
  PROFILE_REQUIRED: 'Vui lòng hoàn tất hồ sơ bệnh nhân trước khi đặt lịch.',
  NOT_FOUND: 'Không tìm thấy thông tin này.',
  EMAIL_TAKEN: 'Email này đã được đăng ký.',
  SLOT_FULL: 'Khung giờ này đã hết chỗ. Hãy chọn giờ khác.',
  DUPLICATE_BOOKING: 'Bạn đã có lịch hẹn vào giờ này. Kiểm tra mục Lịch hẹn hoặc chọn giờ khác.',
  HOLD_EXPIRED: 'Phiếu đã hết thời gian giữ chỗ. Vui lòng đặt lịch lại.',
  NOT_PENDING_PAYMENT: 'Phiếu khám không còn ở trạng thái chờ thanh toán.',
  TOO_MANY_PENDING: 'Bạn còn một phiếu chờ thanh toán. Hãy thanh toán hoặc hủy phiếu đó trước.',
  NOT_CANCELLABLE: 'Bạn không thể hủy phiếu khám này.',
  ACCOUNT_LOCKED: 'Tài khoản đã bị khóa. Liên hệ phòng khám để được hỗ trợ.',
  NOT_ACCEPTING: 'Bác sĩ hoặc chuyên khoa này đang tạm ngưng nhận khám.',
  INTERNAL_ERROR: 'Chưa thể hoàn tất yêu cầu. Vui lòng thử lại sau.',
};

export function getErrorMessage(code: ErrorCode, serverMessage?: string | null): string {
  const trimmed = serverMessage?.trim();
  if (
    trimmed &&
    (code === 'INVALID_CREDENTIALS' ||
      code === 'EMAIL_TAKEN' ||
      code === 'ACCOUNT_LOCKED' ||
      code === 'NOT_ACCEPTING' ||
      code === 'VALIDATION_ERROR')
  ) {
    return trimmed;
  }
  return ERROR_MESSAGES[code] ?? ERROR_MESSAGES.INTERNAL_ERROR;
}
