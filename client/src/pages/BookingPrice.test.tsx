import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MOCK_APPOINTMENT } from '../api/mocks/appointment.mock';
import { MOCK_SPECIALTIES } from '../api/mocks/specialties.mock';
import { getProfileMock } from '../api/mocks/sprint1.mock';
import { apiError, requestBodies } from '../test/mockApi';
import { renderWithProviders } from '../test/render';
import { BookingConfirmPage } from './BookingConfirmPage';
import { BookingSpecialtyPage } from './BookingSpecialtyPage';

describe('SE-40 · Giá khám', () => {
  it('hiện giá từ danh sách API và cập nhật thẻ tóm tắt khi đổi chuyên khoa', async () => {
    const { user } = renderWithProviders(<BookingSpecialtyPage />, {
      route: '/dat-lich/chuyen-khoa',
      api: { 'GET /api/specialties': { body: MOCK_SPECIALTIES } },
    });
    const summary = within(screen.getByRole('complementary'));
    expect(summary.getByText('Chưa chọn')).toBeInTheDocument();
    await user.click(await screen.findByRole('radio', { name: 'Tiêu hóa' }));
    expect(summary.getByText('150.000 đ')).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: 'Thần kinh' }));
    expect(summary.getByText('300.000 đ')).toBeInTheDocument();
    expect(summary.getByText('Thần kinh')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Tiếp tục' }));
    expect(await screen.findByTestId('location')).toHaveTextContent('/dat-lich/bac-si');
  });

  it('mở chi tiết với giá của khoa đang xem và chọn khoa từ hộp thoại', async () => {
    const { user } = renderWithProviders(<BookingSpecialtyPage />, {
      route: '/dat-lich/chuyen-khoa',
      api: { 'GET /api/specialties': { body: MOCK_SPECIALTIES } },
    });
    await user.click(await screen.findByRole('button', { name: 'Xem chi tiết Thần kinh' }));
    const details = within(screen.getByRole('dialog', { name: 'Chuyên khoa Thần kinh' }));
    expect(details.getByText('Giá khám: 300.000 đ / lượt')).toBeInTheDocument();
    await user.click(details.getByRole('button', { name: 'Chọn chuyên khoa này' }));
    expect(screen.getByRole('radio', { name: 'Thần kinh' })).toBeChecked();
  });

  it('hiện lỗi API và cho tải lại danh sách rỗng', async () => {
    let attempts = 0;
    const { user } = renderWithProviders(<BookingSpecialtyPage />, {
      route: '/dat-lich/chuyen-khoa',
      api: {
        'GET /api/specialties': () =>
          ++attempts === 1
            ? apiError(500, 'INTERNAL_ERROR', 'Không tải được chuyên khoa')
            : { body: [] },
      },
    });
    expect(screen.getByRole('status')).toHaveTextContent('Đang tải');
    expect(await screen.findByRole('alert')).toHaveTextContent('Không tải được chuyên khoa');
    await user.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByText('Chưa có chuyên khoa')).toBeInTheDocument();
  });

  it('giữ nguyên giá khi đổi BHYT và chỉ gửi trường theo hợp đồng API', async () => {
    const { user, fetchMock } = renderWithProviders(<BookingConfirmPage />, {
      route: '/dat-lich/xac-nhan?doctorId=11&date=2026-12-04&timeSlot=09%3A00',
      api: {
        'GET /api/specialties': { body: MOCK_SPECIALTIES },
        'GET /api/me/profile': { body: { profile: getProfileMock() } },
        'POST /api/appointments': {
          status: 201,
          body: { ...MOCK_APPOINTMENT, id: 77, price: 300000 },
        },
      },
    });
    await screen.findByRole('heading', { name: 'Lịch khám của bạn' });
    const summary = within(screen.getByRole('complementary'));
    expect(await summary.findByText('300.000 đ')).toBeInTheDocument();
    expect(summary.queryByText('Phòng 205')).not.toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Xác nhận và thanh toán' }));
    expect(screen.getByText('Cho biết bạn có thẻ bảo hiểm y tế hay không.')).toBeInTheDocument();
    expect(requestBodies(fetchMock, 'POST /api/appointments')).toEqual([]);
    await user.click(screen.getByRole('radio', { name: /^Có thẻ BHYT/ }));
    expect(summary.getByText('Có thẻ BHYT')).toBeInTheDocument();
    expect(summary.getByText('300.000 đ')).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: /^Không có thẻ BHYT/ }));
    expect(summary.getByText('Không có thẻ BHYT')).toBeInTheDocument();
    expect(summary.getByText('300.000 đ')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Xác nhận và thanh toán' }));
    expect(await screen.findByTestId('location')).toHaveTextContent('/dat-lich/thanh-toan/77');
    expect(requestBodies(fetchMock, 'POST /api/appointments')).toEqual([
      { doctorId: 11, date: '2026-12-04', timeSlot: '09:00', hasInsurance: false },
    ]);
  });
});

