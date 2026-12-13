import { AllergyAlert, type AllergyStatus } from './AllergyAlert';
import { StatusChip, type StatusChipKey } from './StatusChip';

export interface ExamTicketProps {
  /** Số thứ tự hiển thị lớn trên cuống trái, ví dụ "04". */
  queueNumber: string;
  /** Ví dụ "Phòng 101, tầng 1". */
  room: string;
  /** Mã phiếu khám, ví dụ "PK-20261204-004". */
  ticketNumber?: string;
  statusCode?: StatusChipKey;
  specialtyName: string;
  doctorName: string;
  dateLabel: string;
  timeSlotLabel: string;
  hasInsurance: boolean;
  patientName: string;
  priceLabel?: string;
  clinicAddress?: string;
  allergyStatus?: AllergyStatus;
  allergyNote?: string | null;
  className?: string;
}

function TicketField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-caption-12 text-ink-secondary">{label}</span>
      <span className="text-body-14-semibold text-ink">{value}</span>
    </div>
  );
}

/* Cuống trái dùng màu #E6EAFF đặt trực tiếp trong Figma (không có biến), nên giữ nguyên mã màu. */
export function ExamTicket({
  queueNumber,
  room,
  ticketNumber,
  statusCode,
  specialtyName,
  doctorName,
  dateLabel,
  timeSlotLabel,
  hasInsurance,
  patientName,
  priceLabel,
  clinicAddress = 'Khu phố 34, Phường Linh Xuân, TP. Hồ Chí Minh',
  allergyStatus,
  allergyNote,
  className = '',
}: ExamTicketProps) {
  return (
    <section
      className={[
        'flex flex-col overflow-hidden rounded-lg border border-line bg-surface sm:flex-row',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex shrink-0 flex-col items-center justify-center gap-2 bg-[#e6eaff] px-4 py-7 text-center text-ink sm:w-[184px]">
        <span className="text-body-14-semibold">Số thứ tự</span>
        <span className="text-[96px] leading-[96px] font-medium tracking-[-0.01em] tabular-nums">
          {queueNumber}
        </span>
        <span className="text-body-14-semibold">{room}</span>
      </div>

      <div
        aria-hidden="true"
        className="shrink-0 border-t border-dashed border-line-strong sm:w-0 sm:border-t-0 sm:border-l"
      />

      <div className="flex min-w-0 flex-1 flex-col gap-4 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <h3 className="text-heading-20 text-forest">Phiếu khám điện tử</h3>
            {ticketNumber && (
              <p className="text-caption-12 text-ink-secondary tabular-nums">
                Mã phiếu: {ticketNumber}
              </p>
            )}
          </div>
          {statusCode && <StatusChip status={statusCode} />}
        </div>

        <div className="h-px w-full bg-line" />

        <div className="grid grid-cols-2 gap-x-4 gap-y-3 break-words sm:gap-x-6">
          <TicketField label="Chuyên khoa" value={specialtyName} />
          <TicketField label="Bác sĩ" value={doctorName} />
          <TicketField label="Ngày khám" value={dateLabel} />
          <TicketField label="Khung giờ" value={timeSlotLabel} />
          <TicketField
            label="Bảo hiểm y tế"
            value={hasInsurance ? 'Có thẻ BHYT' : 'Không có thẻ BHYT'}
          />
          <TicketField label="Người khám" value={patientName} />
        </div>

        <div className="h-px w-full bg-line" />

        <div className="flex flex-wrap items-start justify-between gap-4">
          <TicketField label="Địa chỉ phòng khám" value={clinicAddress} />
          {priceLabel && (
            <div className="flex flex-col items-end gap-0.5">
              <span className="text-caption-12 text-ink-secondary">Tiền khám</span>
              <span className="text-title-16 text-forest tabular-nums">{priceLabel}</span>
            </div>
          )}
        </div>

        {allergyStatus && <AllergyAlert status={allergyStatus} note={allergyNote} />}
      </div>
    </section>
  );
}
