import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { PublicOrPatientLayout } from './Layouts';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { User } from '../api/types';
import { apiError, requestBodies } from '../test/mockApi';
import { renderWithProviders } from '../test/render';
import { LoginPage } from './LoginPage';

describe('client/src/pages/LoginPage.tsx', () => {
  it('giữ chuyên khoa và bác sĩ đã chọn qua màn đăng nhập', async () => {
    const from = { pathname: '/dat-lich/bac-si', search: '?specialtyId=1&doctorId=1011' };
    function Destination() {
      const { pathname, search } = useLocation();
      return <output>{pathname + search}</output>;
    }
    const { user } = renderWithProviders(
      <Routes>
        <Route
          path="/"
          element={
            <Link to="/dang-nhap" state={{ from }}>
              Chọn lịch
            </Link>
          }
        />
        <Route element={<PublicOrPatientLayout auth />}>
          <Route path="/dang-nhap" element={<LoginPage />} />
        </Route>
        <Route path="*" element={<Destination />} />
      </Routes>,
      {
        path: '/*',
        api: {
          'POST /api/auth/login': {
            body: {
              user: {
                id: 20,
                role: 'PATIENT',
                email: 'bn@example.org',
                fullName: null,
                avatarUrl: null,
                hasProfile: true,
              },
            },
          },
        },
      },
    );
    await user.click(screen.getByText('Chọn lịch'));
    await user.type(await screen.findByLabelText(/^Email/), 'bn@example.org');
    await user.type(screen.getByLabelText(/^Mật khẩu/), 'serelle123');
    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));
    expect(await screen.findByText(from.pathname + from.search)).toBeInTheDocument();
  });

  it('hiện thông báo lỗi mặc định khi API trả 401 INVALID_CREDENTIALS không kèm message', async () => {
    const { user } = renderWithProviders(<LoginPage />, {
      route: '/dang-nhap',
      api: {
        'POST /api/auth/login': apiError(401, 'INVALID_CREDENTIALS'),
      },
    });

    await user.type(screen.getByLabelText(/^Email/), 'benhnhan@serelle.test');
    await user.type(screen.getByLabelText(/^Mật khẩu/), 'sai-mat-khau');
    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));

    expect(await screen.findByText('Email hoặc mật khẩu không đúng.')).toBeInTheDocument();
  });

  it('hiện lỗi chi tiết dưới ô Email khi API trả 400 VALIDATION_ERROR có fields.email', async () => {
    const { user } = renderWithProviders(<LoginPage />, {
      route: '/dang-nhap',
      api: {
        'POST /api/auth/login': apiError(400, 'VALIDATION_ERROR', undefined, {
          email: 'Email không đúng định dạng.',
        }),
      },
    });

    const emailInput = screen.getByLabelText(/^Email/);
    await user.type(emailInput, 'khong-hop-le');
    await user.type(screen.getByLabelText(/^Mật khẩu/), 'serelle123');
    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));

    const fieldError = await screen.findByText('Email không đúng định dạng.');
    expect(fieldError).toBeInTheDocument();
    expect(emailInput).toHaveAttribute('aria-invalid', 'true');
    expect(emailInput.closest('div')?.parentElement).toContainElement(fieldError);
  });

  it('chuyển tới /bac-si/lich-hen và hiện thông báo khi bác sĩ đăng nhập thành công', async () => {
    const doctorUser: User = {
      id: 10,
      email: 'bs.minh@serelle.test',
      role: 'DOCTOR',
      fullName: 'Trần Văn Minh',
      avatarUrl: null,
      hasProfile: true,
    };

    const { user } = renderWithProviders(<LoginPage />, {
      route: '/dang-nhap',
      api: {
        'POST /api/auth/login': { status: 200, body: { user: doctorUser } },
      },
    });

    await user.type(screen.getByLabelText(/^Email/), doctorUser.email);
    await user.type(screen.getByLabelText(/^Mật khẩu/), 'serelle123');
    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));

    expect(await screen.findByTestId('location')).toHaveTextContent('/bac-si/lich-hen');
    expect(screen.getByText('Đăng nhập thành công')).toBeInTheDocument();
  });

  it('chuyển tới /tong-quan khi bệnh nhân đăng nhập thành công', async () => {
    const patientUser: User = {
      id: 20,
      email: 'benhnhan@serelle.test',
      role: 'PATIENT',
      fullName: 'Nguyễn Thị Hoa',
      avatarUrl: null,
      hasProfile: true,
    };

    const { user } = renderWithProviders(<LoginPage />, {
      route: '/dang-nhap',
      api: {
        'POST /api/auth/login': { status: 200, body: { user: patientUser } },
      },
    });

    await user.type(screen.getByLabelText(/^Email/), patientUser.email);
    await user.type(screen.getByLabelText(/^Mật khẩu/), 'serelle123');
    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));

    expect(await screen.findByTestId('location')).toHaveTextContent('/tong-quan');
  });

  it('gửi đúng { email, password } đã nhập tới POST /api/auth/login', async () => {
    const patientUser: User = {
      id: 21,
      email: 'kiemtra@serelle.test',
      role: 'PATIENT',
      fullName: 'Lê Văn Nam',
      avatarUrl: null,
      hasProfile: true,
    };

    const { user, fetchMock } = renderWithProviders(<LoginPage />, {
      route: '/dang-nhap',
      api: {
        'POST /api/auth/login': { status: 200, body: { user: patientUser } },
      },
    });

    await user.type(screen.getByLabelText(/^Email/), 'kiemtra@serelle.test');
    await user.type(screen.getByLabelText(/^Mật khẩu/), 'matkhau123');
    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));

    await screen.findByTestId('location');
    expect(requestBodies(fetchMock, 'POST /api/auth/login')).toEqual([
      { email: 'kiemtra@serelle.test', password: 'matkhau123' },
    ]);
  });
});
