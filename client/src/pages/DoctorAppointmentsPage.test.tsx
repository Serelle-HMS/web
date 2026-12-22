import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Link } from 'react-router-dom';
import type { DoctorAppointmentDetail, DoctorDayAppointments, User } from '../api/types';
import { renderWithProviders } from '../test/render';
import { DoctorAppointmentsPage } from './DoctorAppointmentsPage';

const doctor: User = {
  id: 2,
  email: 'doctor@example.com',
  role: 'DOCTOR',
  fullName: 'Bác sĩ An',
  avatarUrl: null,
  hasProfile: true,
};
const day: DoctorDayAppointments = {
  date: '2026-12-21',
  counts: { WAITING: 1, ARRIVED: 0, IN_PROGRESS: 0, COMPLETED: 0, NO_SHOW: 0 },
  slots: [
    {
      timeSlot: '07:00',
      booked: 1,
      capacity: 15,
      appointments: [
        {
          id: 4,
          ticketNumber: 2,
          patient: {
            id: 9,
            fullName: 'Nguyễn An',
            patientCode: 'BN000009',
            gender: 'FEMALE',
            birthYear: 1990,
            allergyStatus: 'HAS',
            allergyNote: 'Penicillin',
          },
          hasInsurance: true,
          visitStatus: 'WAITING',
        },
      ],
    },
  ],
};
const detail: DoctorAppointmentDetail = {
  id: 4,
  ticketNumber: 2,
  date: day.date,
  timeSlot: '07:00',
  visitStatus: 'WAITING',
  hasInsurance: true,
  patient: {
    id: 9,
    fullName: 'Nguyễn An',
    patientCode: 'BN000009',
    gender: 'FEMALE',
    dateOfBirth: '1990-01-01',
    phone: '0912345678',
    allergyStatus: 'HAS',
    allergyNote: 'Penicillin',
  },
  previousVisit: {
    appointmentId: 2,
    date: '2026-01-01',
    specialty: { id: 1, name: 'Nội khoa' },
    doctorName: 'BS. An',
    summary: 'Kết quả tốt',
    images: [{ id: 2, name: 'X quang', url: '/api/files/exam-images/2' }],
  },
};

describe('DoctorAppointmentsPage', () => {
  it('loads the requested day and displays the selected patient detail', async () => {
    const { user, fetchMock } = renderWithProviders(<DoctorAppointmentsPage />, {
      route: '/bac-si/lich-hen?date=2026-12-21',
      authUser: doctor,
      api: {
        'GET /api/doctor/appointments': { body: day },
        'GET /api/doctor/appointments/4': { body: detail },
      },
    });
    expect(await screen.findByText('07:00 – 09:00 · 1/15')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Nguyễn An/ }));
    const panel = await screen.findByRole('complementary', { name: 'Chi tiết lịch hẹn' });
    expect(await within(panel).findByText('Penicillin')).toBeInTheDocument();
    expect(within(panel).getByRole('link', { name: 'X quang' })).toHaveAttribute(
      'href',
      '/api/files/exam-images/2',
    );
    expect(within(panel).getByRole('link', { name: 'Nhập kết quả khám' })).toHaveAttribute(
      'href',
      '/bac-si/nhap-ket-qua/4',
    );
    expect(within(panel).getByRole('combobox', { name: 'Trạng thái lượt khám' })).toBeDisabled();
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('date=2026-12-21'))).toBe(
      true,
    );
  });
  it('does not show the previous patient after navigation changes the day', async () => {
    const nextDay: DoctorDayAppointments = {
      ...day,
      date: '2026-12-22',
      slots: [
        {
          ...day.slots[0],
          appointments: [
            {
              ...day.slots[0].appointments[0],
              id: 5,
              patient: { ...day.slots[0].appointments[0].patient, id: 10, fullName: 'Trần Bình' },
            },
          ],
        },
      ],
    };
    const { user } = renderWithProviders(
      <>
        <DoctorAppointmentsPage />
        <Link to="?date=2026-12-22">Đi đến ngày khác</Link>
      </>,
      {
        route: '/bac-si/lich-hen?date=2026-12-21',
        authUser: doctor,
        api: {
          'GET /api/doctor/appointments': ({ url }) => ({
            body:
              new URL(url, 'http://localhost').searchParams.get('date') === '2026-12-22'
                ? nextDay
                : day,
          }),
          'GET /api/doctor/appointments/4': { body: detail },
        },
      },
    );
    await user.click(await screen.findByRole('button', { name: /Nguyễn An/ }));
    expect(
      await within(screen.getByRole('complementary', { name: 'Chi tiết lịch hẹn' })).findByText(
        'Penicillin',
      ),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Đi đến ngày khác' }));
    expect(await screen.findByRole('button', { name: /Trần Bình/ })).toBeInTheDocument();
    const panel = screen.getByRole('complementary', { name: 'Chi tiết lịch hẹn' });
    expect(within(panel).getByText('Chọn một bệnh nhân để xem chi tiết.')).toBeInTheDocument();
    expect(within(panel).queryByText('Penicillin')).not.toBeInTheDocument();
  });
});
