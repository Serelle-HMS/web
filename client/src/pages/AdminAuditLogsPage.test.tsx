import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from 'vitest';
import type { AuditActor, AuditLogItem, AuditLogsResponse } from '../api/types';
import { apiError, type MockApiRoutes } from '../test/mockApi';
import { renderWithProviders } from '../test/render';
import { AdminAuditLogsPage } from './AdminAuditLogsPage';

const admin = { userId: 1, name: 'Quản trị viên', role: 'ADMIN' } as const;
const an = { userId: 7, name: 'BS. Nguyễn Văn An', role: 'DOCTOR' } as const;
const ACTORS: AuditActor[] = [admin, an];

const lock: AuditLogItem = {
  id: 3,
  createdAt: '2026-12-21T01:42:00.000Z',
  actor: { ...admin, subtitle: 'Quản trị hệ thống' },
  action: 'LOCK_ACCOUNT',
  targetLabel: 'Tài khoản bs.dalieu2@serelle.test',
};
const open: AuditLogItem = {
  id: 2,
  // 18:05 UTC ngày 20 là 01:05 ngày 21 theo giờ Việt Nam.
  createdAt: '2026-12-20T18:05:00.000Z',
  actor: { ...an, subtitle: 'Bác sĩ · Tiêu hóa' },
  action: 'OPEN_PATIENT_RECORD',
  targetLabel: 'Hồ sơ bệnh nhân BN000001',
};

const listBody = (overrides: Partial<AuditLogsResponse> = {}): AuditLogsResponse => ({
  items: [lock, open],
  page: 1,
  pageSize: 10,
  total: 3840,
  ...overrides,
});
const emptyBody = listBody({ items: [], total: 0 });

const LIST = 'GET /api/admin/audit-logs';

function renderPage(api: MockApiRoutes = {}, route = '/admin/nhat-ky') {
  return renderWithProviders(<AdminAuditLogsPage />, {
    route,
    path: '/admin/nhat-ky',
    api: {
      [LIST]: { status: 200, body: listBody() },
      'GET /api/admin/audit-logs/actors': { status: 200, body: ACTORS },
      ...api,
    },
  });
}

/** Tham số của lần gọi danh sách gần nhất. */
function lastQuery(fetchMock: Mock<typeof fetch>) {
  const urls = fetchMock.mock.calls
    .map(([input]) => String(input))
    .filter((url) => url.startsWith('/api/admin/audit-logs?'));
  return Object.fromEntries(new URL(urls.at(-1)!, 'http://localhost').searchParams);
}

const rowOf = async (text: string) => (await screen.findByText(text)).closest('tr')!;
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const actorSelect = () => screen.getByRole('combobox', { name: 'Người thực hiện' });
const DEFAULT_QUERY = { group: 'ALL', period: 'LAST_7_DAYS', page: '1' };

