import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Profile, User } from '../api/types';
import { apiError, requestBodies } from '../test/mockApi';
import { renderWithProviders } from '../test/render';
import { ProfilePage } from './ProfilePage';

const user: User = {
  id: 1,
  email: 'patient@example.com',
  role: 'PATIENT',
  fullName: null,
  avatarUrl: null,
  hasProfile: false,
};
const profile: Profile = {
  patientCode: 'BN000001',
  email: user.email,
  fullName: 'Nguyễn An',
  dateOfBirth: '1990-01-01',
  gender: 'FEMALE',
  phone: '0912345678',
  provinceCode: '79',
  provinceName: 'Hồ Chí Minh',
  ward: 'Phường 1',
  street: '1 Nguyễn Huệ',
  allergyStatus: 'NONE',
  allergyNote: null,
};
const provinces = [{ code: '79', name: 'Hồ Chí Minh' }];

describe('ProfilePage', () => {
  it('validates fields and creates a profile with the server response shape', async () => {
    const { user: actor, fetchMock } = renderWithProviders(<ProfilePage />, {
      route: '/ho-so',
      authUser: user,
      api: {
        'GET /api/me/profile': { body: { profile: null } },
        'GET /api/locations/provinces': { body: provinces },
        'PUT /api/me/profile': { body: { profile } },
      },
    });
    await actor.click(await screen.findByRole('button', { name: 'Lưu hồ sơ' }));
    expect(await screen.findByText('Vui lòng nhập họ và tên.')).toBeInTheDocument();
    await actor.type(screen.getByLabelText(/Họ và tên/), profile.fullName);
    await actor.type(screen.getByLabelText(/Ngày sinh/), profile.dateOfBirth);
    await actor.selectOptions(screen.getByLabelText(/Giới tính/), profile.gender);
    await actor.type(screen.getByLabelText(/Số điện thoại/), profile.phone);
    await actor.selectOptions(screen.getByLabelText(/Tỉnh \/ Thành phố/), profile.provinceCode);
    await actor.type(screen.getByLabelText(/Phường \/ Xã/), profile.ward);
    await actor.type(screen.getByLabelText(/Số nhà và tên đường/), profile.street);
    await actor.click(screen.getByLabelText('Tôi có dị ứng'));
    await actor.click(screen.getByRole('button', { name: 'Lưu hồ sơ' }));
    expect(screen.getByText('Vui lòng nhập thông tin dị ứng.')).toBeInTheDocument();
    await actor.click(screen.getByLabelText('Tôi không có dị ứng'));
    await actor.click(screen.getByRole('button', { name: 'Lưu hồ sơ' }));
    expect(await screen.findByText('Đã lưu hồ sơ')).toBeInTheDocument();
    expect(requestBodies(fetchMock, 'PUT /api/me/profile')).toEqual([
      expect.objectContaining({
        fullName: profile.fullName,
        allergyStatus: 'NONE',
        allergyNote: null,
      }),
    ]);
    await waitFor(() => expect(screen.getByLabelText('Mã người bệnh')).toHaveValue('BN000001'));
  });

  it('shows existing profile and reports a loading failure', async () => {
    const { unmount } = renderWithProviders(<ProfilePage />, {
      route: '/ho-so',
      authUser: user,
      api: {
        'GET /api/me/profile': { body: { profile } },
        'GET /api/locations/provinces': { body: provinces },
      },
    });
    expect(await screen.findByDisplayValue(profile.fullName)).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('readonly');
    unmount();
    renderWithProviders(<ProfilePage />, {
      route: '/ho-so',
      authUser: user,
      api: {
        'GET /api/me/profile': { status: 500 },
        'GET /api/locations/provinces': { body: provinces },
      },
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('Đã xảy ra lỗi');
    expect(screen.getByRole('button', { name: 'Thử lại' })).toBeInTheDocument();
  });

  it('returns to booking after saving and updates the authenticated user', async () => {
    const { user: actor, queryClient } = renderWithProviders(<ProfilePage />, {
      route: '/ho-so',
      state: { returnTo: '/dat-lich/xac-nhan?doctorId=5&date=2026-12-30' },
      authUser: user,
      api: {
        'GET /api/me/profile': { body: { profile } },
        'GET /api/locations/provinces': { body: provinces },
        'PUT /api/me/profile': { body: { profile } },
      },
    });
    await actor.click(await screen.findByRole('button', { name: 'Lưu và quay lại đặt khám' }));
    expect(await screen.findByTestId('location')).toHaveTextContent('/dat-lich/xac-nhan');
    expect(screen.getByTestId('location-search')).toHaveTextContent('?doctorId=5&date=2026-12-30');
    expect(queryClient.getQueryData(['auth', 'me'])).toMatchObject({
      hasProfile: true,
      fullName: profile.fullName,
    });
  });

  it('shows server field errors without leaving the form', async () => {
    const { user: actor } = renderWithProviders(<ProfilePage />, {
      route: '/ho-so',
      authUser: user,
      api: {
        'GET /api/me/profile': { body: { profile } },
        'GET /api/locations/provinces': { body: provinces },
        'PUT /api/me/profile': apiError(400, 'VALIDATION_ERROR', undefined, {
          phone: 'Số điện thoại không hợp lệ.',
        }),
      },
    });
    await actor.click(await screen.findByRole('button', { name: 'Lưu hồ sơ' }));
    expect(await screen.findByText('Số điện thoại không hợp lệ.')).toBeInTheDocument();
    expect(screen.getByLabelText(/Số điện thoại/)).toHaveAttribute('aria-invalid', 'true');
  });
  it('prevents editing or leaving while the profile is being saved', async () => {
    let finish: (() => void) | undefined;
    const { user: actor } = renderWithProviders(<ProfilePage />, {
      route: '/ho-so',
      authUser: user,
      api: {
        'GET /api/me/profile': { body: { profile } },
        'GET /api/locations/provinces': { body: provinces },
        'PUT /api/me/profile': () =>
          new Promise((resolve) => {
            finish = () => resolve({ body: { profile } });
          }),
      },
    });
    await actor.click(await screen.findByRole('button', { name: 'Lưu hồ sơ' }));
    expect(screen.getByLabelText(/Họ và tên/)).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Hủy thay đổi' })).toBeDisabled();
    finish?.();
    expect(await screen.findByText('Đã lưu hồ sơ')).toBeInTheDocument();
    expect(screen.getByLabelText(/Họ và tên/)).toBeEnabled();
  });
});
