import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { User } from '../api/types';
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

describe('client/src/components/Header.tsx', () => {
  it('khách chưa đăng nhập thấy 2 mục điều hướng, nút Đăng nhập và Đặt lịch khám cùng dẫn tới /dang-nhap', async () => {
    renderWithProviders(<Header />, { route: '/' });

    const nav = await screen.findByRole('navigation', { name: 'Điều hướng chính' });
    expect(nav.querySelectorAll('a')).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'Hướng dẫn đặt lịch' })).toHaveAttribute(
      'href',
      '/huong-dan-dat-lich',
    );
    expect(screen.getByRole('link', { name: 'Bài viết sức khỏe' })).toHaveAttribute(
      'href',
      '/bai-viet',
    );
    expect(screen.getByRole('link', { name: 'Đăng nhập' })).toHaveAttribute('href', '/dang-nhap');
    expect(screen.getByRole('link', { name: 'Đặt lịch khám' })).toHaveAttribute(
      'href',
      '/dang-nhap',
    );
  });

  it('bệnh nhân thấy 5 mục điều hướng, chuông thông báo kèm số chưa đọc và tên tài khoản', async () => {
    renderWithProviders(<Header unreadCount={2} />, { route: '/', authUser: patient });

    const nav = await screen.findByRole('navigation', { name: 'Điều hướng chính' });
    expect(await screen.findByText('Nguyễn Thị Hoa')).toBeInTheDocument();
    expect(nav.querySelectorAll('a')).toHaveLength(5);
    expect(screen.getByRole('link', { name: 'Lịch hẹn' })).toHaveAttribute('href', '/lich-hen');
    expect(screen.getByRole('link', { name: 'Thông báo' })).toHaveTextContent('2');
    expect(screen.queryByRole('link', { name: 'Đăng nhập' })).not.toBeInTheDocument();
  });

  it('đồng bộ active theo hash trên homepage và route trên trang nội dung', async () => {
    const { unmount } = renderWithProviders(<Header home />, {
      route: '/#doi-ngu-bac-si',
      path: '/',
    });
    expect(screen.getByRole('link', { name: 'Bác sĩ' })).toHaveAttribute(
      'aria-current',
      'location',
    );
    expect(screen.getByRole('link', { name: 'Chuyên khoa' })).not.toHaveAttribute('aria-current');
    unmount();

    renderWithProviders(<Header />, { route: '/bai-viet/chi-tiet' });
    expect(await screen.findByRole('link', { name: 'Góc sức khỏe' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('hiện Lịch hẹn trong header homepage khi bệnh nhân đã đăng nhập', async () => {
    renderWithProviders(<Header home />, { route: '/', authUser: patient });
    expect(await screen.findByRole('link', { name: 'Lịch hẹn' })).toHaveAttribute(
      'href',
      '/lich-hen',
    );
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
