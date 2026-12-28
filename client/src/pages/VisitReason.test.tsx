import { screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import type { DoctorAppointmentDetail, User } from '../api/types';
import { upcomingDates } from '../lib/clinicDoctors';
import { requestBodies } from '../test/mockApi';
import { renderWithProviders } from '../test/render';
import { BookingFormPage } from './BookingFormPage';
import { DoctorExamResultPage } from './DoctorClinicalPages';
import { DoctorDayPage } from './DoctorPages';

// jsdom không có scrollIntoView, form đặt lịch gọi nó khi sang bước xác nhận.
Element.prototype.scrollIntoView = vi.fn();

const patientUser: User = { id: 1, email: 'benhnhan@serelle.test', role: 'PATIENT' } as User;

it('gửi lý do thăm khám khi đặt lịch', async () => {
  // Ngày cuối trong cửa sổ đặt lịch chắc chắn chưa qua khung giờ nào.
  const date = upcomingDates().at(-1)!;
  const view = renderWithProviders(<BookingFormPage />, {
    route: `/dat-lich?specialtyId=1&doctorId=3&date=${date}&timeSlot=09:00&insurance=no`,
    authUser: patientUser,
    api: {
      'GET /api/specialties': {
        body: [{ id: 1, name: 'Tiêu hóa', price: 150000, scope: [], doctors: [] }],
      },
      'GET /api/specialties/1/doctors': {
        body: [{ id: 3, fullName: 'Trịnh Minh Khôi', title: 'BS.', room: '101', floor: '1' }],
      },
      'GET /api/doctors/3/slots': {
        body: [{ timeSlot: '09:00', state: 'AVAILABLE', remaining: 10 }],
      },
      'GET /api/me/profile': {
        body: {
          profile: {
            fullName: 'Nguyễn Văn An',
            email: patientUser.email,
            phone: '0901234567',
            dateOfBirth: '2000-01-01',
            gender: 'MALE',
            patientCode: 'BN000001',
            allergyStatus: 'NONE',
            allergyNote: null,
          },
        },
      },
      'POST /api/appointments': { status: 201, body: { id: 9 } },
    },
  });

  await view.user.type(
    await screen.findByRole('textbox', { name: 'Lý do thăm khám' }),
    '  Đau bụng hai ngày nay ',
  );
  await view.user.click(screen.getByRole('checkbox'));
  const next = screen.getByRole('button', { name: 'Tiếp tục xác nhận' });
  await waitFor(() => expect(next).toBeEnabled());
  await view.user.click(next);
  await view.user.click(await screen.findByRole('button', { name: /Xác nhận & đặt lịch/ }));

  await waitFor(() =>
    expect(requestBodies(view.fetchMock, 'POST /api/appointments')).toMatchObject([
      { reason: 'Đau bụng hai ngày nay' },
    ]),
  );
});

const doctorUser = { id: 2, email: 'bs@serelle.test', role: 'DOCTOR' } as User;
const detail: DoctorAppointmentDetail = {
  id: 12,
  ticketNumber: 1,
  date: '2026-12-28',
  timeSlot: '09:00',
  visitStatus: 'ARRIVED',
  hasInsurance: false,
  reason: 'Đau đầu kéo dài',
  patient: {
    id: 5,
    fullName: 'Nguyễn Văn An',
    patientCode: 'BN000001',
    gender: 'MALE',
    dateOfBirth: '2000-01-01',
    phone: '0901234567',
    allergyStatus: 'NONE',
    allergyNote: null,
  },
  previousVisit: null,
};

it('màn nhập kết quả hiện lý do thăm khám của người bệnh', async () => {
  renderWithProviders(<DoctorExamResultPage />, {
    route: '/bac-si/nhap-ket-qua/12',
    path: '/bac-si/nhap-ket-qua/:id',
    authUser: doctorUser,
    api: {
      'GET /api/doctor/appointments/12': { body: detail },
      'GET /api/doctor/appointments/12/exam-result': {
        body: {
          appointmentId: 12,
          resultText: '',
          labResults: null,
          followUpDate: null,
          prescription: [],
          images: [],
          createdAt: null,
          updatedAt: null,
        },
      },
    },
  });

  expect(await screen.findByText('Đau đầu kéo dài')).toBeInTheDocument();
});

it('bảng chi tiết lượt khám trong ngày hiện lý do thăm khám', async () => {
  renderWithProviders(<DoctorDayPage />, {
    route: '/bac-si/lich-hen',
    authUser: doctorUser,
    api: {
      'GET /api/doctor/appointments': {
        body: {
          date: detail.date,
          counts: { WAITING: 0, ARRIVED: 1, IN_PROGRESS: 0, COMPLETED: 0, NO_SHOW: 0 },
          slots: [
            {
              timeSlot: '09:00',
              booked: 1,
              capacity: 15,
              appointments: [
                {
                  id: 12,
                  ticketNumber: 1,
                  patient: { ...detail.patient, birthYear: 2000 },
                  hasInsurance: false,
                  visitStatus: 'ARRIVED',
                },
              ],
            },
          ],
        },
      },
      'GET /api/doctor/appointments/12': { body: detail },
    },
  });

  expect(await screen.findByText('Đau đầu kéo dài')).toBeInTheDocument();
});
