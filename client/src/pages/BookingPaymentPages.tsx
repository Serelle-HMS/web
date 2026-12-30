import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ClipboardList, Copy, FileText, Mail, Printer } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { USE_MOCKS } from '../api/mocks';
import type {
  Appointment,
  CancelAppointmentResponse,
  Invoice,
  PaymentInfo,
  PaymentMethod,
} from '../api/types';
import { BookingSummary, Modal } from '../components';
import { PrintableInvoiceSheet, PrintableTicketSheet } from '../components/ClinicalPrintDocuments';
import { FEATURES } from '../lib/features';
import { PAYMENT_METHOD_LABELS as paymentLabels } from '../lib/labels';
import { canPay, endpoint, paymentPath, statusLabels, ticketPath } from '../lib/bookingJourney';
import { formatDateVN, formatTimeSlot, formatVND } from '../lib/time';
import { useAppointmentReminder } from '../lib/useAppointmentReminder';
import { BookingBack, BookingFrame, BookingMessage } from './BookingFrame';

function useAppointment() {
  const id = Number(useParams().id);
  return useQuery({
    queryKey: ['appointments', id],
    queryFn: () => api.get<Appointment>(endpoint(id)),
    staleTime: 15000,
    enabled: Number.isSafeInteger(id) && id > 0,
    retry: false,
  });
}

function MissingAppointment({ query }: { query: ReturnType<typeof useAppointment> }) {
  if (query.isFetching) return <BookingMessage loading />;
  return (
    <div className="booking-stack">
      {query.isError && !(query.error instanceof ApiError && query.error.status === 404) ? (
        <BookingMessage error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <p role="alert">Không tìm thấy phiếu khám này. Hãy chọn lại lịch hẹn trong danh sách.</p>
      )}
      <div>
        <BookingBack to="/lich-hen">Về lịch hẹn</BookingBack>
      </div>
    </div>
  );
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
            className="booking-button booking-button--danger"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? 'Đang xử lý…' : paid ? 'Hủy và hoàn tiền' : 'Xác nhận hủy phiếu'}
          </button>
        </>
      }
    >
      <p>
        {paid
          ? `Phiếu khám sẽ bị hủy và hoàn lại ${formatVND(appointment.price)} trong môi trường mô phỏng.`
          : 'Phiếu đang chờ thanh toán. Sau khi hủy, khung giờ khám sẽ được giải phóng và bạn cần đặt lại nếu muốn khám.'}
      </p>
      {mutation.isError && <BookingMessage error={mutation.error} />}
    </Modal>
  );
}

