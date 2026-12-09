import type { ErrorCode } from '../api/types';

// Đủ 16 mã lỗi theo bảng Mã lỗi trong Danh sách API (mục 2).
export const ERROR_MESSAGES: Record<ErrorCode, string> = {
  VALIDATION_ERROR: 'Dữ liệu gửi lên không hợp lệ.',
  DATE_NOT_ALLOWED: 'Ngày khám không hợp lệ.',
  SLOT_PASSED: 'Khung giờ hôm nay đã kết thúc.',
  FILE_INVALID: 'Ảnh không đúng định dạng JPG hoặc vượt quá dung lượng cho phép.',
  UNAUTHENTICATED: 'Bạn cần đăng nhập để tiếp tục.',
  INVALID_CREDENTIALS: 'Email hoặc mật khẩu không đúng.',
  FORBIDDEN: 'Bạn không có quyền thực hiện thao tác này.',
  PROFILE_REQUIRED: 'Vui lòng hoàn thành hồ sơ bệnh nhân trước khi đặt khám.',
  NOT_FOUND: 'Không tìm thấy dữ liệu yêu cầu.',
  EMAIL_TAKEN: 'Email này đã được đăng ký.',
  SLOT_FULL: 'Khung giờ đã đủ 15 người.',
  DUPLICATE_BOOKING: 'Bạn đã có phiếu còn hiệu lực trùng ngày và khung giờ này.',
  NOT_PENDING_PAYMENT: 'Phiếu khám không còn ở trạng thái chờ thanh toán.',
  TOO_MANY_PENDING: 'Bạn còn một phiếu chờ thanh toán. Hãy thanh toán hoặc hủy phiếu đó trước.',
  NOT_CANCELLABLE: 'Phiếu khám không thuộc trường hợp được hủy.',
  INTERNAL_ERROR: 'Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.',
  RESET_INVALID: 'Phiên đặt lại mật khẩu đã hết hạn. Vui lòng yêu cầu mã mới.',
  RESET_RATE_LIMITED: 'Vui lòng chờ trước khi yêu cầu mã mới.',
  MAIL_UNAVAILABLE: 'Chưa gửi được email. Vui lòng thử lại sau.',
};

export function getErrorMessage(code: ErrorCode, serverMessage?: string | null): string {
  const trimmed = serverMessage?.trim();
  if (trimmed) return trimmed;
  return ERROR_MESSAGES[code] ?? ERROR_MESSAGES.INTERNAL_ERROR;
}
