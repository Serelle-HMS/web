import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../test/render';
import { Footer } from './Footer';

function footerLinks() {
  const nav = screen.getByRole('navigation', { name: 'Liên kết chân trang' });
  return Array.from(nav.querySelectorAll('a')).map((a) => [a.textContent, a.getAttribute('href')]);
}

describe('client/src/components/Footer.tsx', () => {
  it('hiện thông tin liên hệ, giờ làm việc và dòng đồ án', () => {
    renderWithProviders(<Footer />);

    expect(screen.getByRole('contentinfo')).toHaveTextContent(
      'Khu phố 34, Phường Linh Xuân, TP. Hồ Chí Minh',
    );
    expect(screen.getByRole('contentinfo')).toHaveTextContent(
      'Thứ 2 – Thứ 6, 07:00–11:00 và 13:00–17:00',
    );
    expect(screen.getByRole('contentinfo')).toHaveTextContent('hotro@serelle.vn');
    expect(screen.getByRole('contentinfo')).toHaveTextContent(
      '© 2026 SERELLE · Đồ án môn SE347, Trường Đại học Công nghệ Thông tin',
    );
  });

  it('có tiêu đề lớn, nút đặt lịch và nằm trên chữ SERELLE', () => {
    const { container } = renderWithProviders(<Footer />);

    const heading = screen.getByRole('heading', {
      name: 'Chăm sóc sức khỏe, bắt đầu từ sự lắng nghe',
    });
    expect(screen.getByRole('link', { name: 'Đặt lịch khám' })).toHaveAttribute(
      'href',
      '/dat-lich/chuyen-khoa',
    );
    const wordmark = container.querySelector('svg.site-footer__wordmark')!;
    expect(
      heading.compareDocumentPosition(wordmark) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      screen
        .getByText('Đồ án môn SE347, Trường Đại học Công nghệ Thông tin', { exact: false })
        .compareDocumentPosition(wordmark) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('có các liên kết điều hướng đúng đường dẫn', () => {
    renderWithProviders(<Footer />);

    expect(footerLinks()).toEqual([
      ['Hướng dẫn đặt lịch', '/huong-dan-dat-lich'],
      ['Bài viết sức khỏe', '/bai-viet'],
      ['Về chúng tôi', '/ve-chung-toi'],
      ['hotro@serelle.vn', 'mailto:hotro@serelle.vn'],
    ]);
  });

  it('không mời bác sĩ đặt lịch khám', async () => {
    renderWithProviders(<Footer />, {
      authUser: {
        id: 2,
        email: 'bacsi@serelle.test',
        role: 'DOCTOR',
        fullName: 'Bác sĩ Thử',
        avatarUrl: null,
        hasProfile: true,
      },
    });

    await waitFor(() =>
      expect(screen.queryByRole('link', { name: 'Đặt lịch khám' })).not.toBeInTheDocument(),
    );
  });

  it('chữ SERELLE khổng lồ và chim bói cá chỉ là trang trí', () => {
    const { container } = renderWithProviders(<Footer />);

    expect(container.querySelector('svg.site-footer__wordmark')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    const imgs = Array.from(container.querySelectorAll('img'));
    expect(imgs).toHaveLength(1);
    expect(imgs[0]).toHaveAttribute('src', '/images/illustrations/chim-boi-ca-dau.png');
    expect(imgs[0]).toHaveAttribute('alt', '');
    expect(imgs[0]).toHaveAttribute('aria-hidden', 'true');
  });
});
