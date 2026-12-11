import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRightLeft,
  CalendarDays,
  Check,
  Copy,
  CreditCard,
  FileText,
  MapPin,
  Stethoscope,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { USE_MOCKS } from '../api/mocks';
import type {
  Appointment,
  CancelAppointmentResponse,
  Invoice,
  PaymentInfo,
  PaymentMethod,
} from '../api/types';
import { AllergyAlert, BookingSummary, Modal } from '../components';
import { supportEmail } from '../lib/homeContact';
import { endpoint, paymentPath, statusLabels, ticketPath } from '../lib/bookingJourney';
import { formatDateVN, formatTimeSlot, formatVND } from '../lib/time';
import { BookingBack, BookingFrame, BookingMessage } from './BookingFrame';

const paymentLabels: Record<PaymentMethod, string> = {
  QR: 'Chuyển khoản QR',
  EWALLET: 'Ví điện tử',
};
function useAppointment() {
  const id = Number(useParams().id);
  return useQuery({
    queryKey: ['appointments', id],
    queryFn: () => api.get<Appointment>(endpoint(id)),
    enabled: Number.isSafeInteger(id) && id > 0,
    retry: false,
  });
}

function refreshAppointment(client: ReturnType<typeof useQueryClient>, item: Appointment) {
  client.setQueryData(['appointments', item.id], item);
  void client.invalidateQueries({ queryKey: ['appointments', 'list'] });
  void client.invalidateQueries({ queryKey: ['doctors', item.doctor.id] });
}

export function CancelBooking({
  appointment,
  onClose,
  onSuccess,
}: {
  appointment: Appointment;
  onClose: () => void;
  onSuccess?: () => void;
}) {
  const client = useQueryClient();
  const mutation = useMutation({
    mutationFn: () => api.post<CancelAppointmentResponse>(endpoint(appointment.id) + '/cancel'),
    onSuccess: ({ appointment: updated }) => {
      refreshAppointment(client, updated);
      onClose();
      onSuccess?.();
    },
  });
  const paid = appointment.status === 'PAID';
  return (
    <Modal
      open
      title="Hủy phiếu khám"
      onClose={() => {
        if (!mutation.isPending) onClose();
      }}
      actions={
        <>
          <button
            type="button"
            className="booking-button booking-button--secondary"
            onClick={onClose}
            disabled={mutation.isPending}
          >
            Giữ lịch
          </button>
          <button
            type="button"
            className="booking-button"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? 'Đang xử lý…' : paid ? 'Hủy và hoàn tiền' : 'Hủy phiếu'}
          </button>
        </>
      }
    >
      <p>
        {paid
          ? `Số tiền được hoàn mô phỏng là ${formatVND(appointment.price)}.`
          : 'Phiếu đang chờ thanh toán. Bạn không mất phí khi hủy.'}
      </p>
      {mutation.isError && <BookingMessage error={mutation.error} />}
    </Modal>
  );
}

function CopyField({ label, value }: { label: string; value: string }) {
  const [message, setMessage] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setMessage('Đã sao chép');
    } catch {
      setMessage('Không sao chép được. Hãy chọn và sao chép nội dung.');
    }
  }
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        {value}{' '}
        <button
          type="button"
          className="booking-copy"
          aria-label={`Sao chép ${label}`}
          onClick={() => void copy()}
        >
          <Copy size={13} className="inline" aria-hidden="true" />
        </button>
      </dd>
      <span className="booking-muted" role="status">
        {message}
      </span>
    </div>
  );
}

