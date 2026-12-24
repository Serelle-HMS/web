import type { Appointment } from '../previewTypes';

export const MOCK_APPOINTMENT: Appointment = {
  id: 1,
  status: 'PAID',
  visitStatus: 'WAITING',
  ticketNumber: 5,
  date: '2026-12-04',
  timeSlot: '09:00',
  specialty: {
    id: 1,
    name: 'Tiêu hóa',
  },
  doctor: {
    id: 1,
    fullName: 'Nguyễn Văn An',
    title: 'BS.',
    room: 'Phòng 101',
    floor: 'Tầng 1',
  },
  hasInsurance: true,
  price: 150000,
  patient: {
    fullName: 'Nguyễn Thị Hoa',
    patientCode: 'BN000001',
    email: 'benhnhan@serelle.test',
    allergyStatus: 'HAS',
    allergyNote: 'Dị ứng penicillin',
  },
  clinic: {
    name: 'Phòng khám SERELLE',
    address: 'Khu phố 34, Phường Linh Xuân, TP. Hồ Chí Minh',
  },
  payment: {
    method: 'QR',
    status: 'PAID',
    paidAt: '2026-12-03T02:30:00.000Z',
    refundedAt: null,
  },
  invoiceNumber: 'HD-2026-000001',
  hasResult: false,
  createdAt: '2026-12-03T02:25:00.000Z',
};

export function getAppointmentMock(id = MOCK_APPOINTMENT.id): Appointment {
  return {
    ...MOCK_APPOINTMENT,
    id,
  };
}
