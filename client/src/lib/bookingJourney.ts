import type { Appointment } from '../api/types';

export const statusLabels = {
  PENDING_PAYMENT: 'Chờ thanh toán',
  PAID: 'Đã thanh toán',
  CANCELLED: 'Đã hủy',
} as const;
export const visitLabels = {
  WAITING: 'Chờ khám',
  ARRIVED: 'Đã đến',
  IN_PROGRESS: 'Đang khám',
  COMPLETED: 'Hoàn tất',
  NO_SHOW: 'Vắng mặt',
} as const;
export const endpoint = (id: number) => `/api/appointments/${id}`;
export const ticketPath = (id: number) => `/phieu-kham/${id}`;
export const paymentPath = (id: number) => `/dat-lich/thanh-toan/${id}`;

export function canCancel(item: Appointment) {
  return (
    item.status === 'PENDING_PAYMENT' || (item.status === 'PAID' && item.visitStatus === 'WAITING')
  );
}