export function BookingPaymentPage() {
  const appointment = useAppointment();
  const item = appointment.data;
  const [method, setMethod] = useState<PaymentMethod>('QR');
  const [cancel, setCancel] = useState(false);
  const client = useQueryClient();
  const navigate = useNavigate();
  const payment = useQuery({
    queryKey: ['appointments', item?.id, 'payment-info'],
    queryFn: () => api.get<PaymentInfo>(endpoint(item!.id) + '/payment-info'),
    enabled: item?.status === 'PENDING_PAYMENT',
    retry: false,
  });
  const pay = useMutation({
    mutationFn: () => api.post<Appointment>(endpoint(item!.id) + '/pay', { method }),
    onSuccess: (updated) => {
      refreshAppointment(client, updated);
      navigate(ticketPath(updated.id), { replace: true });
    },
  });
  return (
    <BookingFrame
      title="Thanh toán tiền khám"
      subtitle="Thanh toán mô phỏng. Vui lòng không chuyển tiền thật."
      step={4}
    >
      {!item ? (
        <BookingMessage
          error={appointment.error}
          loading={appointment.fetchStatus === 'fetching'}
        />
      ) : item.status !== 'PENDING_PAYMENT' ? (
        <div className="booking-panel">
          <p>{statusLabels[item.status]}</p>
          <div className="booking-actions">
            <BookingBack to={ticketPath(item.id)}>Xem phiếu khám</BookingBack>
          </div>
        </div>
      ) : (
        <div className="booking-columns">
          <div className="booking-stack">
            <div className="booking-panel booking-stack">
              <h2>Phương thức thanh toán</h2>
              <div className="grid gap-2 sm:grid-cols-2">
                {(['QR', 'EWALLET'] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={method === value}
                    className="booking-choice"
                    onClick={() => setMethod(value)}
                  >
                    {paymentLabels[value]}
                  </button>
                ))}
              </div>
            </div>
            <div className="booking-panel booking-stack">
              {payment.isPending || payment.isError ? (
                <BookingMessage
                  loading={payment.isPending}
                  error={payment.error}
                  onRetry={() => void payment.refetch()}
                />
              ) : (
                payment.data && (
                  <>
                    <div className="booking-payment-info">
                      <img
                        className="booking-qr"
                        width="150"
                        height="150"
                        src={
                          method === 'QR'
                            ? '/images/booking-demo-qr.png'
                            : '/images/booking-demo-wallet.png'
                        }
                        alt={`Mã QR minh họa cho ${paymentLabels[method]}`}
                      />
                      <dl className="booking-details">
                        <div>
                          <dt>Ngân hàng</dt>
                          <dd>{payment.data.bankName}</dd>
                        </div>
                        <CopyField label="Số tài khoản" value={payment.data.accountNumber} />
                        <div>
                          <dt>Chủ tài khoản</dt>
                          <dd>{payment.data.accountName}</dd>
                        </div>
                        <CopyField label="Số tiền" value={formatVND(payment.data.amount)} />
                        <CopyField
                          label="Nội dung chuyển khoản"
                          value={payment.data.transferContent}
                        />
                      </dl>
                    </div>
                    {method === 'EWALLET' && (
                      <p className="booking-muted">
                        Dùng mã minh họa để xem cách thanh toán qua ví điện tử.
                      </p>
                    )}
                  </>
                )
              )}
              {pay.isError && <BookingMessage error={pay.error} />}
              <div className="booking-actions">
                <button
                  type="button"
                  className="booking-button booking-button--secondary"
                  disabled={pay.isPending}
                  onClick={() => setCancel(true)}
                >
                  Hủy phiếu
                </button>
                <BookingBack to="/lich-hen">Thanh toán sau</BookingBack>
                <button
                  type="button"
                  className="booking-button"
                  onClick={() => pay.mutate()}
                  disabled={!payment.data || pay.isPending}
                >
                  {pay.isPending ? 'Đang xử lý…' : 'Tôi đã thanh toán'}
                </button>
              </div>
            </div>
          </div>
          <BookingSummary
            specialtyName={item.specialty.name}
            doctorName={`${item.doctor.title} ${item.doctor.fullName}`}
            dateLabel={formatDateVN(item.date)}
            timeSlotLabel={formatTimeSlot(item.timeSlot)}
            hideRoom
            hasInsurance={item.hasInsurance}
            price={item.price}
            statusLabel={statusLabels[item.status]}
          />
          {cancel && (
            <CancelBooking
              appointment={item}
              onClose={() => setCancel(false)}
              onSuccess={() => navigate('/lich-hen')}
            />
          )}
        </div>
      )}
    </BookingFrame>
  );
}

