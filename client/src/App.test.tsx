import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { User } from './api/types';
import { apiError, mockApi, type MockApiRoutes } from './test/mockApi';

const LOCKED_MESSAGE = 'Tài khoản đã bị khóa. Liên hệ phòng khám để được hỗ trợ.';

const admin: User = {
  id: 1,
  email: 'admin@serelle.test',
  role: 'ADMIN',
  fullName: 'Quản trị viên',
  avatarUrl: null,
  hasProfile: true,
};
const patient: User = {
  id: 2,
  email: 'benhnhan@serelle.test',
  role: 'PATIENT',
  fullName: 'Nguyễn Thị Hoa',
  avatarUrl: null,
  hasProfile: true,
};
const doctor: User = {
  id: 3,
  email: 'bs.tieuhoa1@serelle.test',
  role: 'DOCTOR',
  fullName: 'Nguyễn Văn An',
  avatarUrl: null,
  hasProfile: true,
};

const signedIn = (user: User): MockApiRoutes => ({
  'GET /api/auth/me': { status: 200, body: { user } },
});

// App giữ QueryClient ở cấp module, nên mỗi test nạp lại App để không dùng chung cache.
async function renderApp(path: string, routes: MockApiRoutes) {
  mockApi(routes);
  window.history.pushState({}, '', path);
  vi.resetModules();
  const { default: App } = await import('./App');
  // Bọc StrictMode giống main.tsx.
  render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
  return { user: userEvent.setup() };
}

const ADMIN_PAGES = [
  ['/admin', 'Tổng quan'],
  ['/admin/lich-dat-kham', 'Lịch đặt khám'],
  ['/admin/benh-nhan', 'Bệnh nhân'],
  ['/admin/chuyen-khoa', 'Chuyên khoa'],
  ['/admin/bac-si', 'Bác sĩ'],
  ['/admin/thanh-toan', 'Thanh toán'],
  ['/admin/nhat-ky', 'Nhật ký hoạt động'],
] as const;

