export interface AdminStatusChipProps {
  /**
   * success: Hoạt động; danger: Đã khóa; neutral: Chờ khám; progress: Đã đến, Đang khám;
   * completed: Hoàn tất; cancelled: Đã hủy, Vắng.
   */
  tone: 'success' | 'danger' | 'neutral' | 'progress' | 'completed' | 'cancelled';
  children: string;
}

const TONE_CLASSES = {
  success: 'border-success-text bg-success-bg text-success-text',
  danger: 'border-danger-text bg-danger-bg text-danger-text',
  neutral: 'border-admin-border-strong bg-admin-accent-soft text-admin-accent',
  progress: 'border-admin-slate-light bg-admin-slate-track text-admin-accent',
  completed: 'border-admin-trend-up-border bg-admin-trend-up-bg text-admin-trend-up-text',
  cancelled: 'border-admin-trend-down-border bg-admin-trend-down-bg text-admin-trend-down-text',
};

export function AdminStatusChip({ tone, children }: AdminStatusChipProps) {
  return (
    <span
      className={`inline-flex h-6 items-center rounded-sm border px-2.5 text-admin-table-medium whitespace-nowrap ${TONE_CLASSES[tone]}`}
    >
      {children}
    </span>
  );
}