export function BookingInvoice({ id, onClose }: { id: number; onClose: () => void }) {
  const invoice = useQuery({
    queryKey: ['appointments', id, 'invoice'],
    queryFn: () => api.get<Invoice>(endpoint(id) + '/invoice'),
    retry: false,
  });
  const item = invoice.data;
  return (
    <Modal
      open
      title="Hóa đơn khám bệnh"
      onClose={onClose}
      actions={
        <>
          <button
            type="button"
            className="booking-button booking-button--secondary"
            onClick={onClose}
          >
            Đóng
          </button>
          {item &&
            (USE_MOCKS ? (
              <button type="button" className="booking-button" onClick={() => window.print()}>
                In / lưu PDF
              </button>
            ) : (
              <a className="booking-button" href={endpoint(id) + '/invoice.pdf'} download>
                Tải PDF
              </a>
            ))}
        </>
      }
    >
      {item ? (
        <div className="booking-stack booking-invoice">
          <p>
            <strong>{item.invoiceNumber}</strong> · {formatDateVN(item.issuedDate)}
          </p>
          <dl className="booking-details">
            <div>
              <dt>Đơn vị</dt>
              <dd>{item.seller.name}</dd>
              <dd>{item.seller.address}</dd>
            </div>
            <div>
              <dt>Người bệnh</dt>
              <dd>
                {item.buyer.fullName} · {item.buyer.patientCode}
              </dd>
            </div>
          </dl>
          <p>Phương thức: {paymentLabels[item.paymentMethod]}</p>
          {item.items.map(({ description, amount }, index) => (
            <div className="flex justify-between gap-3" key={index}>
              <span>{description}</span>
              <span>{formatVND(amount)}</span>
            </div>
          ))}
          <p className="border-t border-line pt-2 font-semibold">
            Tổng cộng {formatVND(item.total)}
          </p>
        </div>
      ) : (
        <BookingMessage loading={invoice.isPending} error={invoice.error} />
      )}
    </Modal>
  );
}

function TicketRow({ Icon, children }: { Icon: LucideIcon; children: ReactNode }) {
  return (
    <div className="booking-ticket-row">
      <span className="booking-ticket-icon" aria-hidden="true">
        <Icon size={21} strokeWidth={1.75} />
      </span>
      <dl>{children}</dl>
    </div>
  );
}

