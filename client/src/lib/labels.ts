import type {
  AdminAuditAction,
  AllergyStatus,
  AppointmentStatus,
  ArticlePublishStatus,
  Gender,
  NotificationType,
  PaymentMethod,
  PaymentStatus,
  Role,
  SlotState,
  VisitStatus,
} from '../api/types';

export const ROLE_LABELS: Record<Role, string> = {
  PATIENT: 'Bệnh nhân',
  DOCTOR: 'Bác sĩ',
  ADMIN: 'Quản trị viên',
};

export const AUDIT_ACTION_LABELS: Record<AdminAuditAction, string> = {
  LOGIN: 'Đăng nhập',
  LOCK_ACCOUNT: 'Khóa tài khoản',
  UNLOCK_ACCOUNT: 'Mở khóa tài khoản',
  CREATE_DOCTOR: 'Tạo tài khoản bác sĩ',
  UPDATE_CATALOG: 'Sửa danh mục',
  CREATE_RECORD: 'Tạo hồ sơ khám',
  UPDATE_RECORD: 'Sửa hồ sơ',
  COMPLETE_RECORD: 'Hoàn tất hồ sơ',
  OPEN_PATIENT_RECORD: 'Mở hồ sơ bệnh nhân',
  PUBLISH_VERSION: 'Công bố phiên bản',
  CREATE_AMENDMENT: 'Gửi yêu cầu hiệu chỉnh',
  APPROVE_AMENDMENT: 'Chấp nhận hiệu chỉnh',
  REJECT_AMENDMENT: 'Từ chối hiệu chỉnh',
  UPDATE_ARTICLE: 'Cập nhật bài viết',
};

export const ARTICLE_STATUS_LABELS: Record<ArticlePublishStatus, string> = {
  PUBLISHED: 'Đã xuất bản',
  DRAFT: 'Bản nháp',
  HIDDEN: 'Đang ẩn',
};

export const GENDER_LABELS: Record<Gender, string> = {
  MALE: 'Nam',
  FEMALE: 'Nữ',
};

export const ALLERGY_STATUS_LABELS: Record<AllergyStatus, string> = {
  NONE: 'Không dị ứng',
  HAS: 'Dị ứng',
  UNDECLARED: 'Chưa khai',
};

export const APPOINTMENT_STATUS_LABELS: Record<AppointmentStatus, string> = {
  PENDING_PAYMENT: 'Chờ thanh toán',
  PAID: 'Đã thanh toán',
  CANCELLED: 'Đã hủy',
  EXPIRED: 'Hết hạn giữ chỗ',
};

export const VISIT_STATUS_LABELS: Record<VisitStatus, string> = {
  WAITING: 'Chờ khám',
  ARRIVED: 'Đã đến',
  IN_PROGRESS: 'Đang khám',
  COMPLETED: 'Hoàn tất',
  NO_SHOW: 'Vắng mặt',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  QR: 'Chuyển khoản QR',
  EWALLET: 'Ví điện tử',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PAID: 'Đã thanh toán',
  REFUNDED: 'Đã hoàn tiền',
};

export const SLOT_STATE_LABELS: Record<SlotState, string> = {
  AVAILABLE: 'Còn chỗ',
  ALMOST_FULL: 'Sắp đầy',
  FULL: 'Hết chỗ',
  PASSED: 'Đã qua',
};

export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  MEDICATION_REMINDER: 'Nhắc uống thuốc',
  PAYMENT_SUCCESS: 'Thanh toán thành công',
  FOLLOW_UP: 'Lịch tái khám',
  RESULT_READY: 'Đã có kết quả khám',
};

export function formatAllergyLabel(status: AllergyStatus, allergyNote?: string | null): string {
  if (status === 'HAS') {
    const trimmed = allergyNote?.trim();
    return trimmed ? trimmed : ALLERGY_STATUS_LABELS.HAS;
  }
  return ALLERGY_STATUS_LABELS[status];
}

export type StatusChipCode =
  VisitStatus | AppointmentStatus | PaymentStatus | SlotState | AllergyStatus;

export type StatusChipTone =
  'neutral' | 'outline' | 'progress' | 'success' | 'warning' | 'danger' | 'muted';

// Theo Figma Status chip (280:66) và quyết định Q5 (Hết chỗ / Đã qua: nền surface, viền line, chữ muted)
export const STATUS_CHIP_TONE_CLASSES: Record<StatusChipTone, string> = {
  neutral: 'bg-mist text-ink-secondary',
  outline: 'bg-transparent border border-forest text-forest',
  progress: 'bg-progress-bg text-progress-text',
  success: 'bg-success-bg text-success-text',
  warning: 'bg-warning-bg text-warning-text',
  danger: 'bg-danger-bg text-danger-text',
  muted: 'bg-surface border border-line text-ink-muted',
};

export const STATUS_CHIP_DOT_CLASSES: Record<StatusChipTone, string> = {
  neutral: 'bg-ink-secondary',
  outline: 'bg-forest',
  progress: 'bg-progress-text',
  success: 'bg-success-text',
  warning: 'bg-warning-text',
  danger: 'bg-danger-text',
  muted: 'bg-ink-muted',
};

export function statusChipTone(code: StatusChipCode): StatusChipTone {
  switch (code) {
    case 'WAITING':
    case 'REFUNDED':
      return 'neutral';
    case 'ARRIVED':
      return 'outline';
    case 'IN_PROGRESS':
      return 'progress';
    case 'COMPLETED':
    case 'PAID':
    case 'AVAILABLE':
    case 'NONE':
      return 'success';
    case 'PENDING_PAYMENT':
    case 'ALMOST_FULL':
    case 'UNDECLARED':
      return 'warning';
    case 'NO_SHOW':
    case 'CANCELLED':
    case 'HAS':
      return 'danger';
    case 'FULL':
    case 'PASSED':
    case 'EXPIRED':
      return 'muted';
  }
}

const STATUS_CHIP_LABELS: Record<StatusChipCode, string> = {
  ...VISIT_STATUS_LABELS,
  ...APPOINTMENT_STATUS_LABELS,
  ...PAYMENT_STATUS_LABELS,
  ...SLOT_STATE_LABELS,
  ...ALLERGY_STATUS_LABELS,
};

export function statusChipLabel(code: StatusChipCode): string {
  return STATUS_CHIP_LABELS[code];
}