function CopyField({
  label,
  value,
  copyValue,
  emphasize = false,
}: {
  label: string;
  value: string;
  copyValue?: string;
  emphasize?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(copyValue ?? value);
      setCopied(true);
      setError(false);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError(true);
    }
  }
  return (
    <div className="booking-payment-kv__row">
      <dt>{label}</dt>
      <dd>
        <span className={emphasize ? 'booking-payment-kv__code' : 'tabular-nums'}>{value}</span>
        <button
          type="button"
          className="booking-copy-btn"
          data-copied={copied ? 'true' : undefined}
          aria-label={`Sao chép ${label}`}
          onClick={() => void copy()}
        >
          {copied ? (
            <>
              <Check size={13} aria-hidden="true" />
              Đã chép
            </>
          ) : (
            <>
              <Copy size={13} aria-hidden="true" />
              Sao chép
            </>
          )}
        </button>
        {error && (
          <span className="sr-only" role="status">
            Không sao chép được. Hãy chọn và sao chép thủ công.
          </span>
        )}
      </dd>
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
    enabled: !!item && canPay(item),
    retry: false,
  });
  const paymentUnavailable = payment.error instanceof ApiError && payment.error.status === 404;
  const pay = useMutation({
    mutationFn: () => api.post<Appointment>(endpoint(item!.id) + '/pay', { method }),
    onSuccess: (updated) => {
      refreshAppointment(client, updated);
      navigate(ticketPath(updated.id), { replace: true });
    },
  });
  const holdExpired =
    item?.status === 'EXPIRED' ||
    [payment.error, pay.error].some(
      (error) => error instanceof ApiError && error.code === 'HOLD_EXPIRED',
    );
  const ticketCode = item ? `SL-${String(item.id).padStart(5, '0')}` : undefined;

  return (
    <BookingFrame
      title={paymentUnavailable ? 'Phiếu khám chờ thanh toán' : 'Thanh toán tiền khám'}
      subtitle={
        paymentUnavailable
          ? undefined
          : 'Hoàn tất thanh toán trực tuyến để xác nhận lịch hẹn và nhận phiếu khám điện tử.'
      }
      step={4}
    >
      {!item ? (
        <MissingAppointment query={appointment} />
      ) : holdExpired ? (
        <div className="booking-panel">
          <p role="status">Phiếu đã hết 15 phút giữ chỗ. Vui lòng đặt lịch lại.</p>
          <BookingBack to="/dat-lich">Đặt lịch lại</BookingBack>
        </div>
      ) : item.status !== 'PENDING_PAYMENT' ? (
        <div className="booking-panel">
          <p>{statusLabels[item.status]}</p>
          <div className="booking-actions">
            <BookingBack to={ticketPath(item.id)}>Xem phiếu khám</BookingBack>
          </div>
        </div>
      ) : !canPay(item) ? (
        <div className="booking-panel">
          <p role="status">Khung giờ khám đã qua. Phiếu này không còn thanh toán được.</p>
          <div className="booking-actions">
            <BookingBack to="/lich-hen">Về lịch hẹn</BookingBack>
          </div>
        </div>
      ) : (
        <div className="booking-columns booking-payment-layout">
          {paymentUnavailable ? (
            <section className="booking-payment-card booking-stack" role="status">
              <p>Phiếu khám {ticketCode} đang chờ thanh toán. Bạn chưa cần đặt lại lịch.</p>
              <p>Chưa tải được thông tin thanh toán. Vui lòng thử lại sau.</p>
              <div>
                <button
                  type="button"
                  className="booking-button booking-button--secondary"
                  onClick={() => void payment.refetch()}
                >
                  Thử lại
                </button>
              </div>
            </section>
          ) : (
            <div className="booking-payment-card">
              <div className="booking-payment-head">
                <div>
                  <h2>Phương thức thanh toán</h2>
                  <p className="booking-payment-sub">
                    Chọn chuyển khoản ngân hàng qua mã QR hoặc thanh toán bằng ví điện tử.
                  </p>
                </div>
              </div>

              <div
                className="booking-payment-methods"
                role="group"
                aria-label="Chọn phương thức thanh toán"
              >
                {(['QR', 'EWALLET'] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    disabled={pay.isPending}
                    aria-pressed={method === value}
                    className="booking-payment-method-btn"
                    onClick={() => setMethod(value)}
                  >
                    <strong>{paymentLabels[value]}</strong>
                    <span>
                      {value === 'QR'
                        ? 'Quét mã VietQR từ ứng dụng ngân hàng'
                        : 'Quét mã trên ứng dụng ví điện tử'}
                    </span>
                  </button>
                ))}
              </div>

              <div className="booking-payment-divider" />

              {payment.isPending || payment.isError ? (
                <BookingMessage
                  loading={payment.isPending}
                  error={payment.error}
                  onRetry={() => void payment.refetch()}
                />
              ) : (
                payment.data && (
                  <div className="booking-payment-body">
                    <div className="booking-payment-qr-box">
                      <img
                        className="booking-qr"
                        width="164"
                        height="164"
                        src={
                          method === 'QR'
                            ? '/images/booking-demo-qr.png'
                            : '/images/booking-demo-wallet.png'
                        }
                        alt={`Mã QR minh họa cho ${paymentLabels[method]}`}
                      />
                      <span className="booking-payment-qr-caption">
                        {method === 'QR'
                          ? 'Quét bằng ứng dụng ngân hàng'
                          : 'Quét bằng ứng dụng ví điện tử'}
                      </span>
                    </div>

                    {method === 'EWALLET' ? (
                      <div className="booking-payment-ewallet-col">
                        <dl className="booking-payment-kv" aria-live="polite">
                          <div className="booking-payment-kv__row">
                            <dt>Phương thức</dt>
                            <dd>Ví điện tử SERELLE Pay</dd>
                          </div>
                          {ticketCode && (
                            <div className="booking-payment-kv__row">
                              <dt>Mã phiếu khám</dt>
                              <dd className="booking-payment-kv__code">{ticketCode}</dd>
                            </div>
                          )}
                          <div className="booking-payment-kv__row">
                            <dt>Số tiền thanh toán</dt>
                            <dd className="tabular-nums font-semibold text-brand-ink">
                              {formatVND(payment.data.amount)}
                            </dd>
                          </div>
                        </dl>
                        <p className="booking-payment-ewallet-hint">
                          Mở ứng dụng ví điện tử, quét mã QR bên trái rồi nhấn{' '}
                          <strong>Xác nhận thanh toán</strong> để hoàn tất.
                        </p>
                      </div>
                    ) : (
                      <dl className="booking-payment-kv" aria-live="polite">
                        <div className="booking-payment-kv__row">
                          <dt>Ngân hàng</dt>
                          <dd>{payment.data.bankName}</dd>
                        </div>
                        <CopyField label="Số tài khoản" value={payment.data.accountNumber} />
                        <div className="booking-payment-kv__row">
                          <dt>Chủ tài khoản</dt>
                          <dd>{payment.data.accountName}</dd>
                        </div>
                        <CopyField
                          label="Số tiền"
                          value={formatVND(payment.data.amount)}
                          copyValue={String(payment.data.amount)}
                        />
                        <CopyField
                          label="Nội dung chuyển khoản"
                          value={payment.data.transferContent}
                          emphasize
                        />
                      </dl>
                    )}
                  </div>
                )
              )}

              <p className="booking-payment-sim-note">
                Môi trường mô phỏng — không phát sinh giao dịch chuyển tiền thật.
              </p>

              {pay.isError && <BookingMessage error={pay.error} />}

              <div className="booking-payment-actions">
                <button
                  type="button"
                  className="booking-button--danger-ghost"
                  disabled={pay.isPending}
                  onClick={() => setCancel(true)}
                >
                  Hủy phiếu khám
                </button>
                <div className="booking-payment-actions__right">
                  <BookingBack to="/lich-hen">Thanh toán sau</BookingBack>
                  <button
                    type="button"
                    className="booking-button booking-button--rect"
                    onClick={() => pay.mutate()}
                    disabled={!payment.data || pay.isPending}
                  >
                    {pay.isPending ? 'Đang xử lý…' : 'Xác nhận thanh toán'}
                  </button>
                </div>
              </div>
            </div>
          )}
          <BookingSummary
            ticketCode={ticketCode}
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
      title="Hóa đơn điện tử khám chữa bệnh"
      maxWidthClass="max-w-[780px]"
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
          {item && (
            <button type="button" className="booking-button" onClick={() => window.print()}>
              <Printer size={16} aria-hidden="true" />
              In / Lưu PDF
            </button>
          )}
          {item && !USE_MOCKS && (
            <a
              className="booking-button booking-button--secondary"
              href={endpoint(id) + '/invoice.pdf'}
              download
            >
              Tải PDF gốc
            </a>
          )}
        </>
      }
    >
      {item ? (
        <PrintableInvoiceSheet invoice={item} isPrintTarget />
      ) : (
        <BookingMessage
          loading={invoice.isPending}
          error={invoice.error}
          onRetry={() => void invoice.refetch()}
        />
      )}
    </Modal>
  );
}

