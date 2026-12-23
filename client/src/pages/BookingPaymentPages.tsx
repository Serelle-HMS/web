import { PatientModal as Modal } from '../components/PatientModal';
import { PatientAllergyAlert } from '../components/PatientAllergyAlert';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ClipboardList, Copy, FileText } from 'lucide-react';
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
import { BookingSummary } from '../components';
import { PAYMENT_METHOD_LABELS as paymentLabels } from '../lib/labels';
import { canPay, endpoint, paymentPath, statusLabels, ticketPath } from '../lib/bookingJourney';
import { formatIssuedDate, formatDateVN, formatTimeSlot, formatVND } from '../lib/time';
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
          ? `Số tiền hoàn lại trong bản minh họa là ${formatVND(appointment.price)}.`
          : 'Phiếu đang chờ thanh toán. Bạn muốn hủy lịch hẹn này?'}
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
  return (
    <BookingFrame
      title={paymentUnavailable ? 'Phiếu khám chờ thanh toán' : 'Thanh toán tiền khám'}
      subtitle={
        paymentUnavailable ? undefined : 'Đây là bước thanh toán mô phỏng. Không chuyển tiền thật.'
      }
      step={4}
    >
      {!item ? (
        <MissingAppointment query={appointment} />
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
        <div className="booking-columns">
          {paymentUnavailable ? (
            <section className="booking-stack" role="status">
              <p>Phiếu khám số {item.id} đang chờ thanh toán. Bạn chưa cần đặt lại lịch.</p>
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
            <div className="booking-stack">
              <div className="booking-panel booking-stack">
                <h2>Phương thức thanh toán</h2>
                <div className="grid gap-2 sm:grid-cols-2">
                  {(['QR', 'EWALLET'] as const).map((value) => (
                    <button
                      key={value}
                      type="button"
                      disabled={pay.isPending}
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
                      {method === 'EWALLET' ? (
                        <dl className="booking-details" aria-live="polite">
                          <div>
                            <dt>Phương thức</dt>
                            <dd>{paymentLabels.EWALLET}</dd>
                          </div>
                          <div>
                            <dt>Số tiền</dt>
                            <dd>{formatVND(payment.data.amount)}</dd>
                          </div>
                        </dl>
                      ) : (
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
                      )}
                    </div>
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
                    {pay.isPending ? 'Đang xử lý…' : 'Xác nhận thanh toán'}
                  </button>
                </div>
              </div>
            </div>
          )}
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
                In hoặc lưu PDF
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
            <strong>{item.invoiceNumber}</strong> · {formatIssuedDate(item.issuedDate)}
          </p>
          <dl className="booking-details">
            <div>
              <dt>Đơn vị</dt>
              <dd>{item.seller.name}</dd>
              <dd>{item.seller.address}</dd>
            </div>
            <div>
              <dt>Người khám</dt>
              <dd>
                {item.buyer.fullName} · {item.buyer.patientCode}
              </dd>
            </div>
          </dl>
          <p>Thanh toán bằng {paymentLabels[item.paymentMethod].toLocaleLowerCase('vi')}</p>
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
  const isDetailView = searchParams.get('view') === 'detail';
  const location =
    item &&
    [[item.doctor.room, item.doctor.floor].filter(Boolean).join(' · '), item.clinic.address]
      .filter(Boolean)
      .join(', ');
  const isPaid = item?.status === 'PAID';
  const ticketCode = item ? `SL-${String(item.id).padStart(5, '0')}` : '';
  const prepCompleted = item ? readPrepCompletedCount(item.id) : 0;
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
                ? 'Thông tin phiếu hẹn khám và trạng thái chuẩn bị trước buổi khám.'
                : isPaid
                  ? 'Lịch khám của bạn đã được xác nhận.'
                  : 'Kiểm tra thông tin lịch hẹn và hoàn tất thanh toán để giữ chỗ.'}
            </p>
          </div>

          <section className="booking-ticket-card" aria-labelledby="ticket-detail-title">
            <div className="booking-ticket-card__head">
              <h2 id="ticket-detail-title">Phiếu hẹn khám</h2>
              <div className="booking-ticket-card__meta">
                <span className="booking-ticket-code">{ticketCode}</span>
                <span className="booking-pill" data-state={item.status}>
                  {isPaid && <Check aria-hidden="true" size={14} />}
                  {statusLabels[item.status]}
                </span>
              </div>
            </div>

            <dl className="booking-ticket-kv">
              <div>
                <dt>Bệnh nhân</dt>
                <dd>
                  {item.patient.fullName} ({item.patient.patientCode})
                </dd>
              </div>
              <div>
                <dt>Dịch vụ</dt>
                <dd>Khám {item.specialty.name}</dd>
              </div>
              <div>
                <dt>Bác sĩ</dt>
                <dd>
                  {item.doctor.title} {item.doctor.fullName}
                </dd>
              </div>
              <div>
                <dt>Ngày khám</dt>
                <dd>
                  {formatDateVN(item.date)} · {formatTimeSlot(item.timeSlot)}
                </dd>
              </div>
              {item.ticketNumber != null && (
                <div>
                  <dt>Số thứ tự</dt>
                  <dd>Số {String(item.ticketNumber).padStart(2, '0')}</dd>
                </div>
              )}
              <div>
                <dt>Địa điểm</dt>
                <dd>{location || 'Phòng khám Đa khoa SERELLE'}</dd>
              </div>
              <div>
                <dt>Chi phí</dt>
                <dd>
                  {formatVND(item.price)}
                  {item.payment ? ` · ${paymentLabels[item.payment.method]}` : ''}
                </dd>
              </div>
            </dl>

            {item.patient.allergyStatus === 'HAS' && (
              <div className="mt-4">
                <PatientAllergyAlert status="HAS" note={item.patient.allergyNote} />
              </div>
            )}

            {isDetailView && isPaid ? (
              <div className="booking-ticket-card__actions">
                <Link className="booking-button booking-button--secondary" to="/lich-hen">
                  Lịch hẹn của tôi
                </Link>
                <Link className="booking-button" to={`/phieu-kham/${item.id}/chuan-bi`}>
                  {isPrepComplete ? 'Cập nhật khai báo →' : 'Chuẩn bị trước khám →'}
                </Link>
              </div>
            ) : (
              <div className="booking-ticket-card__actions">
                {isPaid ? (
                  <>
                    <button
                      type="button"
                      className="booking-button booking-button--secondary"
                      onClick={() => navigate('/lich-hen')}
                    >
                      Để sau
                    </button>
                    <Link className="booking-button" to={`/phieu-kham/${item.id}/chuan-bi`}>
                      Chuẩn bị trước khám →
                    </Link>
                  </>
                ) : (
                  <>
                    <Link className="booking-button booking-button--secondary" to="/lich-hen">
                      Lịch hẹn của tôi
                    </Link>
                    {canPay(item) && (
                      <Link className="booking-button" to={paymentPath(item.id)}>
                        Thanh toán ngay →
                      </Link>
                    )}
                  </>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </section>
  );
}
