import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ApiError, apiClient } from '../api/client';
import { useAppointmentTicket } from '../api/useAppointmentTicket';
import type { Appointment, PaymentInfo, PaymentMethod } from '../api/types';
import {
  BookingSummary,
  Button,
  DemoChip,
  EmptyState,
  RadioCard,
  Stepper,
  useToast,
} from '../components';
import { formatDateVN, formatTimeSlot, formatVND } from '../lib/time';

const blockedCodes = ['SLOT_PASSED', 'DATE_NOT_ALLOWED', 'NOT_PENDING_PAYMENT'];
function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : 'Không thể kết nối máy chủ. Vui lòng thử lại.';
}

export function PaymentPage() {
  const { id } = useParams();
  const parsedId = Number(id);
  const appointmentId =
    id && /^\d+$/.test(id) && Number.isSafeInteger(parsedId) && parsedId > 0 ? parsedId : null;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [method, setMethod] = useState<PaymentMethod>('QR');
  const appointment = useAppointmentTicket(appointmentId);
  const info = useQuery({
    queryKey: ['appointments', appointmentId, 'payment-info'],
    queryFn: ({ signal }) =>
      apiClient.get<PaymentInfo>(`/api/appointments/${appointmentId}/payment-info`, { signal }),
    enabled: appointmentId !== null,
    retry: false,
  });
  const pay = useMutation({
    mutationFn: () =>
      apiClient.post<Appointment>(`/api/appointments/${appointmentId}/pay`, { method }),
    onSuccess: (paid) => {
      queryClient.setQueryData(['appointments', appointmentId], paid);
      void queryClient.invalidateQueries({ queryKey: ['appointments'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      void navigate(`/phieu-kham/${paid.id}`, { replace: true });
    },
  });
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      showToast({ tone: 'success', title: 'Đã sao chép' });
    } catch {
      showToast({ tone: 'error', title: 'Không thể sao chép. Vui lòng thử lại.' });
    }
  }
  if (!appointmentId)
    return (
      <EmptyState
        title="Không tìm thấy phiếu khám"
        description="Mã phiếu khám không hợp lệ."
        action={
          <Link className="text-forest underline" to="/lich-hen">
            Xem lịch hẹn
          </Link>
        }
      />
    );
  if (appointment.isPending || info.isPending)
    return (
      <p role="status" className="p-6 text-ink-secondary">
        Đang tải thông tin thanh toán...
      </p>
    );
  if (appointment.isError)
    return (
      <div>
        <p role="alert">{errorMessage(appointment.error)}</p>
        <Button onClick={() => void appointment.refetch()}>Thử lại</Button>
      </div>
    );
  const item = appointment.data;
  const lockError = [info.error, pay.error].find(
    (error) => error instanceof ApiError && blockedCodes.includes(error.code),
  );
  const disabled = item.status !== 'PENDING_PAYMENT' || Boolean(lockError) || info.isError;
  return (
    <section className="min-[1250px]:-mx-6">
      <Stepper currentStep={4} />
      <div className="mt-8 grid grid-cols-[minmax(0,1fr)_360px] items-start gap-8">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-heading-32 text-forest">Thanh toán tiền khám</h1>
              <p className="mt-2 text-ink-secondary">
                Chọn phương thức thanh toán cho phiếu khám của bạn.
              </p>
            </div>
            <DemoChip />
          </div>
          {(lockError || item.status !== 'PENDING_PAYMENT') && (
            <div role="alert" className="rounded-md border border-line bg-mist p-4 text-ink">
              {lockError ? errorMessage(lockError) : 'Phiếu khám này không còn chờ thanh toán.'}
            </div>
          )}
          {info.isError && !lockError && (
            <div role="alert" className="rounded-md border border-line p-4">
              {errorMessage(info.error)}
              <Button className="ml-3" variant="secondary" onClick={() => void info.refetch()}>
                Thử lại
              </Button>
            </div>
          )}
          <fieldset className="grid grid-cols-2 gap-3" disabled={disabled || pay.isPending}>
            <legend className="mb-3 text-title-16">Phương thức thanh toán</legend>
            <RadioCard
              name="payment"
              value="QR"
              title="Chuyển khoản QR"
              checked={method === 'QR'}
              onChange={() => setMethod('QR')}
            />
            <RadioCard
              name="payment"
              value="EWALLET"
              title="Ví điện tử"
              checked={method === 'EWALLET'}
              onChange={() => setMethod('EWALLET')}
            />
          </fieldset>
          {info.data && (
            <div className="rounded-lg border border-line bg-surface p-6">
              <h2 className="text-heading-20 text-forest">
                {method === 'QR' ? 'Thông tin chuyển khoản' : 'Ví SERELLE Pay (demo)'}
              </h2>
              <div className="mt-5 flex flex-wrap gap-6">
                <img
                  src="/images/qr-demo.png"
                  alt="Mã QR thanh toán demo"
                  className="h-48 w-48 object-contain"
                />
                <dl className="min-w-0 flex-1 space-y-4">
                  {[
                    { label: 'Ngân hàng', value: info.data.bankName },
                    {
                      label: 'Số tài khoản',
                      value: info.data.accountNumber,
                      copy: info.data.accountNumber,
                    },
                    { label: 'Chủ tài khoản', value: info.data.accountName },
                    {
                      label: 'Số tiền',
                      value: formatVND(info.data.amount),
                      copy: String(info.data.amount),
                    },
                    {
                      label: 'Nội dung chuyển khoản',
                      value: info.data.transferContent,
                      copy: info.data.transferContent,
                    },
                  ].map((row) => (
                    <div key={row.label}>
                      <dt className="text-body-14 text-ink-secondary">{row.label}</dt>
                      <dd className="flex items-center gap-3 break-all text-body-14-medium">
                        {row.value}
                        {row.copy && (
                          <button
                            type="button"
                            onClick={() => void copy(row.copy!)}
                            className="text-forest underline"
                            aria-label={`Sao chép ${row.label.toLowerCase()}`}
                          >
                            Sao chép
                          </button>
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          )}
          {pay.isError && !lockError && (
            <p role="alert" className="text-danger-text">
              {errorMessage(pay.error)}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-3">
            <Button variant="ghost" disabled title="Có ở Sprint 2">
              Hủy phiếu
            </Button>
            <Button
              variant="secondary"
              disabled={pay.isPending}
              onClick={() => void navigate('/lich-hen')}
            >
              Thanh toán sau
            </Button>
            <Button disabled={disabled} isLoading={pay.isPending} onClick={() => pay.mutate()}>
              Tôi đã thanh toán
            </Button>
          </div>
        </div>
        <BookingSummary
          specialtyName={item.specialty.name}
          doctorName={`${item.doctor.title} ${item.doctor.fullName}`}
          dateLabel={formatDateVN(item.date)}
          timeSlotLabel={formatTimeSlot(item.timeSlot)}
          room={item.doctor.room}
          hasInsurance={item.hasInsurance}
          price={item.price}
          statusLabel={
            item.status === 'PENDING_PAYMENT'
              ? 'Chờ thanh toán'
              : item.status === 'PAID'
                ? 'Đã thanh toán'
                : 'Đã hủy'
          }
        />
      </div>
    </section>
  );
}
