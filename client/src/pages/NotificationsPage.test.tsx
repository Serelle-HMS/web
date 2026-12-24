import { PatientNotificationsPage } from './PatientBookingPages';
import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MOCK_APPOINTMENT } from '../api/mocks/appointment.mock';
import type { NotificationItem, NotificationsResponse, User } from '../api/types';
import { APP_ROUTES } from '../routes';
import { apiError, type MockApiRoutes } from '../test/mockApi';
import { renderWithProviders } from '../test/render';
import { NotificationsPage } from './NotificationsPage';

const patient: User = {
  id: 2,
  email: 'benhnhan@serelle.test',
  role: 'PATIENT',
  fullName: 'Nguyễn Thị Hoa',
  avatarUrl: null,
  hasProfile: true,
};

const item = (override: Partial<NotificationItem>): NotificationItem => ({
  id: 1,
  type: 'PAYMENT_SUCCESS',
  title: 'Thanh toán thành công',
  body: 'Phiếu khám Tiêu hóa đã được thanh toán.',
  createdAt: '2026-12-02T07:20:00.000Z',
  isRead: false,
  target: { type: 'APPOINTMENT', id: 21 },
  ...override,
});

const ITEMS: NotificationItem[] = [
  item({
    id: 4,
    type: 'MEDICATION_REMINDER',
    title: 'Nhắc uống thuốc',
    body: 'Đã đến giờ uống thuốc lúc 07:00: Omeprazol 20mg.',
    createdAt: '2026-12-02T00:00:00.000Z',
    target: { type: 'REMINDER', id: 3 },
  }),
  item({ id: 3 }),
  item({
    id: 2,
    type: 'FOLLOW_UP',
    title: 'Lịch tái khám',
    body: 'Bạn có lịch tái khám vào ngày 16/12/2026 thuộc chuyên khoa Tiêu hóa.',
    createdAt: '2026-11-23T03:00:00.000Z',
    isRead: true,
    target: { type: 'RESULT', id: 7 },
  }),
  item({
    id: 1,
    type: 'RESULT_READY',
    title: 'Đã có kết quả khám',
    body: 'Kết quả khám chuyên khoa Tiêu hóa ngày 23/11/2026 đã sẵn sàng.',
    createdAt: '2026-11-23T02:00:00.000Z',
    isRead: true,
    target: { type: 'RESULT', id: 7 },
  }),
];

const response = (override: Partial<NotificationsResponse> = {}): NotificationsResponse => ({
  unreadCount: 2,
  upcoming: { ...MOCK_APPOINTMENT, id: 21, ticketNumber: 2 },
  items: ITEMS,
  ...override,
});

function renderPage(api: MockApiRoutes = {}) {
  return renderWithProviders(<NotificationsPage />, {
    route: '/thong-bao',
    authUser: patient,
    api: {
      'GET /api/me/notifications': { body: response() },
      'POST /api/me/notifications/read-all': { status: 204 },
      ...api,
    },
  });
}

const rowOf = (title: string) =>
  screen.getByRole('heading', { level: 3, name: title }).closest('li') as HTMLElement;

