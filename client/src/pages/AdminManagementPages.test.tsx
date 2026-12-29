import { screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import type { MockApiRoutes } from '../test/mockApi';
import { renderWithProviders } from '../test/render';
import { AdminDoctorsPage, AdminPatientsPage, AdminSpecialtiesPage } from './AdminManagementPages';

const doctorSummary = {
  total: 30,
  specialtyCount: 6,
  active: 30,
  locked: 0,
  accepting: 30,
  paused: 0,
  pausedLocked: 0,
  weeklyCapacity: 9000,
};

/** Không ai bị khóa hay tạm ngưng: mọi bộ lọc hoặc từ khóa đều ra danh sách rỗng. */
const emptyDoctors: MockApiRoutes = {
  'GET /api/admin/specialties': { body: { summary: {}, items: [] } },
  'GET /api/admin/doctors': {
    body: { summary: doctorSummary, items: [], page: 1, pageSize: 8, total: 0 },
  },
};

it('lọc "Đã khóa" khi không có ai: báo theo bộ lọc, không bảo người dùng tìm lại', async () => {
  const { user } = renderWithProviders(<AdminDoctorsPage />, { api: emptyDoctors });

  await user.click(await screen.findByRole('button', { name: 'Đã khóa' }));

  expect(await screen.findByText('Không có bác sĩ nào khớp bộ lọc hiện tại.')).toBeInTheDocument();
  expect(screen.queryByText(/Thử tìm bằng họ tên/)).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Đặt lại bộ lọc' }));
  expect(screen.getByRole('button', { name: 'Tất cả' })).toHaveAttribute('aria-pressed', 'true');
});

it('tìm không ra bác sĩ thì vẫn hiện câu tìm kiếm như thiết kế', async () => {
  const { user } = renderWithProviders(<AdminDoctorsPage />, { api: emptyDoctors });

  await user.type(await screen.findByRole('searchbox'), 'zzz');

  expect(await screen.findByText('Thử tìm bằng họ tên hoặc email bác sĩ.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Xóa tìm kiếm' })).toBeInTheDocument();
});

it('số lớn ở trang bệnh nhân có dấu chấm ngăn hàng nghìn', async () => {
  renderWithProviders(<AdminPatientsPage />, {
    api: {
      'GET /api/admin/patients': {
        body: {
          summary: {
            total: 18510,
            totalChange: 2.9,
            active: 18503,
            locked: 1007,
            undeclared: 1042,
          },
          items: [],
          page: 1,
          pageSize: 8,
          total: 0,
        },
      },
    },
  });

  expect(await screen.findByText('18.510')).toBeInTheDocument();
  expect(screen.getByText('18.503')).toBeInTheDocument();
  expect(screen.getByText('1.007')).toBeInTheDocument();
  expect(screen.getByText('1.042')).toBeInTheDocument();
});

const never: MockApiRoutes[string] = () => new Promise(() => {});

it('đang tải thì trang chuyên khoa không hiện số viết sẵn', () => {
  renderWithProviders(<AdminSpecialtiesPage />, { api: { 'GET /api/admin/specialties': never } });

  expect(screen.queryByText(/30 bác sĩ|6 chuyên khoa/)).not.toBeInTheDocument();
});

it('đang tải thì trang bác sĩ không hiện số viết sẵn', () => {
  renderWithProviders(<AdminDoctorsPage />, {
    api: { 'GET /api/admin/specialties': never, 'GET /api/admin/doctors': never },
  });

  expect(screen.queryByText(/6 chuyên khoa/)).not.toBeInTheDocument();
});
