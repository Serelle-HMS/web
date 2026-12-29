import { screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import type { MockApiRoutes } from '../test/mockApi';
import { renderWithProviders } from '../test/render';
import {
  AdminAppointmentsPage,
  AdminAuditLogsPage,
  AdminPaymentsPage,
} from './AdminOperationsPages';

const specialty = { id: 1, name: 'Tiêu hóa' };

const api: MockApiRoutes = {
  'GET /api/admin/specialties': { body: { summary: {}, items: [] } },
  'GET /api/admin/doctors': { body: { summary: {}, items: [] } },
  'GET /api/admin/audit-logs/actors': { body: [] },
  'GET /api/admin/audit-logs': { body: { items: [], page: 1, pageSize: 10, total: 0 } },
  'GET /api/admin/appointments': {
    body: {
      summary: {
        from: '2026-12-01',
        to: '2026-12-31',
        total: 6214,
        totalChange: 8.9,
        waiting: 1508,
        completed: 5187,
        noShowOrCancelled: 1519,
      },
      items: [
        {
          id: 1,
          code: 'LK-2026-000001',
          date: '2026-12-31',
          timeSlot: '09:00',
          specialty,
          doctor: { id: 1, fullName: 'Nguyễn Văn An', title: 'BS.' },
          patientCode: 'BN000001',
          price: 150000,
          status: 'WAITING',
        },
      ],
      page: 1,
      pageSize: 8,
      total: 6214,
    },
  },
  'GET /api/admin/payments': {
    body: {
      summary: {
        netRevenue: 1500000,
        netRevenueChange: null,
        paidCount: 9632,
        paidRate: 86.8,
        refundedCount: 1465,
        refundedRate: 13.2,
        refundedAmount: 150000,
      },
      items: [],
      page: 1,
      pageSize: 8,
      total: 0,
    },
  },
};

it.each([
  ['lịch đặt khám', <AdminAppointmentsPage />, 'Kỳ lịch khám'],
  ['thanh toán', <AdminPaymentsPage />, 'Kỳ giao dịch'],
  ['nhật ký', <AdminAuditLogsPage />, 'Kỳ nhật ký'],
])('ô kỳ của trang %s chỉ có các kỳ máy chủ hỗ trợ', async (_name, page, label) => {
  const { user } = renderWithProviders(page, { api });

  await user.click(screen.getByRole('button', { name: label }));

  expect(screen.getByRole('option', { name: 'Tùy chọn ngày' })).toBeInTheDocument();
  expect(screen.queryByRole('option', { name: 'Tất cả thời gian' })).not.toBeInTheDocument();
});

it('ô tìm ở trang thanh toán không hứa tìm theo mã bệnh nhân', () => {
  renderWithProviders(<AdminPaymentsPage />, { api });

  expect(screen.getByRole('searchbox')).toHaveAttribute(
    'placeholder',
    'Tìm mã giao dịch GD-… hoặc mã phiếu LK-…',
  );
});

it('số lớn ở trang lịch đặt khám có dấu chấm ngăn hàng nghìn', async () => {
  renderWithProviders(<AdminAppointmentsPage />, { api });

  expect(await screen.findByText('1.508')).toBeInTheDocument();
  expect(screen.getByText('5.187')).toBeInTheDocument();
  expect(screen.getByText('1.519')).toBeInTheDocument();
  // Thẻ "Tổng phiếu" và dòng phân trang.
  expect(screen.getAllByText('6.214')).toHaveLength(2);
});

it('số lớn ở trang thanh toán có dấu chấm ngăn hàng nghìn', async () => {
  renderWithProviders(<AdminPaymentsPage />, { api });

  expect(await screen.findByText('9.632')).toBeInTheDocument();
  expect(screen.getByText('1.465')).toBeInTheDocument();
  expect(screen.getByText('1.465 phiếu hủy hợp lệ')).toBeInTheDocument();
});

it('trang nhật ký không nhắc tới phiên bản hồ sơ và hiệu chỉnh chưa có', () => {
  renderWithProviders(<AdminAuditLogsPage />, { api });

  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/^Nhật ký hoạt động$/);
  expect(screen.getByRole('button', { name: 'Hồ sơ' })).toBeInTheDocument();
  expect(screen.queryByText(/phiên bản hồ sơ|Hiệu chỉnh/)).not.toBeInTheDocument();
});