function readPrepCompletedCount(appointmentId: number): number {
  try {
    const raw = localStorage.getItem(`serelle-prep-${appointmentId}`);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { completedSteps?: unknown };
    return Array.isArray(parsed.completedSteps) ? parsed.completedSteps.length : 0;
  } catch {
    return 0;
  }
}

export function BookingTicketPage() {
  const ticket = useAppointment();
  const item = ticket.data;
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const sendReminder = useAppointmentReminder();
  const isDetailView = searchParams.get('view') === 'detail';
  const location =
    item &&
    [[item.doctor.room, item.doctor.floor].filter(Boolean).join(' · '), item.clinic.address]
      .filter(Boolean)
      .join(', ');
  const isPaid = item?.status === 'PAID';
  const ticketCode = item ? `SL-${String(item.id).padStart(5, '0')}` : '';
  const showPreparation = isPaid && FEATURES.preVisit;
  const prepCompleted = showPreparation && item ? readPrepCompletedCount(item.id) : 0;
  const isPrepComplete = prepCompleted >= 6;

  return (
    <section
      className="booking-flow booking-ticket-shell"
      aria-label={isDetailView ? 'Chi tiết lịch hẹn' : 'Phiếu khám điện tử'}
    >
      {!item ? (
        <MissingAppointment query={ticket} />
      ) : (
        <div className="booking-ticket-centered">
          <div className="booking-ticket-hero">
            <span className="booking-ticket-badge" data-state={item.status} aria-hidden="true">
              {isDetailView ? (
                <ClipboardList size={22} />
              ) : isPaid ? (
                <Check size={24} strokeWidth={2.2} />
              ) : (
                <FileText size={22} />
              )}
            </span>
            <h1>
              {isDetailView
                ? 'Chi tiết lịch hẹn'
                : isPaid
                  ? 'Đặt lịch thành công'
                  : 'Phiếu khám điện tử'}
            </h1>
            <p>
              {isDetailView
                ? 'Thông tin phiếu hẹn khám của bạn.'
                : isPaid
                  ? 'Lịch khám của bạn đã được xác nhận.'
                  : item.status === 'EXPIRED'
                    ? 'Phiếu đã hết thời gian giữ chỗ. Bạn có thể đặt lịch lại.'
                    : 'Kiểm tra thông tin lịch hẹn và hoàn tất thanh toán để giữ chỗ.'}
            </p>
          </div>

          {showPreparation && (
            <section className="ticket-prep-callout no-print" aria-label="Chuẩn bị trước buổi khám">
              <div>
                <div className="ticket-prep-callout__eyebrow">
                  <span>
                    {isPrepComplete ? 'Đã hoàn tất khai báo' : 'Bước tiếp theo khuyên làm'}
                  </span>
                  <span className="ticket-prep-callout__progress">
                    {Math.min(prepCompleted, 6)}/6 mục
                  </span>
                </div>
                <h2>
                  {isPrepComplete
                    ? 'Hồ sơ chuẩn bị trước khám đã sẵn sàng'
                    : 'Chuẩn bị thông tin trước khi đến khám'}
                </h2>
                <p>
                  {isPrepComplete
                    ? 'Bạn có thể mở lại để chỉnh sửa triệu chứng, thuốc đang dùng hoặc tài liệu đính kèm bất cứ lúc nào.'
                    : 'Thử khai báo triệu chứng, tiền sử và thuốc đang dùng bằng dữ liệu minh họa.'}
                </p>
              </div>
              <Link
                className="booking-button no-underline-link shrink-0"
                to={`/phieu-kham/${item.id}/chuan-bi`}
              >
                {isPrepComplete ? 'Cập nhật khai báo' : 'Bắt đầu chuẩn bị'}
              </Link>
            </section>
          )}

          {isPaid && (
            <div className="ticket-utility-bar no-print">
              <span className="ticket-utility-bar__label">Phiếu khám điện tử · {ticketCode}</span>
              <div className="ticket-utility-bar__actions">
                <button type="button" className="ticket-utility-btn" onClick={() => window.print()}>
                  <Printer size={15} aria-hidden="true" />
                  In / Lưu PDF
                </button>
                <button
                  type="button"
                  className="ticket-utility-btn"
                  disabled={sendReminder.isPending}
                  onClick={() => sendReminder.mutate(item.id)}
                >
                  <Mail size={15} aria-hidden="true" />
                  {sendReminder.isPending ? 'Đang gửi…' : 'Gửi email nhắc'}
                </button>
              </div>
            </div>
          )}

          <PrintableTicketSheet
            item={item}
            ticketCode={ticketCode}
            location={location ?? ''}
            isPaid={isPaid}
            isPrintTarget
          />

          <div className="no-print flex w-full items-center justify-between gap-3">
            {isPaid ? (
              <button
                type="button"
                className="booking-button booking-button--secondary"
                onClick={() => navigate('/lich-hen')}
              >
                Về lịch hẹn của tôi
              </button>
            ) : (
              <>
                <Link
                  className="booking-button booking-button--secondary no-underline-link"
                  to="/lich-hen"
                >
                  Lịch hẹn của tôi
                </Link>
                {canPay(item) && (
                  <Link className="booking-button no-underline-link" to={paymentPath(item.id)}>
                    Thanh toán ngay
                  </Link>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
