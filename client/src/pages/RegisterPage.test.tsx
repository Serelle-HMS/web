import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { apiError, requestBodies } from '../test/mockApi';
import { renderWithProviders } from '../test/render';
import { RegisterPage } from './AccountSetupPage';

describe('Đăng ký bệnh nhân', () => {
  it('chặn mật khẩu nhập lại sai và gửi đúng dữ liệu sau khi sửa', async () => {
    const route = 'POST /api/auth/register';
    const { user, fetchMock } = renderWithProviders(<RegisterPage />, {
      route: '/dang-ky',
      api: {
        [route]: {
          status: 201,
          body: {
            user: {
              id: 22,
              email: 'fixture@serelle.test',
              role: 'PATIENT',
              hasProfile: false,
            },
          },
        },
      },
    });

    await user.type(screen.getByLabelText('Email'), 'fixture@serelle.test');
    await user.type(screen.getByLabelText('Mật khẩu', { exact: true }), 'test-password');
    const confirmation = screen.getByLabelText('Nhập lại mật khẩu');
    await user.type(confirmation, 'different-password');
    await user.click(screen.getByRole('button', { name: 'Đăng ký' }));
    expect(screen.getByText('Mật khẩu nhập lại không khớp.')).toBeInTheDocument();
    expect(requestBodies(fetchMock, route)).toEqual([]);

    await user.clear(confirmation);
    await user.type(confirmation, 'test-password');
    await user.click(screen.getByRole('button', { name: 'Đăng ký' }));
    expect(await screen.findByTestId('location')).toHaveTextContent('/ho-so');
    expect(requestBodies(fetchMock, route)).toEqual([
      { email: 'fixture@serelle.test', password: 'test-password' },
    ]);
  });

  it('gắn thông báo email đã dùng vào ô Email', async () => {
    const { user } = renderWithProviders(<RegisterPage />, {
      api: { 'POST /api/auth/register': apiError(409, 'EMAIL_TAKEN') },
    });
    const email = screen.getByLabelText('Email');
    await user.type(email, 'fixture@serelle.test');
    await user.type(screen.getByLabelText('Mật khẩu', { exact: true }), 'test-password');
    await user.type(screen.getByLabelText('Nhập lại mật khẩu'), 'test-password');
    await user.click(screen.getByRole('button', { name: 'Đăng ký' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(email).toHaveAttribute('aria-invalid', 'true');
  });
});