describe('SE-40 · Lỗi xác nhận lịch khám', () => {
  const route = '/dat-lich/xac-nhan?doctorId=11&date=2026-12-04&timeSlot=09%3A00';
  const confirmationApi = {
    'GET /api/specialties': { body: MOCK_SPECIALTIES },
    'GET /api/me/profile': { body: { profile: getProfileMock() } },
  };

  it('mở đúng hộp M7, cho đóng và trở về bước lịch khám khi chọn giờ khác', async () => {
    const { user } = renderWithProviders(<BookingConfirmPage />, {
      route,
      api: { ...confirmationApi, 'POST /api/appointments': apiError(409, 'SLOT_FULL') },
    });
    await user.click(await screen.findByRole('radio', { name: /^Có thẻ BHYT/ }));
    const submit = screen.getByRole('button', { name: 'Xác nhận và thanh toán' });
    await user.click(submit);
    const dialog = await screen.findByRole('dialog', { name: 'Khung giờ này đã hết chỗ' });
    expect(within(dialog).getByText(/Có người vừa đặt kịp/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Đóng' }));
    expect(dialog).not.toBeInTheDocument();
    expect(submit).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Chọn khung giờ khác' }));
    expect(await screen.findByTestId('location')).toHaveTextContent('/dat-lich/bac-si');
  });

  it.each(['missing', 'error'] as const)('đi tới hồ sơ và hiện Toast (%s)', async (reason) => {
    const { user } = renderWithProviders(<BookingConfirmPage />, {
      route,
      api:
        reason === 'missing'
          ? { ...confirmationApi, 'GET /api/me/profile': { body: { profile: null } } }
          : {
              ...confirmationApi,
              'POST /api/appointments': apiError(403, 'PROFILE_REQUIRED'),
            },
    });
    if (reason === 'error') {
      await user.click(await screen.findByRole('radio', { name: /^Có thẻ BHYT/ }));
      await user.click(screen.getByRole('button', { name: 'Xác nhận và thanh toán' }));
    }
    expect(await screen.findByTestId('location')).toHaveTextContent('/ho-so');
    expect(screen.getByRole('status')).toHaveTextContent(
      'Vui lòng hoàn tất hồ sơ bệnh nhân trước khi đặt lịch.',
    );
  });

  it.each([
    [409, 'DUPLICATE_BOOKING', 'Bạn đã có phiếu vào khung giờ này.'],
    [400, 'SLOT_PASSED', 'Khung giờ hôm nay đã kết thúc.'],
    [400, 'DATE_NOT_ALLOWED', 'Ngày khám không hợp lệ.'],
    [409, 'TOO_MANY_PENDING', 'Bạn còn một phiếu chờ thanh toán.'],
  ] as const)('hiện thông báo API khi gặp %s %s', async (status, code, message) => {
    const { user } = renderWithProviders(<BookingConfirmPage />, {
      route,
      api: { ...confirmationApi, 'POST /api/appointments': apiError(status, code, message) },
    });
    await user.click(await screen.findByRole('radio', { name: /^Có thẻ BHYT/ }));
    const submit = screen.getByRole('button', { name: 'Xác nhận và thanh toán' });
    await user.click(submit);
    const errorText = await screen.findByText(message);
    const alert = errorText.closest<HTMLElement>('[role=alert]')!;
    expect(alert).toHaveTextContent(message);
    if (code === 'TOO_MANY_PENDING') {
      expect(within(alert).getByRole('link', { name: 'Xem lịch hẹn' })).toHaveAttribute(
        'href',
        '/lich-hen',
      );
    }
    if (code === 'SLOT_PASSED') {
      expect(submit).toBeDisabled();
      await user.click(within(alert).getByRole('button', { name: 'Chọn khung giờ khác' }));
      expect(await screen.findByTestId('location')).toHaveTextContent('/dat-lich/bac-si');
    }
  });
});