describe('client/src/pages/AdminAuditLogsPage.tsx', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-23T10:00:00+07:00'));
  });
  afterEach(() => vi.useRealTimers());

  it('mặc định xem 7 ngày qua, hiện giờ Việt Nam, người thực hiện, hành động, đối tượng', async () => {
    const { fetchMock } = renderPage();

    const first = await rowOf('Tài khoản bs.dalieu2@serelle.test');
    for (const text of [
      '21/12/2026 08:42',
      'Quản trị viên',
      'Quản trị hệ thống',
      'Khóa tài khoản',
    ]) {
      expect(within(first).getByText(text)).toBeInTheDocument();
    }
    const second = await rowOf('Hồ sơ bệnh nhân BN000001');
    for (const text of [
      '21/12/2026 01:05',
      'BS. Nguyễn Văn An',
      'Bác sĩ · Tiêu hóa',
      'Mở hồ sơ bệnh nhân',
    ]) {
      expect(within(second).getByText(text)).toBeInTheDocument();
    }
    expect(lastQuery(fetchMock)).toEqual(DEFAULT_QUERY);
    expect(button('Tất cả')).toHaveAttribute('aria-pressed', 'true');
    expect(button('7 ngày qua')).toHaveAttribute('aria-pressed', 'true');
    expect(
      screen.getByText('Hiển thị 1–10 trên 3.840 bản ghi · Không lưu nội dung lâm sàng'),
    ).toBeInTheDocument();
  });

  it('bốn cột không sắp xếp được vì API luôn trả mới nhất trước', async () => {
    renderPage();
    await rowOf('Hồ sơ bệnh nhân BN000001');

    const headers = screen.getAllByRole('columnheader');
    expect(headers.map((header) => header.textContent)).toEqual([
      'Thời gian',
      'Người thực hiện',
      'Hành động',
      'Đối tượng',
    ]);
    for (const header of headers) {
      expect(within(header).queryByRole('button')).not.toBeInTheDocument();
    }
  });

  it('ghi đúng tên cả chín hành động', async () => {
    const labels = {
      LOGIN: 'Đăng nhập',
      LOCK_ACCOUNT: 'Khóa tài khoản',
      UNLOCK_ACCOUNT: 'Mở khóa tài khoản',
      CREATE_DOCTOR: 'Tạo tài khoản bác sĩ',
      UPDATE_CATALOG: 'Sửa danh mục',
      CREATE_RECORD: 'Tạo hồ sơ khám',
      UPDATE_RECORD: 'Sửa hồ sơ',
      COMPLETE_RECORD: 'Hoàn tất hồ sơ',
      OPEN_PATIENT_RECORD: 'Mở hồ sơ bệnh nhân',
    } as const;
    const items = Object.keys(labels).map((action, index) => ({
      ...lock,
      id: index + 1,
      action: action as AuditLogItem['action'],
      targetLabel: `dòng ${action}`,
    }));
    renderPage({ [LIST]: { status: 200, body: listBody({ items }) } });

    for (const [action, label] of Object.entries(labels)) {
      expect(within(await rowOf(`dòng ${action}`)).getByText(label)).toBeInTheDocument();
    }
  });

  it('lọc theo nhóm, kỳ và người thực hiện, đổi bộ lọc thì về trang đầu', async () => {
    const { user, fetchMock } = renderPage({}, '/admin/nhat-ky?page=3');
    await rowOf('Hồ sơ bệnh nhân BN000001');
    expect(lastQuery(fetchMock)).toEqual({ ...DEFAULT_QUERY, page: '3' });

    await user.click(button('Hồ sơ'));
    await waitFor(() =>
      expect(lastQuery(fetchMock)).toEqual({ ...DEFAULT_QUERY, group: 'RECORD' }),
    );

    await user.click(button('Hôm nay'));
    await waitFor(() =>
      expect(lastQuery(fetchMock)).toEqual({ group: 'RECORD', period: 'TODAY', page: '1' }),
    );

    await waitFor(() =>
      expect(within(actorSelect()).getAllByRole('option')).toHaveLength(ACTORS.length + 1),
    );
    await user.selectOptions(actorSelect(), 'BS. Nguyễn Văn An');
    await waitFor(() =>
      expect(lastQuery(fetchMock)).toEqual({
        group: 'RECORD',
        period: 'TODAY',
        actorUserId: '7',
        page: '1',
      }),
    );
    expect(screen.getByText('Người thực hiện: BS. Nguyễn Văn An')).toBeInTheDocument();
  });

  it('chọn "Tùy chọn" thì nhập khoảng ngày và nút hiện khoảng đã chọn', async () => {
    const { user, fetchMock } = renderPage();
    await rowOf('Hồ sơ bệnh nhân BN000001');

    await user.click(button('Tùy chọn'));
    const dialog = screen.getByRole('dialog', { name: 'Chọn khoảng ngày' });
    await user.type(within(dialog).getByLabelText('Từ ngày'), '2026-12-01');
    await user.type(within(dialog).getByLabelText('Đến ngày'), '2026-12-05');
    await user.click(within(dialog).getByRole('button', { name: 'Áp dụng' }));

    await waitFor(() =>
      expect(lastQuery(fetchMock)).toEqual({
        group: 'ALL',
        period: 'CUSTOM',
        from: '2026-12-01',
        to: '2026-12-05',
        page: '1',
      }),
    );
    expect(button('01/12 – 05/12/2026')).toHaveAttribute('aria-pressed', 'true');

    // Bấm lại nút khoảng ngày thì mở hộp để đổi khoảng.
    await user.click(button('01/12 – 05/12/2026'));
    expect(screen.getByRole('dialog', { name: 'Chọn khoảng ngày' })).toBeInTheDocument();
  });

  it('bấm số trang thì gọi đúng trang', async () => {
    const { user, fetchMock } = renderPage();
    await rowOf('Hồ sơ bệnh nhân BN000001');

    await user.click(button('Trang 2'));

    await waitFor(() => expect(lastQuery(fetchMock)).toEqual({ ...DEFAULT_QUERY, page: '2' }));
  });

  it.each([
    ['', 'Không có hoạt động nào trong khoảng 17/12 – 23/12/2026.'],
    ['?period=TODAY', 'Không có hoạt động nào trong ngày 23/12/2026.'],
    [
      '?period=CUSTOM&from=2026-12-01&to=2026-12-05',
      'Không có hoạt động nào trong khoảng 01/12 – 05/12/2026.',
    ],
  ])('không có kết quả (%s) thì nêu khoảng ngày đang lọc', async (query, description) => {
    renderPage({ [LIST]: { status: 200, body: emptyBody } }, `/admin/nhat-ky${query}`);

    expect(
      await screen.findByRole('heading', { name: 'Không có hoạt động nào trong khoảng này' }),
    ).toBeInTheDocument();
    expect(screen.getByText(description)).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Phân trang' })).not.toBeInTheDocument();
  });

  it('"Đặt lại bộ lọc" đưa nhóm, kỳ và người thực hiện về mặc định', async () => {
    const { user, fetchMock } = renderPage(
      { [LIST]: { status: 200, body: emptyBody } },
      '/admin/nhat-ky?group=CATALOG&period=TODAY&actorUserId=7',
    );

    await user.click(await screen.findByRole('button', { name: 'Đặt lại bộ lọc' }));

    await waitFor(() => expect(lastQuery(fetchMock)).toEqual(DEFAULT_QUERY));
  });

  it('địa chỉ có giá trị lạ thì dùng mặc định', async () => {
    const { fetchMock } = renderPage(
      {},
      '/admin/nhat-ky?group=KHAC&period=CUSTOM&from=2026-12-09&to=2026-12-01&actorUserId=x&page=0',
    );
    await rowOf('Hồ sơ bệnh nhân BN000001');

    expect(lastQuery(fetchMock)).toEqual(DEFAULT_QUERY);
  });

  it('trang trong địa chỉ vượt quá trang cuối thì lùi về trang cuối', async () => {
    const { fetchMock } = renderPage(
      {
        [LIST]: ({ url }) => ({
          status: 200,
          body: url.includes('page=9')
            ? listBody({ items: [], page: 9, total: 12 })
            : listBody({ page: 2, total: 12 }),
        }),
      },
      '/admin/nhat-ky?page=9',
    );

    await waitFor(() => expect(lastQuery(fetchMock)).toEqual({ ...DEFAULT_QUERY, page: '2' }));
  });

  it('lỗi tải thì báo lỗi và cho thử lại', async () => {
    renderPage({ [LIST]: apiError(500, 'INTERNAL_ERROR') });

    expect(await screen.findByRole('button', { name: 'Thử lại' })).toBeInTheDocument();
  });
});
