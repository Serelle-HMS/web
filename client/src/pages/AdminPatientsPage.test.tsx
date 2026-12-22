import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, type Mock } from 'vitest';
import type { AdminPatient, AdminPatientsResponse } from '../api/types';
import { apiError, requestBodies, type MockApiRoutes } from '../test/mockApi';
import { renderWithProviders } from '../test/render';
import { AdminPatientsPage } from './AdminPatientsPage';

const hoa: AdminPatient = {
  userId: 2,
  email: 'benhnhan@serelle.test',
  fullName: 'Nguyễn Thị Hoa',
  patientCode: 'BN000001',
  dateOfBirth: '1995-04-12',
  phone: '0901234567',
  registeredAt: '2025-01-05T03:00:00.000Z',
  isActive: true,
};
const bao: AdminPatient = {
  ...hoa,
  userId: 5,
  email: 'bao.pham@gmail.com',
  fullName: 'Phạm Quốc Bảo',
  patientCode: 'BN000004',
  isActive: false,
};
const ngoc: AdminPatient = {
  userId: 9,
  email: 'ngoc.tran@gmail.com',
  fullName: null,
  patientCode: null,
  dateOfBirth: null,
  phone: null,
  // 18:00 UTC ngày 19 là 01:00 ngày 20 theo giờ Việt Nam.
  registeredAt: '2026-12-19T18:00:00.000Z',
  isActive: true,
};

const SUMMARY = { total: 18468, totalChange: 2.7, active: 18461, locked: 7, undeclared: 42 };

const listBody = (overrides: Partial<AdminPatientsResponse> = {}): AdminPatientsResponse => ({
  summary: SUMMARY,
  items: [hoa, bao, ngoc],
  page: 1,
  pageSize: 8,
  total: 18468,
  ...overrides,
});

const LIST = 'GET /api/admin/patients';

function renderPage(api: MockApiRoutes = {}, route = '/admin/benh-nhan') {
  return renderWithProviders(<AdminPatientsPage />, {
    route,
    path: '/admin/benh-nhan',
    api: { [LIST]: { status: 200, body: listBody() }, ...api },
  });
}

/** Tham số của lần gọi danh sách gần nhất. */
function lastQuery(fetchMock: Mock<typeof fetch>) {
  const urls = fetchMock.mock.calls
    .map(([input]) => String(input))
    .filter((url) => url.startsWith('/api/admin/patients'));
  return Object.fromEntries(new URL(urls.at(-1)!, 'http://localhost').searchParams);
}

const rowOf = async (text: string) => (await screen.findByText(text)).closest('tr')!;
const card = (name: string) => screen.getByRole('group', { name });

