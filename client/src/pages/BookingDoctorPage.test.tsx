import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { DoctorCard, SlotInfo, Specialty, User } from '../api/types';
import { addDays, formatShortDateVN, isWeekday, todayVN } from '../lib/time';
import { renderWithProviders } from '../test/render';
import { BookingDoctorPage } from './BookingDoctorPage';

const user: User = {
  id: 1,
  email: 'patient@example.com',
  role: 'PATIENT',
  fullName: 'Nguyễn An',
  avatarUrl: null,
  hasProfile: true,
};
const doctor: DoctorCard = {
  id: 5,
  fullName: 'Nguyễn An',
  title: 'BS.',
  avatarUrl: null,
  room: 'Phòng 101',
  floor: 'Tầng 1',
  experience: '10 năm kinh nghiệm',
  scopeText: 'Khám nội khoa',
  tags: [],
  price: 150000,
};
const specialty: Specialty = {
  id: 3,
  name: 'Nội khoa',
  shortDescription: '',
  price: 150000,
  scope: [],
  note: '',
  doctors: [],
};
const slots: SlotInfo[] = [
  { timeSlot: '07:00', booked: 15, capacity: 15, remaining: 0, state: 'FULL' },
  { timeSlot: '09:00', booked: 13, capacity: 15, remaining: 2, state: 'ALMOST_FULL' },
  { timeSlot: '13:00', booked: 0, capacity: 15, remaining: 15, state: 'AVAILABLE' },
  { timeSlot: '15:00', booked: 0, capacity: 15, remaining: 15, state: 'PASSED' },
];
function nextWeekday(from: string) {
  let date = addDays(from, 1);
  while (!isWeekday(date)) date = addDays(date, 1);
  return date;
}
const date = nextWeekday(todayVN());
const nextDate = nextWeekday(date);
const api = {
  'GET /api/specialties': { body: [specialty] },
  'GET /api/specialties/3/doctors': { body: [doctor] },
  'GET /api/doctors/5/slots': { body: slots },
};

describe('BookingDoctorPage', () => {
  it('requires a date, doctor and available slot, then forwards the selection', async () => {
    const { user: actor } = renderWithProviders(<BookingDoctorPage />, {
      route: '/dat-lich/bac-si?specialtyId=3',
      authUser: user,
      api,
    });
    expect(await screen.findByRole('heading', { name: 'Chọn lịch khám' })).toBeInTheDocument();
    expect(screen.queryByText('Chọn bác sĩ này')).not.toBeInTheDocument();
    await actor.click(screen.getByRole('button', { name: formatShortDateVN(date) }));
    await actor.click(await screen.findByRole('button', { name: 'Chọn bác sĩ này' }));
    expect(await screen.findByRole('button', { name: /07:00 – 09:00/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: /15:00 – 17:00/ })).toBeDisabled();
    await actor.click(screen.getByRole('button', { name: /09:00 – 11:00/ }));
    expect(
      within(screen.getByRole('complementary')).getByText('09:00 – 11:00'),
    ).toBeInTheDocument();
    await actor.click(screen.getByRole('button', { name: 'Tiếp tục' }));
    expect(await screen.findByTestId('location')).toHaveTextContent('/dat-lich/xac-nhan');
    expect(screen.getByTestId('location-search')).toHaveTextContent(
      `?doctorId=5&date=${date}&timeSlot=09%3A00`,
    );
  });

  it('clears doctor and time when changing the selected date', async () => {
    const { user: actor } = renderWithProviders(<BookingDoctorPage />, {
      route: `/dat-lich/bac-si?specialtyId=3&date=${date}&doctorId=5&timeSlot=09%3A00`,
      authUser: user,
      api,
    });
    expect(await screen.findByRole('button', { name: 'Tiếp tục' })).toBeDisabled();
    expect(await screen.findByRole('button', { name: /09:00 – 11:00/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    if (date.slice(0, 7) !== nextDate.slice(0, 7))
      await actor.click(screen.getByRole('button', { name: 'Tháng sau' }));
    await actor.click(screen.getByRole('button', { name: formatShortDateVN(nextDate) }));
    expect(screen.getByRole('button', { name: 'Tiếp tục' })).toBeDisabled();
    expect(await screen.findByRole('button', { name: 'Chọn bác sĩ này' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /09:00 – 11:00/ })).not.toBeInTheDocument();
  });
});
