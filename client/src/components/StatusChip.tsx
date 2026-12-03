export type StatusChipKey =
  | 'WAITING'
  | 'ARRIVED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'NO_SHOW'
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'CANCELLED'
  | 'REFUNDED'
  | 'AVAILABLE'
  | 'ALMOST_FULL'
  | 'FULL'
  | 'PASSED'
  | 'HAS_ALLERGY'
  | 'NONE_ALLERGY'
  | 'UNDECLARED_ALLERGY';

const STATUS_META: Record<StatusChipKey, { label: string; className: string }> = {
  WAITING: { label: 'Chờ khám', className: 'bg-mist text-ink-secondary' },
  ARRIVED: { label: 'Đã đến', className: 'bg-transparent border border-forest text-forest' },
  IN_PROGRESS: { label: 'Đang khám', className: 'bg-progress-bg text-progress-text' },
  COMPLETED: { label: 'Hoàn tất', className: 'bg-success-bg text-success-text' },
  NO_SHOW: { label: 'Vắng', className: 'bg-danger-bg text-danger-text' },
  PENDING_PAYMENT: { label: 'Chờ thanh toán', className: 'bg-warning-bg text-warning-text' },
  PAID: { label: 'Đã thanh toán', className: 'bg-success-bg text-success-text' },
  CANCELLED: { label: 'Đã hủy', className: 'bg-danger-bg text-danger-text' },
  REFUNDED: { label: 'Đã hoàn tiền', className: 'bg-mist text-ink-secondary' },
  AVAILABLE: { label: 'Còn chỗ', className: 'bg-success-bg text-success-text' },
  ALMOST_FULL: { label: 'Sắp đầy', className: 'bg-warning-bg text-warning-text' },
  FULL: { label: 'Hết chỗ', className: 'bg-mist text-ink-muted' },
  PASSED: { label: 'Đã qua', className: 'bg-mist text-ink-muted' },
  HAS_ALLERGY: { label: 'Dị ứng', className: 'bg-danger-bg text-danger-text' },
  NONE_ALLERGY: { label: 'Không dị ứng', className: 'bg-success-bg text-success-text' },
  UNDECLARED_ALLERGY: { label: 'Chưa khai', className: 'bg-warning-bg text-warning-text' },
};

export interface StatusChipProps {
  status: StatusChipKey;
  label?: string;
  className?: string;
}

export function StatusChip({ status, label, className = '' }: StatusChipProps) {
  const meta = STATUS_META[status];
  return (
    <span
      className={[
        'inline-flex h-6 items-center rounded-full px-2.5 text-[12px] leading-[18px] font-medium whitespace-nowrap',
        meta.className,
        className,
      ].join(' ')}
    >
      {label ?? meta.label}
    </span>
  );
}

export function DemoChip({ className = '' }: { className?: string }) {
  return (
    <span
      className={[
        'inline-flex h-6 items-center rounded-full bg-mist px-2.5 text-[12px] leading-[18px] font-medium text-ink-secondary whitespace-nowrap',
        className,
      ].join(' ')}
    >
      Bản demo
    </span>
  );
}
