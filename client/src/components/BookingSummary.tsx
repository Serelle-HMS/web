import type { ReactNode } from 'react';
import { formatVND } from '../lib/time';

export interface BookingSummaryProps {
  title?: string;
  compact?: boolean;
  ticketCode?: string | null;
  specialtyName?: string | null;
  doctorName?: string | null;
  dateLabel?: string | null;
  timeSlotLabel?: string | null;
  room?: string | null;
  hideRoom?: boolean;
  hasInsurance?: boolean | null;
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
  ticketCode,
  specialtyName,
  doctorName,
  dateLabel,
  timeSlotLabel,
  room,
  hideRoom = false,
  hasInsurance,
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
        : hasInsurance === null
          ? 'Chưa chọn'
          : 'Chọn ở bước 3';

  return (
    <aside
      className={[
        'flex w-full max-w-[360px] flex-col gap-4 rounded-2xl border border-[#e4e7ec] bg-surface p-6 shadow-[0_4px_20px_rgba(15,23,42,0.04)]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="whitespace-nowrap text-[17px] font-semibold text-brand-ink">{title}</h2>
        {statusLabel && (
          <span className="inline-flex shrink-0 whitespace-nowrap items-center rounded-full bg-warning-bg px-2.5 py-0.5 text-[12px] font-semibold text-warning-text">
            {statusLabel}
          </span>
        )}
      </div>
      <div className="h-px w-full bg-[#eef0f2]" />

      <div className="flex flex-col gap-3">
        {ticketCode && (
          <SummaryRow
            label="Mã phiếu khám"
            value={ticketCode}
            valueClassName="text-body-14-semibold text-brand-ink tabular-nums"
          />
        )}
        <SummaryRow label="Chuyên khoa" value={specialtyName} />
        {!compact && (
          <>
            <SummaryRow label="Bác sĩ" value={doctorName} />
            <SummaryRow label="Ngày khám" value={dateLabel} />
            <SummaryRow label="Khung giờ" value={timeSlotLabel} />
            {!hideRoom && <SummaryRow label="Phòng khám" value={room} />}
            <SummaryRow label="Bảo hiểm y tế" value={insuranceLabel} />
          </>
        )}
      </div>

      <div className="h-px w-full bg-[#eef0f2]" />

      <div className="flex items-baseline justify-between gap-4">
        <span className="text-body-14-medium text-ink">{priceLabel}</span>
        <span className="text-[19px] font-semibold text-brand-ink tabular-nums">
          {typeof price === 'number' ? formatVND(price) : '—'}
        </span>
      </div>

      {footer}
    </aside>
  );
}
