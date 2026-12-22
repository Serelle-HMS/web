import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { DoctorPrescriptionsResponse, User } from '../api/types';
import { renderWithProviders } from '../test/render';
import { DoctorPrescriptionsPage } from './DoctorPrescriptionsPage';

const doctor: User = {
  id: 2,
  email: 'doctor@example.com',
  role: 'DOCTOR',
  fullName: 'Bác sĩ An',
  avatarUrl: null,
  hasProfile: true,
};
const response: DoctorPrescriptionsResponse = {
  page: 1,
  pageSize: 10,
  total: 2,
  counts: { all: 2, allergy: 1 },
  items: [
    {
      appointmentId: 1,
      date: '2026-12-01',
      patient: {
        id: 5,
        fullName: 'Nguyễn An',
        patientCode: 'BN000005',
        allergyStatus: 'HAS',
        allergyNote: 'Penicillin',
      },
      summary: 'Viêm họng',
      medications: [{ name: 'Thuốc A', dosage: '1 viên', instructions: 'Sau ăn' }],
    },
    {
      appointmentId: 2,
      date: '2026-12-02',
      patient: {
        id: 6,
        fullName: 'Trần Bình',
        patientCode: 'BN000006',
        allergyStatus: 'NONE',
        allergyNote: null,
      },
      summary: 'Cảm cúm',
      medications: [{ name: 'Thuốc B', dosage: '2 viên', instructions: 'Buổi sáng' }],
    },
  ],
};

describe('DoctorPrescriptionsPage', () => {
  it('shows the selected prescription and opens the correct patient record', async () => {
    const { user } = renderWithProviders(<DoctorPrescriptionsPage />, {
      route: '/bac-si/don-thuoc',
      authUser: doctor,
      api: { 'GET /api/doctor/prescriptions': { body: response } },
    });
    const panel = await screen.findByRole('complementary', { name: 'Chi tiết đơn thuốc' });
    expect(within(panel).getByText('Penicillin')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Trần Bình' }));
    expect(within(panel).getByText('Thuốc B')).toBeInTheDocument();
    expect(within(panel).getByRole('link', { name: 'Mở hồ sơ bệnh nhân' })).toHaveAttribute(
      'href',
      '/bac-si/benh-nhan/6',
    );
    await user.click(screen.getByRole('button', { name: 'Bệnh nhân có dị ứng (1)' }));
    expect(screen.getByRole('button', { name: 'Bệnh nhân có dị ứng (1)' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
  it('hides the previous prescription while a new filter is loading', async () => {
    let finish: (() => void) | undefined;
    const { user } = renderWithProviders(<DoctorPrescriptionsPage />, {
      route: '/bac-si/don-thuoc',
      authUser: doctor,
      api: {
        'GET /api/doctor/prescriptions': ({ url }) =>
          new URL(url, 'http://localhost').searchParams.get('filter') === 'ALLERGY'
            ? new Promise((resolve) => {
                finish = () => resolve({ body: { ...response, items: [], total: 0 } });
              })
            : { body: response },
      },
    });
    expect(
      await screen.findByRole('complementary', { name: 'Chi tiết đơn thuốc' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Bệnh nhân có dị ứng (1)' }));
    expect(screen.getByRole('status')).toHaveTextContent('Đang tải đơn thuốc');
    expect(
      screen.queryByRole('complementary', { name: 'Chi tiết đơn thuốc' }),
    ).not.toBeInTheDocument();
    finish?.();
    expect(
      await screen.findByRole('heading', { name: 'Không tìm thấy đơn thuốc' }),
    ).toBeInTheDocument();
  });
});
