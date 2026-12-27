import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { User } from '../api/types';
import { FEATURES } from '../lib/features';
import { renderWithProviders } from '../test/render';
import { Header } from './Header';

const patient: User = {
  id: 1,
  email: 'benhnhan@serelle.test',
  role: 'PATIENT',
  fullName: 'Nguyễn Thị Hoa',
  avatarUrl: null,
  hasProfile: true,
};

// Mục "Gói khám" chỉ hiện khi chức năng gói khám được bật (xem lib/features.ts).
const PUBLIC_LINKS = [
  '/chuyen-khoa',
  '/doi-ngu-bac-si',
  '/huong-dan-dat-lich',
  ...(FEATURES.healthPackages ? ['/goi-kham'] : []),
  '/bai-viet',
];

describe('client/src/components/Header.tsx', () => {
  it('khách có một lối đăng nhập và các mục điều hướng công khai', async () => {
    renderWithProviders(<Header />, { route: '/' });
    const nav = await screen.findByRole('navigation', { name: 'Điều hướng chính' });
    expect(Array.from(nav.querySelectorAll('a'), (a) => a.getAttribute('href'))).toEqual(
      PUBLIC_LINKS,
    );
    expect(await screen.findByRole('link', { name: 'Đăng nhập' })).toHaveAttribute(
      'href',
      '/dang-nhap',
    );
    expect(document.querySelectorAll('a[href="/dang-nhap"]')).toHaveLength(1);
  });

  it('bệnh nhân giữ menu công khai và có lịch hẹn, lịch sử khám, hồ sơ', async () => {
    const { user } = renderWithProviders(<Header unreadCount={2} />, {
      route: '/lich-hen',
      authUser: patient,
    });
    expect(await screen.findByText('Nguyễn Thị Hoa')).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'Điều hướng chính' });
    expect(Array.from(nav.querySelectorAll('a'), (a) => a.getAttribute('href'))).toEqual(
      PUBLIC_LINKS,
    );
    expect(screen.getByRole('link', { name: 'Thông báo' })).toHaveTextContent('2');
    expect(screen.queryByRole('link', { name: 'Đăng nhập' })).not.toBeInTheDocument();
    const trigger = screen.getByRole('button', { name: 'Menu tài khoản' });
    await user.click(trigger);
    expect(screen.getByRole('link', { name: 'Lịch hẹn' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Hồ sơ cá nhân' })).toHaveAttribute('href', '/ho-so');
    expect(screen.getByRole('link', { name: 'Kết quả & đơn thuốc' })).toHaveAttribute(
      'href',
      '/ket-qua-kham',
    );
    expect(screen.getByRole('button', { name: 'Đăng xuất' })).toBeEnabled();
    await user.keyboard('{Escape}');
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('đánh dấu mục đang xem ở trang chi tiết và phiếu khám', async () => {
    const { unmount } = renderWithProviders(<Header />, { route: '/bai-viet/chi-tiet' });
    expect(await screen.findByRole('link', { name: 'Góc sức khỏe' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    unmount();
    const { user } = renderWithProviders(<Header />, { route: '/phieu-kham/1', authUser: patient });
    await user.click(await screen.findByRole('button', { name: 'Menu tài khoản' }));
    expect(screen.getByRole('link', { name: 'Lịch hẹn' })).toHaveAttribute(
      'aria-current',
      'location',
    );
  });

  it('hiện Lịch hẹn trong menu tài khoản khi bệnh nhân đã đăng nhập', async () => {
    const { user } = renderWithProviders(<Header />, { route: '/', authUser: patient });
    await user.click(await screen.findByRole('button', { name: 'Menu tài khoản' }));
    expect(screen.getByRole('link', { name: 'Lịch hẹn' })).toHaveAttribute('href', '/lich-hen');
    expect(screen.queryByRole('link', { name: 'Đăng nhập' })).not.toBeInTheDocument();
  });

  it('hiện 99+ khi có hơn 99 thông báo và ẩn số khi đang ở trang Thông báo', async () => {
    const { unmount } = renderWithProviders(<Header unreadCount={120} />, {
      route: '/',
      authUser: patient,
    });
    expect(await screen.findByRole('link', { name: 'Thông báo' })).toHaveTextContent('99+');
    unmount();

    renderWithProviders(<Header unreadCount={5} />, { route: '/thong-bao', authUser: patient });
    const bell = await screen.findByRole('link', { name: 'Thông báo' });
    expect(bell).toHaveAttribute('aria-current', 'page');
    expect(bell).not.toHaveTextContent('5');
  });
});
