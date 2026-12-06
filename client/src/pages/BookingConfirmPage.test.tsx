import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MOCK_APPOINTMENT } from '../api/mocks/appointment.mock';
import { MOCK_SPECIALTIES } from '../api/mocks/specialties.mock';
import { getProfileMock } from '../api/mocks/sprint1.mock';
import type { ErrorCode } from '../api/types';
import { apiError, requestBodies } from '../test/mockApi';
import { renderWithProviders } from '../test/render';
import { BookingConfirmPage } from './BookingConfirmPage';

const ROUTE = '/dat-lich/xac-nhan?doctorId=1&date=2026-12-04&timeSlot=09:00';
const READ_ROUTES = {
  'GET /api/me/profile': { body: { profile: getProfileMock() } },
  'GET /api/specialties': { body: MOCK_SPECIALTIES },
};

function renderPage(api: Record<string, never> | object = {}, route = ROUTE) {
  return renderWithProviders(<BookingConfirmPage />, {
    route,
    path: '/dat-lich/xac-nhan',
    api: { ...READ_ROUTES, ...api },
  });
}

describe('client/src/pages/BookingConfirmPage.tsx', () => {
  it('hiện người khám, lịch khám và giá, chưa chọn BHYT thì chưa gửi API', async () => {
    const { user, fetchMock } = renderPage({
      'POST /api/appointments': { status: 201, body: MOCK_APPOINTMENT },
    });

    expect(await screen.findByText('BN000001')).toBeInTheDocument();
    expect(screen.getByText('12/04/1995, nữ')).toBeInTheDocument();
    expect(screen.getByText('0901 234 567')).toBeInTheDocument();
    expect(screen.getByText('Dị ứng penicillin')).toBeInTheDocument();
    expect(screen.getByText('BS. Nguyễn Văn An')).toBeInTheDocument();
    expect(screen.getByText('Thứ Sáu, 04/12/2026')).toBeInTheDocument();
    expect(screen.getByText('09:00 – 11:00')).toBeInTheDocument();
    expect(screen.getByText('150.000 đ')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sửa hồ sơ' })).toHaveAttribute('href', '/ho-so');

    await user.click(screen.getByRole('button', { name: 'Xác nhận và thanh toán' }));
    expect(
      await screen.findByText('Vui lòng chọn một trong hai lựa chọn bảo hiểm y tế.'),
    ).toBeInTheDocument();
    expect(requestBodies(fetchMock, 'POST /api/appointments')).toHaveLength(0);
  });

  it('chọn BHYT thì cập nhật thẻ lịch khám, gửi hasInsurance rồi chuyển sang P8', async () => {
    const { user, fetchMock } = renderPage({
      'POST /api/appointments': { status: 201, body: { ...MOCK_APPOINTMENT, id: 7 } },
    });

    await screen.findByText('BN000001');
    await user.click(screen.getByLabelText(/Không có thẻ BHYT/));
    expect(screen.getAllByText('Không có thẻ BHYT').length).toBeGreaterThan(1);

    await user.click(screen.getByRole('button', { name: 'Xác nhận và thanh toán' }));

    await waitFor(() =>
      expect(screen.getByTestId('location')).toHaveTextContent('/dat-lich/thanh-toan/7'),
    );
    expect(requestBodies(fetchMock, 'POST /api/appointments')).toEqual([
      { doctorId: 1, date: '2026-12-04', timeSlot: '09:00', hasInsurance: false },
    ]);
  });

  it.each<[ErrorCode, number, string]>([
    ['SLOT_FULL', 409, 'Chọn khung giờ khác'],
    ['SLOT_PASSED', 400, 'Chọn khung giờ khác'],
    ['DATE_NOT_ALLOWED', 400, 'Chọn ngày khác'],
    ['DUPLICATE_BOOKING', 409, 'Bạn đã có phiếu còn hiệu lực trùng ngày và khung giờ này.'],
    ['TOO_MANY_PENDING', 409, 'Xem lịch hẹn'],
  ])('hiện hộp cảnh báo cho lỗi %s', async (code, status, expected) => {
    const { user } = renderPage({ 'POST /api/appointments': apiError(status, code) });

    await screen.findByText('BN000001');
    await user.click(screen.getByLabelText(/Có thẻ BHYT/));
    await user.click(screen.getByRole('button', { name: 'Xác nhận và thanh toán' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(expected);
    expect(screen.getByRole('button', { name: 'Xác nhận và thanh toán' })).toBeEnabled();
  });

  it('PROFILE_REQUIRED chuyển sang /ho-so', async () => {
    const { user } = renderPage({ 'POST /api/appointments': apiError(403, 'PROFILE_REQUIRED') });

    await screen.findByText('BN000001');
    await user.click(screen.getByLabelText(/Có thẻ BHYT/));
    await user.click(screen.getByRole('button', { name: 'Xác nhận và thanh toán' }));

    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/ho-so'));
    expect(
      await screen.findByText('Vui lòng tạo hồ sơ bệnh nhân trước khi đặt khám.'),
    ).toBeInTheDocument();
  });

  it('lỗi mạng hiện thông báo tiếng Việt', async () => {
    const { user } = renderPage({
      'POST /api/appointments': () => {
        throw new TypeError('Failed to fetch');
      },
    });

    await screen.findByText('BN000001');
    await user.click(screen.getByLabelText(/Có thẻ BHYT/));
    await user.click(screen.getByRole('button', { name: 'Xác nhận và thanh toán' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Không thể kết nối máy chủ');
  });

  it.each([
    ['thiếu hết tham số', '/dat-lich/xac-nhan'],
    ['thiếu timeSlot', '/dat-lich/xac-nhan?doctorId=1&date=2026-12-04'],
    ['doctorId không phải số', '/dat-lich/xac-nhan?doctorId=abc&date=2026-12-04&timeSlot=09:00'],
    ['ngày sai định dạng', '/dat-lich/xac-nhan?doctorId=1&date=04-12-2026&timeSlot=09:00'],
    ['khung giờ không hợp lệ', '/dat-lich/xac-nhan?doctorId=1&date=2026-12-04&timeSlot=10:30'],
  ])('URL %s thì hiện màn trống và không gọi API', (_label, route) => {
    const { fetchMock } = renderPage({}, route);
    expect(screen.getByText('Chưa có lịch khám để xác nhận')).toBeInTheDocument();
    // AuthProvider vẫn gọi /api/auth/me; trang không được gọi API nào khác.
    const urls = fetchMock.mock.calls.map(([input]) => String(input));
    expect(urls.filter((url) => !url.includes('/api/auth/me'))).toEqual([]);
  });

  it('lỗi tải API hiện khung lỗi và nút Thử lại', async () => {
    renderPage({ 'GET /api/specialties': apiError(500, 'INTERNAL_ERROR') });
    expect(await screen.findByText('Không thể tải thông tin đặt khám')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Thử lại' })).toBeInTheDocument();
  });

  it('chưa có hồ sơ thì chuyển sang /ho-so', async () => {
    renderPage({ 'GET /api/me/profile': { body: { profile: null } } });
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/ho-so'));
  });
});
