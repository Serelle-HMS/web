import type { ReactNode } from 'react';
import { formatVND } from '../lib/time';

export interface BookingSummaryProps {
  title?: string;
  compact?: boolean;
  specialtyName?: string | null;
  doctorName?: string | null;
  dateLabel?: string | null;
  timeSlotLabel?: string | null;
  room?: string | null;
  hasInsurance?: boolean | null;
  insurancePending?: boolean;
  statusLabel?: string | null;
  price?: number | null;
  priceLabel?: string;
  footer?: ReactNode;
  className?: string;
}

function SummaryRow({
  label,
  value,
  valueClassName = 'text-body-14-medium text-ink',
}: {
  label: string;
  value: string | null | undefined;
  valueClassName?: string;
}) {
  const hasValue = Boolean(value && value.trim());
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="shrink-0 text-body-14 text-ink-secondary">{label}</span>
      <span className={`text-right ${hasValue ? valueClassName : 'text-body-14 text-ink-muted'}`}>
        {hasValue ? value : 'Chưa chọn'}
      </span>
    </div>
  );
}

export function BookingSummary({
  title = 'Lịch khám của bạn',
  compact = false,
  specialtyName,
  doctorName,
  dateLabel,
  timeSlotLabel,
  room,
  hasInsurance,
  insurancePending = false,
  statusLabel,
  price,
  priceLabel = 'Giá khám',
  footer,
  className = '',
}: BookingSummaryProps) {
  const insuranceLabel =
    hasInsurance === true
      ? 'Có thẻ BHYT'
      : hasInsurance === false
        ? 'Không có thẻ BHYT'
        : insurancePending
          ? 'Chọn ở bước 3'
          : null;

  return (
    <aside
      className={[
        'flex w-full max-w-[360px] flex-col gap-4 rounded-lg border border-line bg-surface p-6',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <h3 className="text-heading-20 text-forest">{title}</h3>
      <div className="h-px w-full bg-line" />

      <div className="flex flex-col gap-3">
        <SummaryRow label="Chuyên khoa" value={specialtyName} />
        {!compact && (
          <>
            <SummaryRow label="Bác sĩ" value={doctorName} />
            <SummaryRow label="Ngày khám" value={dateLabel} />
            <SummaryRow label="Khung giờ" value={timeSlotLabel} />
            <SummaryRow label="Phòng khám" value={room} />
            {(hasInsurance !== undefined || insurancePending) && (
              <SummaryRow label="Bảo hiểm y tế" value={insuranceLabel} />
            )}
          </>
        )}
        {statusLabel && (
          <SummaryRow
            label="Trạng thái"
            value={statusLabel}
            valueClassName="text-body-14-semibold text-warning-text"
          />
        )}
      </div>

      <div className="h-px w-full bg-line" />

      <div className="flex items-baseline justify-between gap-4">
        <span className="text-body-14-medium text-ink">{priceLabel}</span>
        <span className="text-title-18 text-forest tabular-nums">
          {typeof price === 'number' ? formatVND(price) : '—'}
        </span>
      </div>

      {footer}
    </aside>
  );
}
