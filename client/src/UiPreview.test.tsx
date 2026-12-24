import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { User } from './api/types';

afterEach(() => {
  sessionStorage.removeItem('serelle-ui-preview-session');
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('Isolated UI preview', () => {
  it('uses synthetic login, denies unknown calls, and never calls live fetch', async () => {
    vi.stubEnv('VITE_UI_PREVIEW', 'true');
    vi.resetModules();
    const net = vi.fn();
    vi.stubGlobal('fetch', net);
    const { api, authApi } = await import('./api/client');
    await expect(
      authApi.login({ email: 'actual@example.invalid', password: 'demo123' }),
    ).rejects.toMatchObject({ status: 400 });
    const { user } = await authApi.login({ email: 'bacsi@serelle.test', password: 'demo123' });
    expect(user.role).toBe('DOCTOR');
    await expect(api.get('/api/doctor/me')).resolves.toMatchObject({
      fullName: expect.any(String),
    });
    await expect(api.get('/api/unknown-write')).rejects.toMatchObject({ status: 404 });
    await expect(api.post('/api/me/medication-reminders/send-test')).rejects.toMatchObject({
      status: 403,
    });
    await authApi.logout();
    await expect(authApi.me()).rejects.toMatchObject({ status: 401 });
    expect(net).not.toHaveBeenCalled();
  });
  it('renders the doctor preview through the actual route guarded by a demo doctor', async () => {
    vi.stubEnv('VITE_UI_PREVIEW', 'true');
    vi.resetModules();
    const net = vi.fn();
    vi.stubGlobal('fetch', net);
    const { authApi } = await import('./api/client');
    await authApi.login({ email: 'bacsi@serelle.test', password: 'demo123' });
    window.history.pushState({}, '', '/bac-si/lich-lam-viec');
    const { default: App } = await import('./App');
    render(<App />);
    expect(await screen.findByText('UI PREVIEW · Dữ liệu giả')).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { name: 'Lịch làm việc theo tuần' }, { timeout: 8000 }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('region', { name: 'Lịch làm việc dạng tuần' }),
    ).toBeInTheDocument();
    expect(net).not.toHaveBeenCalled();
  }, 15000);
  it('preserves real production route configuration when preview disabled', async () => {
    vi.stubEnv('VITE_UI_PREVIEW', 'false');
    vi.resetModules();
    const { APP_ROUTES } = await import('./routes');
    expect(APP_ROUTES.some((r) => r.path === '/bac-si/hieu-chinh')).toBe(false);
    expect(APP_ROUTES.find((r) => r.path === '/admin')?.roles).toEqual([
      'ADMIN',
    ] satisfies User['role'][]);
  });

  it('renders the patient results and opens the record version preview without live calls', async () => {
    vi.stubEnv('VITE_UI_PREVIEW', 'true');
    vi.resetModules();
    const net = vi.fn();
    vi.stubGlobal('fetch', net);
    const { authApi } = await import('./api/client');
    await authApi.login({ email: 'benhnhan@serelle.test', password: 'demo123' });
    window.history.pushState({}, '', '/ket-qua-kham');
    const { default: App } = await import('./App');
    render(<App />);
    expect(
      await screen.findByRole('heading', { name: 'Hồ sơ & Kết quả khám' }),
    ).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /Lịch sử phiên bản/ })).toBeInTheDocument();
    expect(net).not.toHaveBeenCalled();
  }, 15000);
  it.each([
    ['/bac-si/lich-hen', 'Lịch hẹn trong ngày'],
    ['/bac-si/don-thuoc', 'Đơn thuốc đã kê'],
    ['/bac-si/can-lam-sang', 'Kết quả cận lâm sàng'],
    ['/bac-si/benh-nhan', 'Danh sách bệnh nhân'],
    ['/bac-si/ho-so', 'Hồ sơ bác sĩ'],
    ['/bac-si/hieu-chinh', 'Yêu cầu hiệu chỉnh bệnh án'],
  ])(
    'renders doctor preview %s',
    async (path, title) => {
      vi.stubEnv('VITE_UI_PREVIEW', 'true');
      vi.resetModules();
      const net = vi.fn();
      vi.stubGlobal('fetch', net);
      const { authApi } = await import('./api/client');
      await authApi.login({ email: 'bacsi@serelle.test', password: 'demo123' });
      window.history.pushState({}, '', path);
      const { default: App } = await import('./App');
      render(<App />);
      expect(await screen.findByRole('heading', { name: title })).toBeInTheDocument();
      expect(net).not.toHaveBeenCalled();
    },
    15000,
  );
  it('preserves the synthetic doctor session across reload and persists sign-out', async () => {
    vi.stubEnv('VITE_UI_PREVIEW', 'true');
    vi.resetModules();
    const net = vi.fn();
    vi.stubGlobal('fetch', net);
    const { authApi } = await import('./api/client');
    await authApi.login({ email: 'bacsi@serelle.test', password: 'demo123' });
    expect(sessionStorage.getItem('serelle-ui-preview-session')).toBe('DOCTOR');
    vi.resetModules();
    const reloaded = await import('./api/client');
    await expect(reloaded.authApi.me()).resolves.toMatchObject({
      user: { role: 'DOCTOR', email: 'bacsi@serelle.test' },
    });
    await reloaded.authApi.logout();
    vi.resetModules();
    const signedOut = await import('./api/client');
    await expect(signedOut.authApi.me()).rejects.toMatchObject({ status: 401 });
    expect(net).not.toHaveBeenCalled();
  });
  it('shows an inline reason error on blank rejection and allows correction without a live request', async () => {
    vi.stubEnv('VITE_UI_PREVIEW', 'true');
    vi.resetModules();
    const net = vi.fn();
    vi.stubGlobal('fetch', net);
    const { authApi } = await import('./api/client');
    await authApi.login({ email: 'bacsi@serelle.test', password: 'demo123' });
    window.history.pushState({}, '', '/bac-si/hieu-chinh');
    const { default: App } = await import('./App');
    render(<App />);
    const reject = await screen.findByRole('button', { name: 'Từ chối yêu cầu' });
    const user = userEvent.setup();
    await user.click(reject);
    expect(
      await screen.findByText('Vui lòng nhập lý do từ chối để gửi phản hồi cho người bệnh.'),
    ).toBeInTheDocument();
    const field = screen.getByRole('textbox', { name: /Ghi chú xử lý/ });
    expect(field).toHaveAttribute('aria-invalid', 'true');
    await user.type(field, 'Lý do minh họa để kiểm thử.');
    expect(field).toHaveAttribute('aria-invalid', 'false');
    expect(
      screen.queryByText('Vui lòng nhập lý do từ chối để gửi phản hồi cho người bệnh.'),
    ).not.toBeInTheDocument();
    expect(net).not.toHaveBeenCalled();
  }, 15000);
});

