import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../test/render';
import { HomePage } from './HomePage';

describe('Trang chủ', () => {
  it('giữ ảnh dự phòng và đưa khách đến form đặt lịch từ nút đặt lịch', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: true,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    const { user, container } = renderWithProviders(<HomePage />);

    expect(container.querySelector('img[src="/images/hero-poster.png"]')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Xem cách đặt lịch' })).toHaveAttribute(
      'href',
      '/huong-dan-dat-lich',
    );
    await user.click(screen.getByRole('button', { name: 'Đặt lịch khám' }));
    expect(await screen.findByTestId('location')).toHaveTextContent('/dat-lich/chuyen-khoa');
  });
});