describe('P12 · Trang Thông báo', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-02T08:00:00+07:00'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('hiện trạng thái đang tải rồi thẻ lịch khám sắp tới', async () => {
    renderPage();

    expect(screen.getByRole('status')).toHaveTextContent('Đang tải thông báo');
    expect(
      await screen.findByRole('heading', { name: 'Thông báo và nhắc thuốc' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Thứ Sáu, 04/12/2026, 09:00 – 11:00')).toBeInTheDocument();
    expect(screen.getByText('Còn 2 ngày')).toBeInTheDocument();
    expect(
      screen.getByText('STT 02, phòng 101, khoa Tiêu hóa, BS. Nguyễn Văn An'),
    ).toBeInTheDocument();
    expect(screen.getByText('Đến trước 15 phút và mang thẻ BHYT.')).toBeInTheDocument();
  });

  it('không nhắc mang thẻ BHYT khi lịch khám không dùng bảo hiểm', async () => {
    renderPage({
      'GET /api/me/notifications': {
        body: response({
          upcoming: { ...MOCK_APPOINTMENT, date: '2026-12-02', hasInsurance: false },
        }),
      },
    });

    expect(await screen.findByText('Đến trước 15 phút.')).toBeInTheDocument();
    expect(screen.getByText('Hôm nay')).toBeInTheDocument();
  });

  it('chưa có lịch khám sắp tới thì có nút đặt lịch', async () => {
    renderPage({ 'GET /api/me/notifications': { body: response({ upcoming: null }) } });

    expect(await screen.findByRole('link', { name: 'Đặt lịch khám' })).toHaveAttribute(
      'href',
      '/dat-lich/chuyen-khoa',
    );
    expect(screen.getByText('Bạn chưa có lịch khám sắp tới.')).toBeInTheDocument();
  });

  it('liệt kê thông báo, đánh dấu cái chưa đọc và ghi giờ theo giờ Việt Nam', async () => {
    renderPage();

    await screen.findByRole('heading', { name: 'Thông báo gần đây' });
    expect(within(rowOf('Nhắc uống thuốc')).getByText('Mới')).toBeInTheDocument();
    expect(within(rowOf('Nhắc uống thuốc')).getByText('Hôm nay, 07:00')).toBeInTheDocument();
    expect(within(rowOf('Thanh toán thành công')).getByText('Hôm nay, 14:20')).toBeInTheDocument();
    expect(within(rowOf('Lịch tái khám')).queryByText('Mới')).not.toBeInTheDocument();
    expect(within(rowOf('Lịch tái khám')).getByText('23/11/2026')).toBeInTheDocument();
    expect(
      screen.getByText('Phiếu khám Tiêu hóa đã được thanh toán.', { exact: true }),
    ).toBeInTheDocument();
  });

  it('dẫn tới kết quả khám đúng lượt và trang đặt lịch tái khám', async () => {
    renderPage();

    expect(await screen.findByRole('link', { name: 'Xem kết quả' })).toHaveAttribute(
      'href',
      '/ket-qua-kham?appointmentId=7',
    );
    expect(screen.getByRole('link', { name: 'Đặt lịch tái khám' })).toHaveAttribute(
      'href',
      '/dat-lich/chuyen-khoa',
    );
  });

  it('mở hộp phiếu khám từ thông báo thanh toán và từ thẻ lịch sắp tới', async () => {
    const { user, fetchMock } = renderPage({
      'GET /api/appointments/21': { body: { ...MOCK_APPOINTMENT, id: 21 } },
    });

    await screen.findByRole('heading', { name: 'Thông báo gần đây' });
    await user.click(
      within(rowOf('Thanh toán thành công')).getByRole('button', { name: 'Xem phiếu khám' }),
    );
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    await waitFor(() =>
      expect(fetchMock.mock.calls.some(([url]) => url === '/api/appointments/21')).toBe(true),
    );
    await user.click(screen.getByRole('button', { name: 'Đóng' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const upcoming = screen.getByRole('region', { name: 'Lịch khám sắp tới' });
    await user.click(within(upcoming).getByRole('button', { name: 'Xem phiếu khám' }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });

  it('cuộn tới lịch nhắc ở cột phải khi bấm thông báo nhắc uống thuốc', async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    const { user } = renderPage();

    await screen.findByRole('heading', { name: 'Thông báo gần đây' });
    await user.click(screen.getByRole('button', { name: 'Xem đơn thuốc' }));

    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('complementary', { name: 'Nhắc uống thuốc' })).toHaveFocus();
  });

  it('mở trang thì báo đã đọc hết, số trên chuông về 0 và vẫn giữ nhãn Mới', async () => {
    const { fetchMock, queryClient } = renderPage();
    queryClient.setQueryData(['notifications', 'unread-count'], { count: 2 });

    await screen.findByRole('heading', { name: 'Thông báo gần đây' });
    await waitFor(() =>
      expect(queryClient.getQueryData(['notifications', 'unread-count'])).toEqual({ count: 0 }),
    );
    const posts = fetchMock.mock.calls.filter(([url]) => url === '/api/me/notifications/read-all');
    expect(posts).toHaveLength(1);
    expect(screen.getAllByText('Mới')).toHaveLength(2);
  });

  it('chưa có thông báo nào thì hiện màn trống', async () => {
    renderPage({
      'GET /api/me/notifications': { body: response({ unreadCount: 0, items: [] }) },
    });

    expect(
      await screen.findByRole('heading', { name: 'Chưa có thông báo nào' }),
    ).toBeInTheDocument();
  });

  it('tải lỗi thì báo tiếng Việt, không đánh dấu đã đọc và thử lại được', async () => {
    let calls = 0;
    const { user, fetchMock } = renderPage({
      'GET /api/me/notifications': () => {
        calls += 1;
        return calls === 1 ? apiError(500, 'INTERNAL_ERROR') : { body: response() };
      },
    });

    expect(
      await screen.findByRole('heading', { name: 'Chưa tải được thông báo' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.')).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([url]) => url === '/api/me/notifications/read-all')).toBe(
      false,
    );

    await user.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByRole('heading', { name: 'Thông báo gần đây' })).toBeInTheDocument();
  });

  it('403 thì có nút về trang chính', async () => {
    renderPage({ 'GET /api/me/notifications': apiError(403, 'FORBIDDEN') });

    expect(await screen.findByRole('link', { name: 'Về trang chính' })).toHaveAttribute(
      'href',
      '/',
    );
  });

  it('route /thong-bao dùng trang Thông báo', () => {
    const route = APP_ROUTES.find((entry) => entry.path === '/thong-bao');

    expect(route?.element).toMatchObject({ type: PatientNotificationsPage });
    expect(route?.roles).toEqual(['PATIENT']);
  });
});

describe('P12 · Trang đang dùng ở /thong-bao', () => {
  function renderRoutedPage(api: MockApiRoutes = {}) {
    return renderWithProviders(<PatientNotificationsPage />, {
      route: '/thong-bao',
      authUser: patient,
      api: {
        'GET /api/me/notifications': { body: response() },
        'GET /api/me/medication-reminders': { body: { latestPrescription: null, items: [] } },
        'POST /api/me/notifications/read-all': { status: 204 },
        ...api,
      },
    });
  }

  it('mở trang thì báo đã đọc hết, số trên chuông về 0 và vẫn giữ chữ Chưa đọc', async () => {
    const { queryClient, fetchMock } = renderRoutedPage();
    queryClient.setQueryData(['notifications', 'unread-count'], { count: 2 });

    expect(
      await screen.findByRole('heading', { level: 3, name: 'Nhắc uống thuốc' }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(queryClient.getQueryData(['notifications', 'unread-count'])).toEqual({ count: 0 }),
    );
    const posts = fetchMock.mock.calls.filter(([url]) => url === '/api/me/notifications/read-all');
    expect(posts).toHaveLength(1);
    expect(screen.getAllByText(/Chưa đọc ·/)).toHaveLength(2);
  });

  it('tải lỗi thì không đánh dấu đã đọc', async () => {
    const { fetchMock } = renderRoutedPage({
      'GET /api/me/notifications': apiError(500, 'INTERNAL_ERROR'),
    });

    expect(await screen.findByRole('button', { name: /Thử lại/ })).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([url]) => url === '/api/me/notifications/read-all')).toBe(
      false,
    );
  });
  it('tạo lịch nhắc theo toàn bộ đơn thuốc gần nhất bằng prescriptionItemIds', async () => {
    const create = vi.fn(({ body }: { body: unknown }) => ({
      body: { ...(body as object), id: 100 },
    }));
    const { user } = renderRoutedPage({
      'GET /api/me/medication-reminders': {
        body: {
          latestPrescription: {
            appointmentId: 7,
            date: '2026-11-23',
            items: [
              { id: 11, name: 'Thuốc A', dosage: 'Theo đơn', instructions: 'Theo bác sĩ' },
              { id: 12, name: 'Thuốc B', dosage: 'Theo đơn', instructions: 'Theo bác sĩ' },
            ],
          },
          items: [],
        },
      },
      'POST /api/me/medication-reminders': create,
    });
    await user.click(await screen.findByRole('button', { name: /Thêm giờ/ }));
    await user.click(screen.getByRole('button', { name: 'Lưu giờ nhắc' }));
    await waitFor(() =>
      expect(create).toHaveBeenCalledWith(
        expect.objectContaining({
          body: { appointmentId: 7, time: '12:00', prescriptionItemIds: [11, 12] },
        }),
      ),
    );
  });
});
