import type { ZodError } from 'zod';

export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'DATE_NOT_ALLOWED'
  | 'SLOT_PASSED'
  | 'FILE_INVALID'
  | 'UNAUTHENTICATED'
  | 'INVALID_CREDENTIALS'
  | 'FORBIDDEN'
  | 'PROFILE_REQUIRED'
  | 'NOT_FOUND'
  | 'EMAIL_TAKEN'
  | 'SLOT_FULL'
  | 'DUPLICATE_BOOKING'
  | 'HOLD_EXPIRED'
  | 'NOT_PENDING_PAYMENT'
  | 'TOO_MANY_PENDING'
  | 'NOT_CANCELLABLE'
  | 'ACCOUNT_LOCKED'
  | 'NOT_ACCEPTING'
  | 'INTERNAL_ERROR';

export const ERROR_HTTP_STATUS: Record<ErrorCode, number> = {
  VALIDATION_ERROR: 400,
  DATE_NOT_ALLOWED: 400,
  SLOT_PASSED: 400,
  FILE_INVALID: 400,
  UNAUTHENTICATED: 401,
  INVALID_CREDENTIALS: 401,
  FORBIDDEN: 403,
  PROFILE_REQUIRED: 403,
  NOT_FOUND: 404,
  EMAIL_TAKEN: 409,
  SLOT_FULL: 409,
  DUPLICATE_BOOKING: 409,
  HOLD_EXPIRED: 409,
  NOT_PENDING_PAYMENT: 409,
  TOO_MANY_PENDING: 409,
  NOT_CANCELLABLE: 409,
  ACCOUNT_LOCKED: 403,
  NOT_ACCEPTING: 409,
  INTERNAL_ERROR: 500,
};

export const DEFAULT_ERROR_MESSAGES: Record<ErrorCode, string> = {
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
  HOLD_EXPIRED: 'Phiếu đã hết thời gian giữ chỗ. Vui lòng đặt lịch lại.',
  NOT_PENDING_PAYMENT: 'Phiếu khám không còn ở trạng thái chờ thanh toán.',
  TOO_MANY_PENDING: 'Bạn còn một phiếu chờ thanh toán. Hãy thanh toán hoặc hủy phiếu đó trước.',
  NOT_CANCELLABLE: 'Phiếu khám không thuộc trường hợp được hủy.',
  ACCOUNT_LOCKED: 'Tài khoản đã bị khóa. Liên hệ phòng khám để được hỗ trợ.',
  NOT_ACCEPTING: 'Bác sĩ hoặc chuyên khoa này đang tạm ngưng nhận khám.',
  INTERNAL_ERROR: 'Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.',
};

export interface ErrorResponseBody {
  error: {
    code: ErrorCode;
    message: string;
    fields?: Record<string, string>;
  };
}

export class AppError extends Error {
  public readonly status: number;
  public readonly code: ErrorCode;
  public readonly fields?: Record<string, string>;

  constructor(code: ErrorCode, message?: string, fields?: Record<string, string>) {
    super(message ?? DEFAULT_ERROR_MESSAGES[code]);
    this.name = 'AppError';
    this.code = code;
    this.status = ERROR_HTTP_STATUS[code];
    this.fields = fields;
  }
}

export function formatZodFields(error: ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join('.') : '_root';
    if (!fields[key]) {
      fields[key] = issue.message;
    }
  }
  return fields;
}
