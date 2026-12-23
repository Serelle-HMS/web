import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../test/render';
import { DoctorLayout, PublicOrPatientLayout } from './Layouts';

describe('client/src/pages/Layouts.tsx', () => {
  it('Trang chủ (/) dùng chế độ Sáng mặc định đồng nhất với các trang khác', () => {
    const { container } = renderWithProviders(<PublicOrPatientLayout fullBleed />, {
      route: '/',
    });

    expect(container.querySelector('[data-mode]')).not.toBeInTheDocument();
  });

  it('các trang khác dùng chế độ Sáng mặc định, không gắn data-mode', () => {
    const { container } = renderWithProviders(<PublicOrPatientLayout fullBleed />, {
      route: '/bai-viet',
    });

    expect(container.querySelector('[data-mode]')).not.toBeInTheDocument();
  });
});

const doctorApi = {
  'GET /api/doctor/me': {
    body: {
      id: 1,
      fullName: 'Nguyễn Văn An',
      title: 'BS.',
      email: 'bs.tieuhoa1@serelle.test',
      avatarUrl: null,
      specialty: { id: 1, name: 'Tiêu hóa', price: 200000 },
      room: 'Phòng 101',
      floor: 'Tầng 1',
      todayCount: 6,
    },
  },
  'GET /api/doctor/patients/7': { body: { patient: { id: 7, fullName: 'Nguyễn Thị Hoa' } } },
};

describe('DoctorLayout · thanh trên cùng', () => {
  it('trang Hồ sơ bệnh nhân hiện đường dẫn thay cho ô tìm kiếm', async () => {
    renderWithProviders(<DoctorLayout />, {
      route: '/bac-si/benh-nhan/7',
      path: '/bac-si/benh-nhan/:patientId',
      api: doctorApi,
    });

    const crumbs = within(screen.getByRole('navigation', { name: 'Đường dẫn' }));
    expect(crumbs.getByRole('link', { name: 'Danh sách bệnh nhân' })).toHaveAttribute(
      'href',
      '/bac-si/benh-nhan',
    );
    expect(await crumbs.findByText('Nguyễn Thị Hoa')).toBeInTheDocument();
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
  });

  it('các trang khác của bác sĩ vẫn có ô tìm kiếm', () => {
    renderWithProviders(<DoctorLayout />, {
      route: '/bac-si/benh-nhan',
      api: doctorApi,
    });

    expect(screen.getByRole('searchbox')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Đường dẫn' })).not.toBeInTheDocument();
  });
});
