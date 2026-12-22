import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { DoctorPatientsResponse, User } from '../api/types';
import { renderWithProviders } from '../test/render';
import { DoctorPatientsPage } from './DoctorPatientsPage';

const doctor: User = {
  id: 2,
  email: 'doctor@example.com',
  role: 'DOCTOR',
  fullName: 'Bác sĩ An',
  avatarUrl: null,
  hasProfile: true,
};
const response: DoctorPatientsResponse = {
  counts: { all: 1, visitedThisWeek: 1, followUp: 0, allergy: 1, undeclared: 0 },
  items: [
    {
      id: 9,
      fullName: 'Nguyễn An',
      patientCode: 'BN000009',
      gender: 'FEMALE',
      age: 30,
      allergyStatus: 'HAS',
      allergyNote: 'Penicillin',
      lastVisitDate: '2026-12-01',
      lastSummary: 'Cảm cúm',
      followUpDate: null,
    },
  ],
  page: 1,
  pageSize: 10,
  total: 1,
};

describe('DoctorPatientsPage', () => {
  it('loads a search from the URL, filters patients and links to the record', async () => {
    const { user } = renderWithProviders(<DoctorPatientsPage />, {
      route: '/bac-si/benh-nhan?q=Nguyen',
      authUser: doctor,
      api: { 'GET /api/doctor/patients': { body: response } },
    });
    expect(await screen.findByRole('link', { name: 'Nguyễn An' })).toHaveAttribute(
      'href',
      '/bac-si/benh-nhan/9',
    );
    expect(screen.getByLabelText('Tìm bệnh nhân')).toHaveValue('Nguyen');
    expect(screen.getByText('Penicillin')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Có dị ứng (1)' }));
    expect(await screen.findByRole('button', { name: 'Có dị ứng (1)' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('clears a search with no results', async () => {
    const { user, fetchMock } = renderWithProviders(<DoctorPatientsPage />, {
      route: '/bac-si/benh-nhan?q=khongco',
      authUser: doctor,
      api: {
        'GET /api/doctor/patients': ({ url }) => ({
          body: new URL(url, 'http://localhost').searchParams.get('q')
            ? { ...response, items: [], total: 0 }
            : response,
        }),
      },
    });
    expect(
      await screen.findByRole('heading', { name: 'Không tìm thấy bệnh nhân' }),
    ).toBeInTheDocument();
    const buttons = screen.getAllByRole('button', { name: 'Xóa tìm kiếm' });
    await user.click(buttons[buttons.length - 1]);
    expect(await screen.findByRole('link', { name: 'Nguyễn An' })).toBeInTheDocument();
    expect(screen.getByLabelText('Tìm bệnh nhân')).toHaveValue('');
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('q='))).toBe(true);
  });
  it('hides results from the previous filter while the new data is loading', async () => {
    let finish: (() => void) | undefined;
    const { user } = renderWithProviders(<DoctorPatientsPage />, {
      route: '/bac-si/benh-nhan',
      authUser: doctor,
      api: {
        'GET /api/doctor/patients': ({ url }) =>
          new URL(url, 'http://localhost').searchParams.get('filter') === 'ALLERGY'
            ? new Promise((resolve) => {
                finish = () => resolve({ body: { ...response, items: [], total: 0 } });
              })
            : { body: response },
      },
    });
    expect(await screen.findByRole('link', { name: 'Nguyễn An' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Có dị ứng (1)' }));
    expect(screen.getByRole('status')).toHaveTextContent('Đang tải danh sách bệnh nhân');
    expect(screen.queryByRole('link', { name: 'Nguyễn An' })).not.toBeInTheDocument();
    finish?.();
    expect(await screen.findByRole('heading', { name: 'Chưa có bệnh nhân' })).toBeInTheDocument();
  });
  it('opens the patient record when a table cell is clicked', async () => {
    const { user } = renderWithProviders(<DoctorPatientsPage />, {
      route: '/bac-si/benh-nhan',
      authUser: doctor,
      api: { 'GET /api/doctor/patients': { body: response } },
    });
    await user.click(await screen.findByText('Cảm cúm'));
    expect(await screen.findByTestId('location')).toHaveTextContent('/bac-si/benh-nhan/9');
  });
});