describe('client/src/App.tsx · cổng quản trị', () => {
  it.each(ADMIN_PAGES)('%s hiện tiêu đề và đánh dấu đúng mục thanh bên', async (path, title) => {
    await renderApp(path, signedIn(admin));

    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'Điều hướng quản trị' });
    const current = within(nav)
      .getAllByRole('link')
      .filter((link) => link.getAttribute('aria-current') === 'page');
    expect(current.map((link) => link.textContent)).toEqual([title]);
    expect(window.location.pathname).toBe(path);
  });

  it('thanh bên hiện tên cổng, hai nhóm mục và email quản trị viên', async () => {
    await renderApp('/admin', signedIn(admin));

    expect(await screen.findByText('Cổng quản trị')).toBeInTheDocument();
    expect(screen.getByText('Quản lý')).toBeInTheDocument();
    expect(screen.getByText('Hệ thống')).toBeInTheDocument();
    expect(screen.getByText('Quản trị viên')).toBeInTheDocument();
    expect(screen.getByText('admin@serelle.test')).toBeInTheDocument();
  });

  it('nút Đăng xuất đưa quản trị viên về trang đăng nhập', async () => {
    const { user } = await renderApp('/admin', {
      ...signedIn(admin),
      'POST /api/auth/logout': { status: 204 },
    });

    await user.click(await screen.findByRole('button', { name: 'Đăng xuất' }));

    expect(await screen.findByRole('button', { name: 'Đăng nhập' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/dang-nhap');
  });

  it.each([
    ['bệnh nhân', patient, '/dat-lich/chuyen-khoa'],
    ['bác sĩ', doctor, '/bac-si/lich-hen'],
  ])('%s vào /admin bị đưa về trang mặc định', async (_label, account, home) => {
    await renderApp('/admin/benh-nhan', {
      ...signedIn(account),
      'GET /api/me/notifications/unread-count': { status: 200, body: { count: 0 } },
      'GET /api/doctor/me': apiError(404, 'NOT_FOUND'),
    });

    await vi.waitFor(() => expect(window.location.pathname).toBe(home));
    expect(screen.queryByText('Cổng quản trị')).not.toBeInTheDocument();
  });

  it.each(['/ho-so', '/bac-si/lich-hen'])('quản trị viên vào %s bị đưa về /admin', async (path) => {
    await renderApp(path, {
      ...signedIn(admin),
      'GET /api/doctor/me': apiError(403, 'FORBIDDEN'),
    });

    expect(await screen.findByText('Cổng quản trị')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/admin');
  });

  it('khách vào /admin bị đưa về trang đăng nhập', async () => {
    await renderApp('/admin', { 'GET /api/auth/me': apiError(401, 'UNAUTHENTICATED') });

    expect(await screen.findByRole('button', { name: 'Đăng nhập' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/dang-nhap');
  });
});

describe('client/src/App.tsx · tài khoản bị khóa', () => {
  async function expectLockedLogin() {
    const message = await screen.findByText(LOCKED_MESSAGE);
    expect(window.location.pathname).toBe('/dang-nhap');
    expect(screen.getByLabelText(/^Mật khẩu/)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText(/^Mật khẩu/)).toHaveAccessibleDescription(LOCKED_MESSAGE);
    return message;
  }

  it.each(['/', '/ho-so', '/admin', '/dang-nhap', '/dang-ky'])(
    'mở %s khi phiên thuộc tài khoản đã khóa thì về đăng nhập và báo dưới ô mật khẩu',
    async (path) => {
      await renderApp(path, {
        // Trả lời chậm như mạng thật: trả ngay thì không lộ được việc RouteGuard chuyển trang
        // cùng lúc với App.
        'GET /api/auth/me': async () => {
          await new Promise((resolve) => setTimeout(resolve, 20));
          return apiError(403, 'ACCOUNT_LOCKED');
        },
      });

      await expectLockedLogin();
    },
  );

  it('bị khóa giữa phiên (một API bất kỳ trả ACCOUNT_LOCKED) thì về đăng nhập', async () => {
    await renderApp('/bac-si/lich-hen', {
      ...signedIn(doctor),
      'GET /api/doctor/me': apiError(403, 'ACCOUNT_LOCKED'),
    });

    await expectLockedLogin();
    expect(screen.queryByText('Phiên đăng nhập đã hết hạn')).not.toBeInTheDocument();
  });

  it('đăng nhập hoặc đăng ký thành công thì câu báo khóa không còn hiện lại', async () => {
    const { user } = await renderApp('/dang-ky', {
      'GET /api/auth/me': apiError(403, 'ACCOUNT_LOCKED'),
      'POST /api/auth/register': { status: 201, body: { user: patient } },
      'GET /api/me/notifications/unread-count': { status: 200, body: { count: 0 } },
      'POST /api/auth/logout': { status: 204 },
    });
    await expectLockedLogin();

    await user.click(screen.getByRole('link', { name: 'Đăng ký' }));
    await user.type(screen.getByLabelText(/^Email/), 'moi@serelle.test');
    await user.type(screen.getByLabelText(/^Mật khẩu/), 'serelle123');
    await user.type(screen.getByLabelText(/^Nhập lại mật khẩu/), 'serelle123');
    await user.click(screen.getByRole('button', { name: 'Đăng ký' }));

    await user.click(await screen.findByRole('button', { name: 'Menu tài khoản' }));
    await user.click(screen.getByRole('button', { name: 'Đăng xuất' }));

    expect(await screen.findByRole('button', { name: 'Đăng nhập' })).toBeInTheDocument();
    expect(screen.queryByText(LOCKED_MESSAGE)).not.toBeInTheDocument();
  });
});

describe('client/src/App.tsx · đăng nhập trước khi đặt lịch (P0/P1/P4/P5)', () => {
  const guest = { 'GET /api/auth/me': apiError(401, 'UNAUTHENTICATED') };
  const bookingPath = '/dat-lich/bac-si?specialtyId=1&doctorId=1011&preferredDoctorId=1011';
  const doctorCard = {
    id: 1011,
    fullName: 'Bác sĩ kiểm thử',
    title: 'BS.',
    avatarUrl: null,
    room: '101',
    floor: '1',
    experience: '',
    scopeText: '',
    tags: [],
    price: 150000,
  };
  const specialty = {
    id: 1,
    name: 'Tiêu hóa',
    shortDescription: 'Khám tiêu hóa',
    price: 150000,
    scope: [],
    note: '',
    doctors: [doctorCard],
  };
  const profile = {
    patientCode: 'BN0002',
    email: patient.email,
    fullName: patient.fullName,
    dateOfBirth: '1995-01-01',
    gender: 'MALE',
    phone: '0900000000',
    provinceCode: '79',
    provinceName: 'TP. Hồ Chí Minh',
    ward: 'Phường kiểm thử',
    street: '1 Đường kiểm thử',
    allergyStatus: 'UNDECLARED',
    allergyNote: null,
  };
  const bookingApi: MockApiRoutes = {
    'GET /api/specialties': { body: [specialty] },
    'GET /api/specialties/1/doctors': { body: [doctorCard] },
    'GET /api/health-packages': { body: [] },
    'GET /api/me/profile': { body: { profile } },
    'GET /api/me/notifications/unread-count': { body: { count: 0 } },
  };
  async function expectLogin() {
    expect(await screen.findByRole('button', { name: 'Đăng nhập' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/dang-nhap');
    expect(screen.queryByRole('heading', { name: 'Đặt lịch khám' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Chọn ngày khám' })).not.toBeInTheDocument();
  }

  it.each(['/dat-lich/chuyen-khoa', bookingPath])(
    'khách truy cập trực tiếp %s phải đăng nhập, chưa tải form đặt lịch',
    async (path) => {
      await renderApp(path, { ...guest, 'GET /api/specialties': { body: [specialty] } });
      await expectLogin();
      expect(
        vi
          .mocked(fetch)
          .mock.calls.some(([url]) =>
            /\/api\/(health-packages|me\/profile|doctors\/|specialties\/\d+\/doctors)/.test(
              String(url),
            ),
          ),
      ).toBe(false);
    },
  );

  it('khách xem hướng dẫn công khai, bấm CTA thì tới đăng nhập trước', async () => {
    const { user } = await renderApp('/huong-dan-dat-lich', guest);
    await user.click(await screen.findByRole('link', { name: 'Đặt lịch khám ngay' }));
    await expectLogin();
  });

  it('khách xem hồ sơ bác sĩ, đăng nhập rồi quay về đúng chuyên khoa và bác sĩ', async () => {
    const { user } = await renderApp('/doi-ngu-bac-si/1/1011', {
      ...guest,
      ...bookingApi,
      'POST /api/auth/login': { body: { user: patient } },
    });
    await user.click(await screen.findByRole('link', { name: 'Đặt lịch hẹn' }));
    await expectLogin();
    await user.type(screen.getByLabelText(/^Email/), patient.email);
    await user.type(screen.getByLabelText(/^Mật khẩu/), 'serelle123');
    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));
    expect(await screen.findByRole('heading', { name: 'Đặt lịch khám' })).toBeInTheDocument();
    expect(window.location.pathname + window.location.search).toBe(bookingPath);
    await vi.waitFor(() => {
      expect(screen.getByRole('button', { name: 'Chuyên khoa' })).toHaveTextContent('Tiêu hóa');
      expect(screen.getByRole('button', { name: 'Bác sĩ' })).toHaveTextContent(doctorCard.fullName);
    });
  });

  it('khách đăng ký từ luồng đặt lịch, lưu hồ sơ rồi trở lại đúng form', async () => {
    const { user } = await renderApp(bookingPath, {
      ...guest,
      ...bookingApi,
      'POST /api/auth/register': { status: 201, body: { user: { ...patient, hasProfile: false } } },
      'GET /api/me/profile': { body: { profile: null } },
      'GET /api/locations/provinces': { body: [{ code: '79', name: 'TP. Hồ Chí Minh' }] },
      'PUT /api/me/profile': { body: { profile } },
    });
    await expectLogin();
    await user.click(screen.getByRole('link', { name: 'Đăng ký' }));
    await user.type(await screen.findByLabelText(/^Email/), patient.email);
    await user.type(screen.getByLabelText(/^Mật khẩu/), 'serelle123');
    await user.type(screen.getByLabelText(/^Nhập lại mật khẩu/), 'serelle123');
    await user.click(screen.getByRole('button', { name: 'Đăng ký' }));
    expect(await screen.findByRole('heading', { name: 'Hồ sơ bệnh nhân' })).toBeInTheDocument();
    await user.type(await screen.findByLabelText(/^Họ và tên/), profile.fullName ?? '');
    await user.click(screen.getByRole('button', { name: 'Chọn ngày sinh' }));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Lịch chọn ngày' })).getByRole('button', {
        name: '1',
      }),
    );
    await user.click(screen.getByRole('button', { name: 'Giới tính' }));
    await user.click(screen.getByRole('option', { name: 'Nam' }));
    await user.type(screen.getByLabelText(/^Số điện thoại/), profile.phone);
    await user.click(screen.getByRole('button', { name: 'Tỉnh hoặc thành phố' }));
    await user.click(await screen.findByRole('option', { name: profile.provinceName }));
    await user.type(screen.getByLabelText(/^Phường hoặc xã/), profile.ward);
    await user.type(screen.getByLabelText(/^Số nhà và tên đường/), profile.street);
    await user.click(screen.getByRole('button', { name: 'Lưu và quay lại đặt khám' }));
    expect(await screen.findByRole('heading', { name: 'Đặt lịch khám' })).toBeInTheDocument();
    expect(window.location.pathname + window.location.search).toBe(bookingPath);
  });

  it.each([
    ['/dat-lich/chuyen-khoa', admin, '/admin'],
    [bookingPath, doctor, '/bac-si/lich-hen'],
  ])('không cho tài khoản khác vai trò bệnh nhân vào %s', async (path, account, home) => {
    await renderApp(path, {
      ...signedIn(account),
      'GET /api/doctor/me': apiError(404, 'NOT_FOUND'),
    });
    await vi.waitFor(() => expect(window.location.pathname).toBe(home));
    expect(screen.queryByRole('heading', { name: 'Đặt lịch khám' })).not.toBeInTheDocument();
  });

  it('bệnh nhân đã đăng nhập vào form trực tiếp không phải đăng nhập lại', async () => {
    await renderApp('/dat-lich/chuyen-khoa', { ...signedIn(patient), ...bookingApi });
    expect(await screen.findByRole('heading', { name: 'Đặt lịch khám' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/dat-lich/chuyen-khoa');
  });

  it('đăng nhập thông thường của bệnh nhân vẫn về tổng quan', async () => {
    const { user } = await renderApp('/dang-nhap', {
      ...guest,
      ...bookingApi,
      'POST /api/auth/login': { body: { user: patient } },
      'GET /api/me/appointments': { body: { items: [] } },
    });
    await user.type(await screen.findByLabelText(/^Email/), patient.email);
    await user.type(screen.getByLabelText(/^Mật khẩu/), 'serelle123');
    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));
    await vi.waitFor(() => expect(window.location.pathname).toBe('/tong-quan'));
  });
});
