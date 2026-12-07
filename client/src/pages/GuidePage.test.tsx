import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { User } from '../api/types';
import { renderWithProviders } from '../test/render';
import { GuidePage } from './GuidePage';

describe('client/src/pages/GuidePage.tsx', () => {
  it('hiển thị tiêu đề, 4 bước đặt lịch và 3 mục Lưu ý nhanh', () => {
    renderWithProviders(<GuidePage />, { route: '/huong-dan-dat-lich' });

    expect(
      screen.getByRole('heading', { level: 1, name: 'Đặt lịch khám trong 4 bước' }),
    ).toBeInTheDocument();

    expect(screen.getByText('01')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Chọn chuyên khoa' })).toBeInTheDocument();
    expect(screen.getByText('02')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 3, name: 'Chọn bác sĩ, ngày và giờ' }),
    ).toBeInTheDocument();
    expect(screen.getByText('03')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 3, name: 'Xác nhận và thanh toán' }),
    ).toBeInTheDocument();
    expect(screen.getByText('04')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 3, name: 'Nhận phiếu và đi khám' }),
    ).toBeInTheDocument();

    expect(screen.getByRole('heading', { level: 2, name: 'Lưu ý nhanh' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Giờ khám' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Hủy lịch' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Hóa đơn' })).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { name: 'Cần chuẩn bị trước buổi khám' }),
    ).toBeInTheDocument();
    for (const name of ['Giấy tờ tùy thân', 'Thời gian có mặt', 'Hồ sơ y tế sẵn có']) {
      expect(screen.getByRole('heading', { name })).toBeInTheDocument();
    }

    const ctaLinks = screen.getAllByRole('link', { name: 'Đặt lịch khám' });
    expect(ctaLinks).toHaveLength(1);
    expect(ctaLinks[0]).toHaveAttribute('href', '/dang-nhap');
    expect(screen.queryByRole('link', { name: 'Quy trình 4 bước' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Lưu ý nhanh' })).not.toBeInTheDocument();
  });

  it('đưa bệnh nhân đã đăng nhập tới /dat-lich/chuyen-khoa khi bấm Đặt lịch khám', async () => {
    const patientUser: User = {
      id: 2,
      email: 'hoa@serelle.test',
      role: 'PATIENT',
      fullName: 'Nguyễn Thị Hoa',
      avatarUrl: null,
      hasProfile: true,
    };

    const { user } = renderWithProviders(<GuidePage />, {
      route: '/huong-dan-dat-lich',
      authUser: patientUser,
    });

    const ctaLink = screen.getByRole('link', { name: 'Đặt lịch khám' });
    await waitFor(() => {
      expect(ctaLink).toHaveAttribute('href', '/dat-lich/chuyen-khoa');
    });

    await user.click(screen.getByRole('link', { name: 'Đặt lịch khám' }));
    expect(await screen.findByTestId('location')).toHaveTextContent('/dat-lich/chuyen-khoa');
  });
});
