import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { User } from '../api/types';
import { renderWithProviders } from '../test/render';
import { Header } from './Header';

const mainNavLabels = ['Chuyên khoa', 'Đội ngũ bác sĩ', 'Hướng dẫn', 'Góc sức khỏe'];

describe('client/src/components/Header.tsx', () => {
  it('cuộn tới chuyên khoa và đội ngũ trên Trang chủ mà không đánh dấu mục hiện tại', async () => {
    const { user } = renderWithProviders(
      <>
        <Header />
        <section id="chuyen-khoa" />
        <section id="bac-si" />
      </>,
      { route: '/' },
    );

    const nav = within(screen.getByRole('navigation', { name: 'Điều hướng chính' }));
    expect(nav.getAllByRole('link').map((link) => link.textContent)).toEqual(mainNavLabels);
    for (const [id, name] of [
      ['chuyen-khoa', 'Chuyên khoa'],
      ['bac-si', 'Đội ngũ bác sĩ'],
    ]) {
      const scrollIntoView = vi.fn();
      Object.assign(document.getElementById(id)!, { scrollIntoView });
      const link = nav.getByRole('link', { name });
      expect(link).toHaveAttribute('href', '/#' + id);
      await user.click(link);
      expect(scrollIntoView).toHaveBeenCalledOnce();
      expect(link).not.toHaveAttribute('aria-current');
    }
    expect(screen.getByRole('link', { name: 'SERELLE' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Đăng nhập' })).toHaveAttribute('href', '/dang-nhap');
    expect(screen.queryByText(/^Đặt lịch (khám|ngay)$/)).not.toBeInTheDocument();
  });

  it('hiển thị Header dùng chung của landing page khi ở trang Hướng dẫn đặt lịch (không lặp CTA Đặt lịch khám)', () => {
    renderWithProviders(<Header />, { route: '/huong-dan-dat-lich' });

    expect(screen.getByRole('link', { name: 'Hướng dẫn' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Góc sức khỏe' })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('link', { name: 'Đăng nhập' })).toHaveAttribute('href', '/dang-nhap');
    expect(screen.queryByText(/^Đặt lịch (khám|ngay)$/)).not.toBeInTheDocument();
  });

  it('đánh dấu mục Đội ngũ bác sĩ khi đang ở trang riêng', () => {
    renderWithProviders(<Header />, { route: '/doi-ngu-bac-si' });

    const link = screen.getByRole('link', { name: 'Đội ngũ bác sĩ' });
    expect(link).toHaveAttribute('href', '/doi-ngu-bac-si');
    expect(link).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Chuyên khoa' })).not.toHaveAttribute('aria-current');
  });

  it('hiển thị bản Bệnh nhân với số thông báo chưa đọc, mở menu tài khoản và gọi đăng xuất', async () => {
    const patientUser: User = {
      id: 3,
      email: 'hoa@serelle.test',
      role: 'PATIENT',
      fullName: 'Nguyễn Thị Hoa',
      avatarUrl: null,
      hasProfile: true,
    };

    const { user, fetchMock } = renderWithProviders(<Header unreadCount={2} />, {
      route: '/lich-hen',
      authUser: patientUser,
      api: {
        'POST /api/auth/logout': { status: 204 },
      },
    });

    expect(await screen.findByRole('button', { name: 'Menu tài khoản' })).toHaveAttribute(
      'title',
      'Nguyễn Thị Hoa',
    );
    const nav = within(screen.getByRole('navigation', { name: 'Điều hướng chính' }));
    expect(nav.getAllByRole('link').map((link) => link.textContent)).toEqual(mainNavLabels);
    expect(nav.queryByRole('link', { name: 'Lịch hẹn' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Lịch hẹn' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Thông báo' })).toHaveAttribute('href', '/thong-bao');

    const accountMenu = screen.getByRole('button', { name: 'Menu tài khoản' });
    await user.click(accountMenu);
    expect(screen.getByRole('link', { name: 'Hồ sơ bệnh nhân' })).toHaveAttribute('href', '/ho-so');

    await user.keyboard('{Escape}');
    expect(accountMenu).toHaveFocus();
    expect(accountMenu).toHaveAttribute('aria-expanded', 'false');
    await user.click(accountMenu);
    await user.click(screen.getByRole('button', { name: 'Đăng xuất' }));
    expect(await screen.findByTestId('location')).toHaveTextContent('/dang-nhap');
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/logout',
      expect.objectContaining({ method: 'POST' }),
    );
  });
});
