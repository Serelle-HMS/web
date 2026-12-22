import { ApiError } from '../api/client';
import type { Appointment } from '../api/types';
import { Button, EmptyState, ExamTicket } from '../components';
import { PAYMENT_METHOD_LABELS } from '../lib/labels';
import { formatDateVN, formatTimeSlot, formatVND } from '../lib/time';

export function AppointmentTicket({
  appointment,
  showVisitStatus = false,
}: {
  appointment: Appointment;
  showVisitStatus?: boolean;
}) {
  const { doctor, patient, payment } = appointment;
  const price = formatVND(appointment.price);
  const priceLabel = payment ? `${price}, ${PAYMENT_METHOD_LABELS[payment.method]}` : price;
  const status =
    showVisitStatus && appointment.status === 'PAID' && appointment.visitStatus !== 'WAITING'
      ? (appointment.visitStatus ?? appointment.status)
      : appointment.status;

  return (
    <ExamTicket
      queueNumber={appointment.ticketNumber?.toString().padStart(2, '0') ?? '–'}
      room={[doctor.room, doctor.floor].filter(Boolean).join(', ')}
      statusCode={status}
      specialtyName={appointment.specialty.name}
      doctorName={[doctor.title, doctor.fullName].filter(Boolean).join(' ')}
      dateLabel={formatDateVN(appointment.date)}
      timeSlotLabel={formatTimeSlot(appointment.timeSlot)}
      hasInsurance={appointment.hasInsurance}
      patientName={`${patient.fullName} (${patient.patientCode})`}
      priceLabel={priceLabel}
      clinicAddress={appointment.clinic.address}
      allergyStatus={patient.allergyStatus}
      allergyNote={patient.allergyNote}
    />
  );
}

export function TicketUnavailable({ error, retry }: { error?: Error | null; retry: () => void }) {
  if (!error || (error instanceof ApiError && error.status === 404)) {
    return (
      <EmptyState
        title="Không tìm thấy phiếu khám"
        description={error?.message ?? 'Kiểm tra lại đường dẫn hoặc mở phiếu từ Lịch hẹn.'}
      />
    );
  }
  if (error instanceof ApiError && error.status === 403) {
    return <EmptyState title="Bạn không có quyền xem phiếu này" description={error.message} />;
  }
  return (
    <EmptyState
      title="Chưa tải được phiếu khám"
      description={error instanceof ApiError ? error.message : 'Không thể kết nối máy chủ.'}
      action={<Button onClick={retry}>Thử lại</Button>}
    />
  );
}
