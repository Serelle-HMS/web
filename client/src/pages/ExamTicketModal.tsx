import { useAppointmentTicket } from '../api/useAppointmentTicket';
import { Button, Modal } from '../components';
import { AppointmentTicket, TicketUnavailable } from './AppointmentTicket';

export function ExamTicketModal({
  appointmentId,
  onClose,
}: {
  appointmentId: number | null;
  onClose: () => void;
}) {
  const ticket = useAppointmentTicket(appointmentId);

  return (
    <Modal
      open={appointmentId !== null}
      onClose={onClose}
      title="Phiếu khám điện tử"
      hideTitle
      maxWidthClass="max-w-[664px]"
      actions={
        <Button variant="secondary" onClick={onClose}>
          Đóng
        </Button>
      }
    >
      {ticket.isLoading ? (
        <p role="status" className="py-8 text-center text-ink-secondary">
          Đang tải phiếu khám…
        </p>
      ) : ticket.data ? (
        <AppointmentTicket appointment={ticket.data} />
      ) : (
        <TicketUnavailable error={ticket.error} retry={() => void ticket.refetch()} />
      )}
    </Modal>
  );
}