describe('client/src/pages/AdminPatientsPage.tsx', () => {
  it('hiện bốn thẻ số kèm chip', async () => {
    renderPage();

    await screen.findByText('Nguyễn Thị Hoa');
    expect(card('Tổng bệnh nhân')).toHaveTextContent('18.468+2,7% ▲');
    expect(card('Đang hoạt động')).toHaveTextContent('18.46199,9%');
    expect(card('Đã khóa')).toHaveTextContent('7<0,1%');
    expect(card('Chưa khai hồ sơ')).toHaveTextContent('420,2%');
  });

  it('không có số của 30 ngày trước thì không hiện chip thay đổi', async () => {
    renderPage({
      [LIST]: { status: 200, body: listBody({ summary: { ...SUMMARY, totalChange: null } }) },
    });

    await screen.findByText('Nguyễn Thị Hoa');
    expect(card('Tổng bệnh nhân')).toHaveTextContent(/^Tổng bệnh nhân18\.468$/);
  });

  it('hiện đủ thông tin mỗi tài khoản, tài khoản chưa khai hồ sơ ghi "—"', async () => {
    renderPage();

    const first = await rowOf('Nguyễn Thị Hoa');
    for (const text of [
      'benhnhan@serelle.test',
      'BN000001',
      '12/04/1995',
      '0901 234 567',
      '05/01/2025',
      'Hoạt động',
    ]) {
      expect(within(first).getByText(text)).toBeInTheDocument();
    }
    expect(within(first).getByRole('button', { name: 'Khóa' })).toBeInTheDocument();

    const locked = await rowOf('Phạm Quốc Bảo');
    expect(within(locked).getByText('Đã khóa')).toBeInTheDocument();
    expect(within(locked).getByRole('button', { name: 'Mở khóa' })).toBeInTheDocument();

    const undeclared = await rowOf('ngoc.tran@gmail.com');
    expect(within(undeclared).getByText('Chưa khai hồ sơ')).toBeInTheDocument();
    expect(within(undeclared).getAllByText('—')).toHaveLength(3);
    expect(within(undeclared).getByText('20/12/2026')).toBeInTheDocument();

    expect(screen.getByText('Hiển thị 1–8 trên 18.468 tài khoản bệnh nhân')).toBeInTheDocument();
  });

  it('lọc, tìm và chuyển trang gửi đúng tham số, đổi bộ lọc thì về trang 1', async () => {
    const { user, fetchMock } = renderPage();
    await screen.findByText('Nguyễn Thị Hoa');
    expect(lastQuery(fetchMock)).toEqual({ status: 'ALL', profile: 'ALL', page: '1' });

    await user.click(screen.getByRole('button', { name: 'Trang 2' }));
    await waitFor(() => expect(lastQuery(fetchMock).page).toBe('2'));

    const status = screen.getByRole('group', { name: 'Trạng thái' });
    await user.click(within(status).getByRole('button', { name: 'Đã khóa' }));
    await waitFor(() =>
      expect(lastQuery(fetchMock)).toEqual({ status: 'LOCKED', profile: 'ALL', page: '1' }),
    );

    const profile = screen.getByRole('group', { name: 'Hồ sơ' });
    await user.click(within(profile).getByRole('button', { name: 'Chưa khai' }));
    await waitFor(() => expect(lastQuery(fetchMock).profile).toBe('UNDECLARED'));

    await user.type(screen.getByRole('searchbox', { name: 'Tìm tên, email hoặc mã BN' }), 'hoa ');
    await waitFor(() =>
      expect(lastQuery(fetchMock)).toEqual({
        status: 'LOCKED',
        profile: 'UNDECLARED',
        page: '1',
        q: 'hoa',
      }),
    );
    // Không xóa dấu cách người dùng đang gõ dở.
    expect(screen.getByRole('searchbox')).toHaveValue('hoa ');
  });

  it('đọc bộ lọc từ địa chỉ trang', async () => {
    const { fetchMock } = renderPage({}, '/admin/benh-nhan?status=LOCKED&q=bao&page=2');

    await screen.findByText('Nguyễn Thị Hoa');
    expect(lastQuery(fetchMock)).toEqual({ status: 'LOCKED', profile: 'ALL', page: '2', q: 'bao' });
    expect(screen.getByRole('searchbox')).toHaveValue('bao');
    const status = screen.getByRole('group', { name: 'Trạng thái' });
    expect(within(status).getByRole('button', { name: 'Đã khóa' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('bỏ qua giá trị sai trong địa chỉ trang', async () => {
    const { fetchMock } = renderPage({}, '/admin/benh-nhan?status=XYZ&profile=1&page=-2');

    await screen.findByText('Nguyễn Thị Hoa');
    expect(lastQuery(fetchMock)).toEqual({ status: 'ALL', profile: 'ALL', page: '1' });
  });

  it('khóa qua hộp xác nhận rồi cập nhật hàng và thẻ số', async () => {
    let locked = false;
    const { user, fetchMock } = renderPage({
      [LIST]: () => ({
        status: 200,
        body: locked
          ? listBody({
              summary: { ...SUMMARY, active: 18460, locked: 8 },
              items: [{ ...hoa, isActive: false }],
            })
          : listBody({ items: [hoa] }),
      }),
      'PATCH /api/admin/users/2/lock': () => {
        locked = true;
        return { status: 200, body: { userId: 2, isActive: false } };
      },
    });

    await user.click(within(await rowOf('Nguyễn Thị Hoa')).getByRole('button', { name: 'Khóa' }));
    const dialog = screen.getByRole('dialog', { name: 'Khóa tài khoản này?' });
    expect(dialog).toHaveTextContent(
      'Nguyễn Thị Hoa sẽ không đăng nhập được cho đến khi được mở khóa. Hồ sơ khám đã lưu không bị xóa.',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Khóa tài khoản' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(requestBodies(fetchMock, 'PATCH /api/admin/users/2/lock')).toEqual([{ locked: true }]);
    expect(within(await rowOf('Nguyễn Thị Hoa')).getByText('Đã khóa')).toBeInTheDocument();
    expect(card('Đã khóa')).toHaveTextContent('8');
  });

  it('mở khóa tài khoản chưa khai hồ sơ gọi theo email', async () => {
    const { user, fetchMock } = renderPage({
      [LIST]: { status: 200, body: listBody({ items: [{ ...ngoc, isActive: false }] }) },
      'PATCH /api/admin/users/9/lock': { status: 200, body: { userId: 9, isActive: true } },
    });

    await user.click(
      within(await rowOf('ngoc.tran@gmail.com')).getByRole('button', { name: 'Mở khóa' }),
    );
    const dialog = screen.getByRole('dialog', { name: 'Mở khóa tài khoản này?' });
    expect(dialog).toHaveTextContent('ngoc.tran@gmail.com sẽ đăng nhập lại được.');
    await user.click(within(dialog).getByRole('button', { name: 'Mở khóa' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(requestBodies(fetchMock, 'PATCH /api/admin/users/9/lock')).toEqual([{ locked: false }]);
  });

  it('bấm Hủy thì không gọi API khóa', async () => {
    const { user, fetchMock } = renderPage();

    await user.click(within(await rowOf('Nguyễn Thị Hoa')).getByRole('button', { name: 'Khóa' }));
    await user.click(screen.getByRole('button', { name: 'Hủy' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(requestBodies(fetchMock, 'PATCH /api/admin/users/2/lock')).toEqual([]);
  });

  it('khóa bị lỗi thì báo bằng thông báo nổi và đóng hộp', async () => {
    const { user } = renderPage({
      'PATCH /api/admin/users/2/lock': apiError(404, 'NOT_FOUND', 'Không tìm thấy tài khoản.'),
    });

    await user.click(within(await rowOf('Nguyễn Thị Hoa')).getByRole('button', { name: 'Khóa' }));
    await user.click(screen.getByRole('button', { name: 'Khóa tài khoản' }));

    expect(await screen.findByText('Không tìm thấy tài khoản.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('không có kết quả thì hiện màn trống, đặt lại bộ lọc về mặc định', async () => {
    const { user, fetchMock } = renderPage(
      {
        [LIST]: ({ url }) => ({
          status: 200,
          body: url.includes('q=zzz') ? listBody({ items: [], total: 0 }) : listBody(),
        }),
      },
      '/admin/benh-nhan?status=ACTIVE&q=zzz',
    );

    expect(
      await screen.findByRole('heading', { name: 'Không tìm thấy tài khoản' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Phân trang' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Đặt lại bộ lọc' }));

    await screen.findByText('Nguyễn Thị Hoa');
    expect(lastQuery(fetchMock)).toEqual({ status: 'ALL', profile: 'ALL', page: '1' });
    expect(screen.getByRole('searchbox')).toHaveValue('');
  });

  it('trang vượt quá số trang hiện có thì về trang cuối', async () => {
    const { fetchMock } = renderPage(
      {
        [LIST]: ({ url }) => ({
          status: 200,
          body: url.includes('page=3')
            ? listBody({ items: [], page: 3, total: 10 })
            : listBody({ page: 2, total: 10 }),
        }),
      },
      '/admin/benh-nhan?page=3',
    );

    await screen.findByText('Nguyễn Thị Hoa');
    expect(lastQuery(fetchMock).page).toBe('2');
  });

  it('tải lỗi thì báo và cho thử lại', async () => {
    let fail = true;
    const { user } = renderPage({
      [LIST]: () =>
        fail ? apiError(500, 'INTERNAL_ERROR', 'Đã xảy ra lỗi hệ thống.') : { body: listBody() },
    });

    expect(await screen.findByText('Đã xảy ra lỗi hệ thống.')).toBeInTheDocument();
    fail = false;
    await user.click(screen.getByRole('button', { name: 'Thử lại' }));

    expect(await screen.findByText('Nguyễn Thị Hoa')).toBeInTheDocument();
  });
});
