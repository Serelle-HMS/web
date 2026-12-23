import { screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setOnUnauthorized } from '../api/client';
import { getDoctorMeMock } from '../api/mocks/sprint1.mock';
import type { User } from '../api/types';
import { APP_ROUTES, RouteGuard } from '../routes';
import { apiError, type MockApiResponse } from '../test/mockApi';
import { renderWithProviders } from '../test/render';
import { DoctorProfilePage } from './DoctorProfilePage';

const route = '/bac-si/ho-so';
const apiPath = 'GET /api/doctor/me';
const doctor = getDoctorMeMock();

const account: User = {
  id: 3,
  email: doctor.email,
  role: 'DOCTOR',
  fullName: doctor.fullName,
  avatarUrl: doctor.avatarUrl,
  hasProfile: true,
};

const renderPage = (response: MockApiResponse = { body: doctor }) =>
  renderWithProviders(<DoctorProfilePage />, {
    route,
    authUser: account,
    api: { [apiPath]: response },
  });

describe('D1 · Hồ sơ bác sĩ', () => {
  afterEach(() => setOnUnauthorized(null));

  it('hiện đúng thông tin từ GET /api/doctor/me và không cho sửa', async () => {
    renderPage();

    expect(await screen.findByRole('heading', { name: 'BS. Nguyễn Văn An' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Hồ sơ bác sĩ' })).toBeInTheDocument();
    expect(screen.getByText('Chuyên khoa Tiêu hóa, phòng 101, tầng 1')).toBeInTheDocument();
    for (const [label, value] of [
      ['Email đăng nhập', 'bs.tieuhoa1@serelle.test'],
      ['Chuyên khoa và giá', 'Tiêu hóa, 150.000 đ / lượt'],
      ['Phòng khám', 'Phòng 101, tầng 1'],
      ['Lịch làm việc cố định', 'Thứ 2 – Thứ 6, 07:00–11:00 và 13:00–17:00'],
      ['Giới hạn', '15 bệnh nhân mỗi khung 2 tiếng'],
    ]) {
      expect(screen.getByText(label).nextElementSibling).toHaveTextContent(value);
    }
    expect(
      screen.getByText('Thông tin do phòng khám quản lý. Liên hệ quản trị để thay đổi.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('nút Xem lịch làm việc mở màn D2', async () => {
    const { user } = renderPage();

    await user.click(await screen.findByRole('link', { name: 'Xem lịch làm việc' }));

    expect(screen.getByTestId('location')).toHaveTextContent('/bac-si/lich-lam-viec');
  });

  it('hiện trạng thái đang tải khi chưa có dữ liệu', () => {
    renderPage();

    expect(screen.getByRole('status')).toHaveTextContent('Đang tải hồ sơ');
  });

  it('lỗi 500 hiện thông báo và tải lại được', async () => {
    let calls = 0;
    const { user } = renderWithProviders(<DoctorProfilePage />, {
      route,
      authUser: account,
      api: {
        [apiPath]: () => {
          calls += 1;
          return calls === 1 ? apiError(500, 'INTERNAL_ERROR') : { body: doctor };
        },
      },
    });

    expect(await screen.findByRole('alert')).toHaveTextContent('Chưa tải được hồ sơ');
    await user.click(screen.getByRole('button', { name: 'Thử lại' }));

    expect(await screen.findByRole('heading', { name: 'BS. Nguyễn Văn An' })).toBeInTheDocument();
  });

  it('lỗi 403 hiện trạng thái trống kèm nút về trang chính', async () => {
    const { user } = renderPage(apiError(403, 'FORBIDDEN'));

    await user.click(await screen.findByRole('link', { name: 'Về trang chính' }));

    expect(screen.getByTestId('location')).toHaveTextContent('/bac-si/lich-hen');
  });

  it('phiên hết hạn (401) được chuyển cho bộ xử lý phiên chung', async () => {
    const onUnauthorized = vi.fn();
    setOnUnauthorized(onUnauthorized);

    renderPage(apiError(401, 'UNAUTHENTICATED'));

    await waitFor(() => expect(onUnauthorized).toHaveBeenCalled());
  });

  it.each([
    ['bệnh nhân', { ...account, id: 2, role: 'PATIENT' as const }, '/dat-lich/chuyen-khoa'],
    ['người chưa đăng nhập', null, '/dang-nhap'],
  ])('%s không vào được trang D1', async (_label, authUser, destination) => {
    const config = APP_ROUTES.find((item) => item.path === route)!;

    renderWithProviders(
      <RouteGuard isPublic={config.isPublic} roles={config.roles}>
        {config.element}
      </RouteGuard>,
      { route, authUser },
    );

    expect(await screen.findByTestId('location')).toHaveTextContent(destination);
  });

  it('đường dẫn /bac-si/ho-so mở đúng trang D1', async () => {
    const config = APP_ROUTES.find((item) => item.path === route)!;

    renderWithProviders(<>{config.element}</>, {
      route,
      authUser: account,
      api: { [apiPath]: { body: doctor } },
    });

    expect(await screen.findByRole('link', { name: 'Xem lịch làm việc' })).toBeInTheDocument();
  });
});
