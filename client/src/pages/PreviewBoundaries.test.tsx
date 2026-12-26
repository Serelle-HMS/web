import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../test/render';
import { BookingPreparationPage } from './BookingPreparationPage';
import { ResetPasswordPage } from './ResetPasswordPage';

describe('Các màn preview khi tắt mock', () => {
  it('đưa người dùng tới hỗ trợ tài khoản', () => {
    renderWithProviders(<ResetPasswordPage />, { route: '/quen-mat-khau' });

    expect(screen.getByRole('link', { name: 'Gửi email hỗ trợ' })).toHaveAttribute(
      'href',
      expect.stringMatching(/^mailto:/),
    );
    expect(screen.queryByLabelText('Mật khẩu mới')).toBeNull();
  });

  it('đưa người dùng về lịch hẹn mà không tạo nháp trên thiết bị', () => {
    const writeDraft = vi.spyOn(Storage.prototype, 'setItem');
    renderWithProviders(<BookingPreparationPage />, {
      path: '/phieu-kham/:id/chuan-bi',
      route: '/phieu-kham/42/chuan-bi',
    });

    expect(screen.getByRole('link', { name: 'Về lịch hẹn' })).toHaveAttribute('href', '/lich-hen');
    expect(screen.queryByRole('button', { name: 'Lưu nháp' })).toBeNull();
    expect(writeDraft).not.toHaveBeenCalled();
  });
});
