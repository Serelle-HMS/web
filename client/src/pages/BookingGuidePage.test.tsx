import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../test/render';
import { BookingGuidePage } from './BookingGuidePage';

describe('Hướng dẫn đặt lịch', () => {
  it('hiện đủ bốn bước và nút mở form đặt lịch cho khách', () => {
    renderWithProviders(<BookingGuidePage />, { route: '/huong-dan-dat-lich' });

    expect(within(screen.getByRole('list')).getAllByRole('listitem')).toHaveLength(4);
    expect(screen.getByRole('heading', { name: 'Giờ tiếp nhận ngoại trú' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Đặt lịch khám ngay' })).toHaveAttribute(
      'href',
      '/dat-lich/chuyen-khoa',
    );
  });

  it('đưa bệnh nhân đã đăng nhập vào bước chọn chuyên khoa', async () => {
    const { user } = renderWithProviders(<BookingGuidePage />, {
      route: '/huong-dan-dat-lich',
      authUser: {
        id: 21,
        email: 'fixture@serelle.test',
        role: 'PATIENT',
        fullName: 'Nguyễn Văn An',
        avatarUrl: null,
        hasProfile: true,
      },
    });

    const target = await screen.findByRole('link', { name: 'Đặt lịch khám ngay' });
    await waitFor(() => expect(target).toHaveAttribute('href', '/dat-lich/chuyen-khoa'));
    await user.click(target);
    expect(await screen.findByTestId('location')).toHaveTextContent('/dat-lich/chuyen-khoa');
  });
});
