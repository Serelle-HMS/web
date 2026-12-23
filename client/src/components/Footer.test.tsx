import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../test/render';
import { Footer } from './Footer';

describe('client/src/components/Footer.tsx', () => {
  it('hiện thông tin liên hệ, giờ làm việc và dòng đồ án', () => {
    renderWithProviders(<Footer />);

    expect(screen.getByText('© 2026 SERELLE')).toBeInTheDocument();
    expect(screen.getByText('Khu phố 34, Phường Linh Xuân, TP. Hồ Chí Minh')).toBeInTheDocument();
    expect(screen.getByText('hotro@serelle.vn')).toBeInTheDocument();
    expect(screen.getByText(/Thứ 2 – Thứ 6/)).toHaveTextContent('07:00–11:00 và 13:00–17:00');
    expect(screen.getByText(/Đồ án môn SE347/)).toHaveTextContent(
      'Trường Đại học Công nghệ Thông tin',
    );
  });

  it('chia bốn nhóm và trỏ đến các lối vào hiện có', () => {
    renderWithProviders(<Footer />);
    expect(
      within(screen.getByRole('region', { name: 'SERELLE' })).getByRole('link', {
        name: 'SERELLE, về trang chủ',
      }),
    ).toHaveAttribute('href', '/');
    expect(
      within(screen.getByRole('region', { name: 'SERELLE' })).getByRole('link', {
        name: 'Đặt lịch khám',
      }),
    ).toHaveAttribute('href', '/dat-lich/chuyen-khoa');
    const clinic = within(screen.getByRole('navigation', { name: 'Khám bệnh' }));
    expect(clinic.getByRole('link', { name: 'Đội ngũ bác sĩ' })).toHaveAttribute(
      'href',
      '/doi-ngu-bac-si',
    );
    expect(clinic.getByRole('link', { name: 'Đặt lịch khám' })).toHaveAttribute(
      'href',
      '/dat-lich/chuyen-khoa',
    );
    const help = within(screen.getByRole('navigation', { name: 'Hỗ trợ' }));
    expect(help.getByRole('link', { name: 'Câu hỏi thường gặp' })).toHaveAttribute(
      'href',
      '/#sr-hoi-dap',
    );
    expect(
      within(screen.getByRole('region', { name: 'Liên hệ' })).getByRole('link'),
    ).toHaveAttribute('href', 'mailto:hotro@serelle.vn');
  });
});