describe('Admin UI integration preview', () => {
  it('blocks Admin requests for other roles and does not contact a live API', async () => {
    vi.stubEnv('VITE_UI_PREVIEW', 'true');
    vi.resetModules();
    const net = vi.fn();
    vi.stubGlobal('fetch', net);
    const { api, authApi } = await import('./api/client');
    await authApi.login({ email: 'benhnhan@serelle.test', password: 'demo123' });
    await expect(api.get('/api/admin/patients')).rejects.toMatchObject({ status: 403 });
    await authApi.login({ email: 'admin@serelle.test', password: 'demo123' });
    await expect(api.get('/api/admin/patients')).resolves.toMatchObject({
      items: expect.any(Array),
    });
    await expect(api.get('/api/me/exam-results')).rejects.toMatchObject({ status: 403 });
    await expect(api.get('/api/doctor/patients')).rejects.toMatchObject({ status: 403 });
    expect(net).not.toHaveBeenCalled();
  });
  it.each([
    ['/admin', /Quản trị viên/],
    ['/admin/lich-dat-kham', /Lịch đặt khám toàn phòng khám/],
    ['/admin/benh-nhan', /Quản lý tài khoản bệnh nhân/i],
    ['/admin/chuyen-khoa', /chuyên khoa/i],
    ['/admin/bac-si', /Quản lý đội ngũ bác sĩ/i],
    ['/admin/thanh-toan', /Giao dịch thanh toán/],
    ['/admin/nhat-ky', /Nhật ký hoạt động/],
    ['/admin/bai-viet', /Bài viết/i],
  ])(
    'renders Admin preview route %s',
    async (path, title) => {
      vi.stubEnv('VITE_UI_PREVIEW', 'true');
      vi.resetModules();
      const net = vi.fn();
      vi.stubGlobal('fetch', net);
      const { authApi } = await import('./api/client');
      await authApi.login({ email: 'admin@serelle.test', password: 'demo123' });
      window.history.pushState({}, '', path);
      const { default: App } = await import('./App');
      render(<App />);
      expect(await screen.findByText('UI PREVIEW · Dữ liệu giả')).toBeInTheDocument();
      expect(
        (await screen.findAllByRole('heading', { name: title }, { timeout: 8000 })).length,
      ).toBeGreaterThan(0);
      expect(net).not.toHaveBeenCalled();
    },
    15000,
  );
});
