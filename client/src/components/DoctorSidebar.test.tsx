import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { getDoctorMeMock } from '../api/mocks/sprint1.mock';
import type { User } from '../api/types';
import { DoctorLayout } from '../pages/Layouts';
import { renderWithProviders } from '../test/render';

const doctor = getDoctorMeMock();
const account: User = {
  id: 3,
  email: doctor.email,
  role: 'DOCTOR',
  fullName: doctor.fullName,
  avatarUrl: doctor.avatarUrl,
  hasProfile: true,
};

const renderShell = (route: string) =>
  renderWithProviders(<DoctorLayout />, {
    route,
    authUser: account,
    api: {
      'GET /api/doctor/me': { body: doctor },
      'POST /api/auth/logout': { status: 204 },
    },
  });

const sidebar = () => screen.getByRole('complementary');

describe('Khung bác sĩ · sidebar', () => {
  it('có đủ 5 mục theo thứ tự, số lượt hôm nay và thẻ bác sĩ từ dữ liệu thật', async () => {
    renderShell('/bac-si/ho-so');

    expect(await within(sidebar()).findByText('BS. Nguyễn Văn An')).toBeInTheDocument();
    expect(within(sidebar()).getByText('Tiêu hóa, phòng 101')).toBeInTheDocument();
    const links = within(within(sidebar()).getByRole('navigation')).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/bac-si/lich-hen',
      '/bac-si/lich-lam-viec',
      '/bac-si/benh-nhan',
      '/bac-si/don-thuoc',
      '/bac-si/can-lam-sang',
    ]);
    expect(links[0]).toHaveTextContent('Lịch hẹn hôm nay6');
  });

  it.each(['/bac-si/can-lam-sang', '/bac-si/lich-lam-viec'])(
    'ở %s dùng nền giấy và đánh dấu mục đang mở bằng viền mực bo tròn',
    async (route) => {
      renderShell(route);

      const active = await within(sidebar()).findByRole('link', { current: 'page' });
      expect(active).toHaveAttribute('href', route);
      expect(active).toHaveClass('rounded-full', 'ring-ink', 'text-ink');
      expect(sidebar()).toHaveClass('bg-canvas');
    },
  );

  it('thẻ bác sĩ mở hồ sơ bác sĩ', async () => {
    const { user } = renderShell('/bac-si/lich-hen');

    const card = await within(sidebar()).findByRole('link', { name: /BS\. Nguyễn Văn An/ });
    expect(card).toHaveAttribute('href', '/bac-si/ho-so');
    await user.click(card);

    expect(screen.getByTestId('location')).toHaveTextContent('/bac-si/ho-so');
  });

  it('Đăng xuất xong về trang đăng nhập', async () => {
    const { user } = renderShell('/bac-si/ho-so');

    await user.click(within(sidebar()).getByRole('button', { name: 'Đăng xuất' }));

    expect(await screen.findByTestId('location')).toHaveTextContent('/dang-nhap');
  });
});
