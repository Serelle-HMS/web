import type { Appointment } from '../api/types';
import { isSlotEnded } from './time';

export {
  APPOINTMENT_STATUS_LABELS as statusLabels,
  VISIT_STATUS_LABELS as visitLabels,
} from './labels';
export const endpoint = (id: number) => `/api/appointments/${id}`;
export const ticketPath = (id: number) => `/phieu-kham/${id}`;
export const paymentPath = (id: number) => `/dat-lich/thanh-toan/${id}`;

export function canPay(item: Appointment) {
  return item.status === 'PENDING_PAYMENT' && !isSlotEnded(item.date, item.timeSlot);
}

export function canCancel(item: Appointment) {
  return (
    item.status === 'PENDING_PAYMENT' || (item.status === 'PAID' && item.visitStatus === 'WAITING')
  );
}
