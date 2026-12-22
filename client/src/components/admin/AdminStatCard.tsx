import { type ReactNode, useId } from 'react';

export interface AdminStatCardProps {
  label: string;
  value: ReactNode;
  /** Thường là AdminChangeChip đặt cạnh số. */
  chip?: ReactNode;
  icon: ReactNode;
  /** Màu nền và màu icon ở góc phải. */
  tone?: 'neutral' | 'up' | 'down';
  /** Đặt chip dưới số, cho giá trị dài. */
  chipBelow?: boolean;
}

const ICON_CLASSES = {
  neutral: 'bg-admin-accent-soft text-admin-accent',
  up: 'bg-admin-trend-up-bg text-admin-trend-up-text',
  down: 'bg-admin-trend-down-bg text-admin-trend-down-text',
};

export function AdminStatCard({
  label,
  value,
  chip,
  icon,
  tone = 'neutral',
  chipBelow = false,
}: AdminStatCardProps) {
  const labelId = useId();

  return (
    <div
      role="group"
      aria-labelledby={labelId}
      className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-lg border border-admin-border bg-admin-surface px-4 py-3.5"
    >
      <div className="flex min-w-0 flex-col gap-1">
        <p id={labelId} className="truncate text-admin-table text-admin-text-secondary">
          {label}
        </p>
        <div className={chipBelow ? 'flex flex-col items-start gap-1' : 'flex items-center gap-2'}>
          <p className="text-admin-metric whitespace-nowrap">{value}</p>
          {chip}
        </div>
      </div>
      <span
        aria-hidden="true"
        className={`flex size-9 shrink-0 items-center justify-center rounded-pill ${ICON_CLASSES[tone]}`}
      >
        {icon}
      </span>
    </div>
  );
}
