import { Link, useParams } from 'react-router-dom';
import { useAppointmentTicket } from '../api/useAppointmentTicket';
import { Button, DemoChip } from '../components';
import { addDays, formatDateVN } from '../lib/time';
import { AppointmentTicket, TicketUnavailable } from './AppointmentTicket';

const linkClass =
  'inline-flex min-h-[52px] items-center justify-center rounded-full px-7 text-body-16-medium';

export function TicketPage() {
  const { id } = useParams();
  const parsedId = Number(id);
  const appointmentId =
    id && /^\d+$/.test(id) && Number.isSafeInteger(parsedId) && parsedId > 0 ? parsedId : null;
  const ticket = useAppointmentTicket(appointmentId);
  const appointment = ticket.data;

  return (
    <div className="mx-auto flex w-full max-w-[600px] flex-col gap-6 py-4">
      {ticket.isLoading ? (
        <p role="status" className="py-8 text-center text-ink-secondary">
          Đang tải phiếu khám…
        </p>
      ) : appointment ? (
        <>
          <header className="flex flex-col items-center gap-3 text-center">
            {appointment.status === 'PAID' && (
              <div className="grid size-[72px] place-items-center rounded-full bg-success-bg">
                <img src="/images/ticket/check.svg" alt="" />
              </div>
            )}
            <h1 className="text-heading-40">
              {appointment.status === 'PAID' ? 'Đặt khám thành công' : 'Phiếu khám điện tử'}
            </h1>
            <p className="text-ink-secondary">
              Email nhận phiếu khám: {appointment.patient.email}.
            </p>
          </header>
          <AppointmentTicket appointment={appointment} />
          {appointment.status === 'PAID' && (
            <>
              <section
                className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-6"
                aria-labelledby="arrival-heading"
              >
                <h2 id="arrival-heading" className="text-heading-20">
                  Khi đến khám
                </h2>
                <ol className="flex flex-col gap-3 text-body-14" role="list">
                  <li className="flex gap-3">
                    <span
                      aria-hidden="true"
                      className="grid size-6 shrink-0 place-items-center rounded-full bg-sage"
                    >
                      1
                    </span>
                    <span>
                      Đến trước giờ khám 15 phút và đi thẳng tới{' '}
                      {[appointment.doctor.room, appointment.doctor.floor]
                        .filter(Boolean)
                        .join(', ')}
                      .
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span
                      aria-hidden="true"
                      className="grid size-6 shrink-0 place-items-center rounded-full bg-sage"
                    >
                      2
                    </span>
                    <span>
                      Đưa phiếu khám này hoặc đọc mã {appointment.patient.patientCode} cho bác sĩ.
                    </span>
                  </li>
                  {appointment.hasInsurance && (
                    <li className="flex gap-3">
                      <span
                        aria-hidden="true"
                        className="grid size-6 shrink-0 place-items-center rounded-full bg-sage"
                      >
                        3
                      </span>
                      <span>Mang thẻ BHYT hoặc ứng dụng VssID.</span>
                    </li>
                  )}
                </ol>
              </section>
              <section
                className="flex flex-col items-start gap-2 rounded-md bg-sage px-5 py-4 text-body-14"
                aria-label="Nhắc lịch khám"
              >
                <p className="flex items-start gap-2">
                  <img src="/images/ticket/mail.svg" alt="" className="mt-0.5 shrink-0" />
                  Lịch nhắc khám dự kiến: {formatDateVN(addDays(appointment.date, -1))}.
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <Button variant="ghost" size="sm" disabled title="Có ở Sprint 2">
                    Gửi thử email nhắc
                  </Button>
                  <DemoChip />
                </div>
              </section>
            </>
          )}
          <nav className="flex flex-wrap justify-center gap-3" aria-label="Thao tác phiếu khám">
            <Link
              to="/lich-hen"
              className={`${linkClass} bg-forest text-ink-on-brand hover:bg-forest-hover`}
            >
              Xem lịch hẹn
            </Link>
            <Button
              variant="secondary"
              size="lg"
              className="min-h-[52px]"
              disabled
              title="Có ở Sprint 2"
            >
              Xem hóa đơn
            </Button>
            <Link to="/" className={`${linkClass} hover:bg-sage-50`}>
              Về trang chủ
            </Link>
          </nav>
        </>
      ) : (
        <TicketUnavailable error={ticket.error} retry={() => void ticket.refetch()} />
      )}
    </div>
  );
}
