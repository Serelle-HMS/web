import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MOCK_APPOINTMENT } from '../api/mocks/appointment.mock';
import { apiError } from '../test/mockApi';
import { renderWithProviders } from '../test/render';
import { ExamTicketModal } from './ExamTicketModal';
import { TicketPage } from './TicketPage';

const options = { route: '/phieu-kham/1', path: '/phieu-kham/:id' };

describe('Phiếu khám điện tử', () => {
  it('hiện dữ liệu từ API và để các tác vụ Sprint 2 ở trạng thái tắt', async () => {
    renderWithProviders(<TicketPage />, {
      ...options,
      api: { 'GET /api/appointments/1': { body: MOCK_APPOINTMENT } },
    });

    expect(await screen.findByRole('heading', { name: 'Đặt khám thành công' })).toBeInTheDocument();
    expect(screen.getByText('05')).toBeInTheDocument();
    expect(screen.getByText('Dị ứng penicillin')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Gửi thử email nhắc' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Xem hóa đơn' })).toBeDisabled();
    expect(screen.getByRole('link', { name: 'Xem lịch hẹn' })).toHaveAttribute('href', '/lich-hen');
  });

  it.each([
    [403, 'FORBIDDEN', 'Bạn không có quyền xem phiếu này'],
    [404, 'NOT_FOUND', 'Không tìm thấy phiếu khám'],
  ] as const)('hiện trạng thái tương ứng khi API trả %s', async (status, code, title) => {
    renderWithProviders(<TicketPage />, {
      ...options,
      api: { 'GET /api/appointments/1': apiError(status, code) },
    });

    expect(await screen.findByRole('heading', { name: title })).toBeInTheDocument();
  });

  it('hiện đang tải và cho thử lại khi có lỗi máy chủ', async () => {
    let attempts = 0;
    const { user } = renderWithProviders(<TicketPage />, {
      ...options,
      api: {
        'GET /api/appointments/1': () =>
          ++attempts === 1 ? apiError(500, 'INTERNAL_ERROR') : { body: MOCK_APPOINTMENT },
      },
    });

    expect(screen.getByRole('status')).toHaveTextContent('Đang tải phiếu khám');
    await user.click(await screen.findByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByRole('heading', { name: 'Đặt khám thành công' })).toBeInTheDocument();
  });

  it('mở đúng phiếu trong hộp thoại và gọi đóng khi bấm Đóng', async () => {
    const onClose = vi.fn();
    const { user } = renderWithProviders(<ExamTicketModal appointmentId={5} onClose={onClose} />, {
      api: {
        'GET /api/appointments/5': { body: { ...MOCK_APPOINTMENT, id: 5, ticketNumber: 21 } },
      },
    });
    const modal = screen.getByRole('dialog', { name: 'Phiếu khám điện tử' });
    expect(await within(modal).findByText('21')).toBeInTheDocument();
    await user.click(within(modal).getByRole('button', { name: 'Đóng' }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
