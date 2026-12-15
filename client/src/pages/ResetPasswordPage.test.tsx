import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { requestBodies } from '../test/mockApi';
import { renderWithProviders } from '../test/render';
import { ResetPasswordPage } from './AccountSetupPage';

describe('Đặt lại mật khẩu demo', () => {
  it('hiện trạng thái gửi và đưa về đăng nhập qua thông báo thành công', async () => {
    const route = 'POST /api/auth/reset-password';
    let completeRequest: () => void = () => {};
    const { user, fetchMock } = renderWithProviders(<ResetPasswordPage />, {
      route: '/quen-mat-khau',
      api: {
        [route]: () =>
          new Promise((resolve) => {
            completeRequest = () => resolve({ body: { message: 'Đã cập nhật mật khẩu' } });
          }),
      },
    });

    await user.type(screen.getByLabelText('Email'), 'fixture@serelle.test');
    await user.type(screen.getByLabelText('Mật khẩu mới', { exact: true }), 'new-test-password');
    await user.type(screen.getByLabelText('Nhập lại mật khẩu mới'), 'new-test-password');
    await user.click(screen.getByRole('button', { name: 'Cập nhật mật khẩu' }));
    expect(screen.getByRole('button', { name: 'Đang xử lý...' })).toBeDisabled();

    completeRequest();
    expect(await screen.findByText('Đã cập nhật mật khẩu')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));
    expect(await screen.findByTestId('location')).toHaveTextContent('/dang-nhap');
    expect(requestBodies(fetchMock, route)).toEqual([
      { email: 'fixture@serelle.test', newPassword: 'new-test-password' },
    ]);
  });
});
