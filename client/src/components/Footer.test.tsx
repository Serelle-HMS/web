import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../test/render';
import { Footer } from './Footer';

describe('client/src/components/Footer.tsx', () => {
  it('hiện thông tin liên hệ, giờ làm việc và dòng đồ án theo Figma', () => {
    renderWithProviders(<Footer />);

    expect(screen.getByText('© 2026 SERELLE')).toBeInTheDocument();
    expect(screen.getByText('Khu phố 34, Phường Linh Xuân, TP. Hồ Chí Minh')).toBeInTheDocument();
    expect(screen.getByText('hotro@serelle.vn')).toBeInTheDocument();
    expect(screen.getByText('Thứ 2 – Thứ 6, 07:00–11:00 và 13:00–17:00')).toBeInTheDocument();
    expect(screen.getByText('Đồ án môn SE347')).toBeInTheDocument();
    expect(screen.getByText('Trường Đại học Công nghệ Thông tin')).toBeInTheDocument();
  });

  it('có 3 liên kết điều hướng đúng đường dẫn', () => {
    renderWithProviders(<Footer />);

    const nav = screen.getByRole('navigation', { name: 'Liên kết chân trang' });
    const links = Array.from(nav.querySelectorAll('a')).map((a) => [
      a.textContent,
      a.getAttribute('href'),
    ]);
    expect(links).toEqual([
      ['Đặt lịch khám', '/dat-lich/chuyen-khoa'],
      ['Hướng dẫn đặt lịch', '/huong-dan-dat-lich'],
      ['Bài viết sức khỏe', '/bai-viet'],
    ]);
  });

  it('chữ SERELLE khổng lồ và chim bói cá chỉ là trang trí, không còn tranh hàng cây', () => {
    const { container } = renderWithProviders(<Footer />);

    const imgs = Array.from(container.querySelectorAll('img'));
    expect(imgs).toHaveLength(1);
    expect(imgs[0]).toHaveAttribute('src', '/images/illustrations/chim-boi-ca-dau.png');
    expect(imgs[0]).toHaveAttribute('alt', '');
    expect(imgs[0]).toHaveAttribute('aria-hidden', 'true');

    const wordmark = container.querySelector('span[aria-hidden="true"]');
    expect(wordmark).toHaveTextContent('SERELLE');
    expect(wordmark).toHaveClass('text-mist');
  });
});