export function BookingTicketPage() {
  const ticket = useAppointment();
  const item = ticket.data;
  const [invoice, setInvoice] = useState(false);
  const location =
    item &&
    [
      [item.doctor.room, item.doctor.floor].filter(Boolean).join(' · ') || 'Quầy tiếp nhận',
      item.clinic.address,
    ]
      .filter(Boolean)
      .join(', ');
  return (
    <BookingFrame
      title="Phiếu khám điện tử"
      bookingRecord
      demoPlacement="footer"
      subtitle={item?.status === 'PAID' ? 'Lịch khám của bạn đã được xác nhận.' : undefined}
    >
      {!item ? (
        <BookingMessage error={ticket.error} loading={ticket.fetchStatus === 'fetching'} />
      ) : (
        <div className="booking-ticket">
          <div className="booking-ticket-grid">
            <section
              className="booking-panel booking-ticket-main"
              aria-labelledby="ticket-detail-title"
            >
              <div className="booking-ticket-heading">
                <h2 id="ticket-detail-title">Khám {item.specialty.name}</h2>
                <span className="booking-pill" data-state={item.status}>
                  {item.status === 'PAID' && <Check aria-hidden="true" size={16} />}
                  {statusLabels[item.status]}
                </span>
              </div>
              <div className="booking-ticket-rows">
                <TicketRow Icon={UserRound}>
                  <div>
                    <dt>Người bệnh</dt>
                    <dd>{item.patient.fullName}</dd>
                  </div>
                  <div>
                    <dt>Mã người bệnh</dt>
                    <dd>{item.patient.patientCode}</dd>
                  </div>
                </TicketRow>
                <TicketRow Icon={Stethoscope}>
                  <div>
                    <dt>Bác sĩ</dt>
                    <dd>
                      {item.doctor.title} {item.doctor.fullName}
                    </dd>
                  </div>
                </TicketRow>
                <TicketRow Icon={CalendarDays}>
                  <div>
                    <dt>Ngày và giờ khám</dt>
                    <dd>
                      {formatDateVN(item.date)} · {formatTimeSlot(item.timeSlot)}
                    </dd>
                  </div>
                </TicketRow>
                <TicketRow Icon={MapPin}>
                  <div>
                    <dt>Địa điểm</dt>
                    <dd>{location}</dd>
                  </div>
                </TicketRow>
              </div>
              {item.patient.allergyStatus === 'HAS' && (
                <AllergyAlert status="HAS" note={item.patient.allergyNote} />
              )}
            </section>
            <aside
              className="booking-panel booking-ticket-summary"
              aria-label="Số thứ tự và thanh toán"
            >
              <dl className="booking-ticket-queue">
                <dt>Số thứ tự</dt>
                <dd className="booking-ticket-number">
                  {item.ticketNumber == null ? '—' : String(item.ticketNumber).padStart(2, '0')}
                </dd>
              </dl>
              <div className="booking-ticket-rows">
                <TicketRow Icon={FileText}>
                  <div>
                    <dt>Mã phiếu</dt>
                    <dd>#{item.id}</dd>
                  </div>
                </TicketRow>
                <TicketRow Icon={CreditCard}>
                  <div>
                    <dt>Thanh toán</dt>
                    <dd>{formatVND(item.price)}</dd>
                  </div>
                </TicketRow>
                <TicketRow Icon={ArrowRightLeft}>
                  <div>
                    <dt>{item.payment?.status === 'PAID' ? 'Phương thức' : 'Trạng thái'}</dt>
                    <dd>
                      {item.payment?.status === 'REFUNDED'
                        ? 'Đã hoàn tiền'
                        : item.payment
                          ? paymentLabels[item.payment.method]
                          : statusLabels[item.status]}
                    </dd>
                  </div>
                </TicketRow>
              </div>
            </aside>
          </div>
          {item.status === 'PAID' && (
            <section
              className="booking-panel booking-ticket-guide"
              aria-labelledby="ticket-guide-title"
            >
              <h2 id="ticket-guide-title">Khi đến khám</h2>
              <ul>
                <li>
                  <Check size={16} aria-hidden="true" />
                  Đến trước giờ hẹn 15 phút và xuất trình phiếu khám tại quầy tiếp nhận.
                </li>
                <li>
                  <Check size={16} aria-hidden="true" />
                  Mang giấy tờ tùy thân{item.hasInsurance ? ' và thẻ BHYT hoặc ứng dụng VssID' : ''}
                  .
                </li>
                <li>
                  <Check size={16} aria-hidden="true" />
                  Mang theo hồ sơ, đơn thuốc và kết quả khám liên quan nếu có.
                </li>
              </ul>
            </section>
          )}
          <div className="booking-ticket-actions">
            <Link className="booking-button" to="/lich-hen">
              Lịch hẹn của tôi
            </Link>
            {item.status === 'PENDING_PAYMENT' && (
              <Link className="booking-button booking-button--secondary" to={paymentPath(item.id)}>
                Thanh toán ngay
              </Link>
            )}
            {item.status === 'PAID' && item.invoiceNumber && (
              <button
                type="button"
                className="booking-button booking-button--secondary"
                onClick={() => setInvoice(true)}
              >
                Xem hóa đơn
              </button>
            )}
            <a className="booking-ticket-support" href={`mailto:${supportEmail}`}>
              Liên hệ hỗ trợ
            </a>
          </div>
          {invoice && <BookingInvoice id={item.id} onClose={() => setInvoice(false)} />}
        </div>
      )}
    </BookingFrame>
  );
}
