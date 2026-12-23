import type { AuditAction } from '../../api/types';

type ChipTone = 'danger' | 'success' | 'neutral' | 'accent';

const TONE_CLASSES: Record<ChipTone, string> = {
  danger: 'border-danger-text bg-danger-bg text-danger-text',
  success: 'border-success-text bg-success-bg text-success-text',
  neutral: 'border-admin-border bg-admin-bg text-admin-text',
  accent: 'border-admin-accent bg-admin-accent-soft text-admin-accent',
};

/** Chữ và màu chip của từng hành động theo Figma A7. */
const ACTIONS: Record<AuditAction, { label: string; tone: ChipTone }> = {
  LOGIN: { label: 'Đăng nhập', tone: 'neutral' },
  LOCK_ACCOUNT: { label: 'Khóa tài khoản', tone: 'danger' },
  UNLOCK_ACCOUNT: { label: 'Mở khóa tài khoản', tone: 'success' },
  CREATE_DOCTOR: { label: 'Tạo tài khoản bác sĩ', tone: 'accent' },
  UPDATE_CATALOG: { label: 'Sửa danh mục', tone: 'accent' },
  CREATE_RECORD: { label: 'Tạo hồ sơ khám', tone: 'accent' },
  UPDATE_RECORD: { label: 'Sửa hồ sơ', tone: 'neutral' },
  COMPLETE_RECORD: { label: 'Hoàn tất hồ sơ', tone: 'success' },
  OPEN_PATIENT_RECORD: { label: 'Mở hồ sơ bệnh nhân', tone: 'neutral' },
};

export function AuditActionChip({ action }: { action: AuditAction }) {
  const { label, tone } = ACTIONS[action];
  return (
    <span
      className={`inline-flex h-6 items-center rounded-sm border px-2.5 text-admin-label whitespace-nowrap ${TONE_CLASSES[tone]}`}
    >
      {label}
    </span>
  );
}
