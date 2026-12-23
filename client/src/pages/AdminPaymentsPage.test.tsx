import { screen, waitFor, within } from '@testing-library/react';
import { useLocation } from 'react-router-dom';
import { describe, expect, it, type Mock } from 'vitest';
import type { AdminPayment, AdminPaymentsResponse } from '../api/types';
import { apiError, type MockApiRoutes } from '../test/mockApi';
import { renderWithProviders } from '../test/render';
import { AdminPaymentsPage } from './AdminPaymentsPage';

const paidRow: AdminPayment = {
  id: 61650,
  code: 'GD-2026-061650',
  // 08:40 giờ Việt Nam.
  paidAt: '2026-12-21T01:40:00.000Z',
  appointmentCode: 'LK-2026-055450',
  specialty: { id: 1, name: 'Tiêu hóa' },
  patientCode: 'BN000002',
  amount: 150_000,
  status: 'PAID',
  isOldPrice: false,
};

const ITEMS: AdminPayment[] = [
  paidRow,
  {
    ...paidRow,
    id: 61649,
    code: 'GD-2026-061649',
    // Đã sang ngày 21 theo giờ Việt Nam dù giờ UTC còn là ngày 20.
    paidAt: '2026-12-20T17:05:00.000Z',
    appointmentCode: 'LK-2026-055449',
    specialty: { id: 6, name: 'Thần kinh' },
    amount: 250_000,
    status: 'REFUNDED',
    isOldPrice: true,
  },
];

const SUMMARY: AdminPaymentsResponse['summary'] = {
  netRevenue: 205_500_000,
  netRevenueChange: 5.8,
  paidCount: 1230,
  paidRate: 91.1,
  refundedCount: 120,
  refundedRate: 8.9,
  refundedAmount: 20_000_000,
};

const listBody = (overrides: Partial<AdminPaymentsResponse> = {}): AdminPaymentsResponse => ({
  summary: SUMMARY,
  items: ITEMS,
  page: 1,
  pageSize: 8,
  total: 1350,
  ...overrides,
});

const LIST = 'GET /api/admin/payments';
const SPECIALTIES = 'GET /api/admin/specialties';

const API: MockApiRoutes = {
  [LIST]: ({ url }) => ({
    body: listBody({ page: Number(new URL(url, 'http://localhost').searchParams.get('page')) }),
  }),
  [SPECIALTIES]: {
    body: {
      items: [
        { id: 1, name: 'Tiêu hóa' },
        { id: 6, name: 'Thần kinh' },
      ],
    },
  },
};

function LocationSearch() {
  return <output data-testid="search">{useLocation().search}</output>;
}

function renderPage(api: MockApiRoutes = {}, route = '/admin/thanh-toan') {
  return renderWithProviders(
    <>
      <AdminPaymentsPage />
      <LocationSearch />
    </>,
    { route, path: '/admin/thanh-toan', api: { ...API, ...api } },
  );
}

/** Tham số của lần gọi danh sách giao dịch gần nhất. */
function lastQuery(fetchMock: Mock<typeof fetch>) {
  const urls = fetchMock.mock.calls
    .map(([input]) => String(input))
    .filter((url) => url.startsWith('/api/admin/payments'));
  return Object.fromEntries(new URL(urls.at(-1)!, 'http://localhost').searchParams);
}

const DEFAULT_QUERY = { status: 'ALL', period: 'WEEK', page: '1' };

const loaded = () => screen.findByText('GD-2026-061650');
const card = (name: string) => screen.getByRole('group', { name });
const addressBar = () => screen.getByTestId('search');
const buttonIn = (group: string, name: string) =>
  within(screen.getByRole('group', { name: group })).getByRole('button', { name });
const cellsOf = (code: string) =>
  within(screen.getByText(code).closest('tr')!)
    .getAllByRole('cell')
    .map((cell) => cell.textContent);
const dialog = () => screen.getByRole('dialog', { name: 'Chọn khoảng ngày' });

/** Ô ngày của trình duyệt chỉ nhận giá trị đầy đủ nên gõ một lần. */
async function fillRange(user: ReturnType<typeof renderPage>['user'], from: string, to: string) {
  for (const [label, value] of [
    ['Từ ngày', from],
    ['Đến ngày', to],
  ] as const) {
    const input = within(dialog()).getByLabelText(label);
    await user.clear(input);
    if (value) await user.type(input, value);
  }
  await user.click(within(dialog()).getByRole('button', { name: 'Áp dụng' }));
}

describe('client/src/pages/AdminPaymentsPage.tsx · danh sách', () => {
  it('gọi mặc định tuần này, mọi trạng thái, trang 1', async () => {
    const { fetchMock } = renderPage();
    await loaded();

    expect(lastQuery(fetchMock)).toEqual(DEFAULT_QUERY);
    expect(addressBar()).toHaveTextContent(/^$/);
  });

  it('bốn thẻ số: tiền có dấu chấm, mức thay đổi, tỷ lệ và số phiếu hoàn', async () => {
    renderPage();
    await loaded();

    expect(card('Tổng thu thực nhận')).toHaveTextContent('205.500.000 đ+5,8% ▲');
    expect(card('Giao dịch thành công')).toHaveTextContent('1.23091,1%');
    expect(card('Đã hủy · Hoàn tiền')).toHaveTextContent('1208,9%');
    expect(card('Đã hoàn tiền')).toHaveTextContent('20.000.000 đ120 phiếu');
  });

  it('không so được kỳ trước và chưa có giao dịch thì không hiện chip', async () => {
    const summary = {
      netRevenue: 0,
      netRevenueChange: null,
      paidCount: 0,
      paidRate: 0,
      refundedCount: 0,
      refundedRate: 0,
      refundedAmount: 0,
    };
    renderPage({ [LIST]: { body: listBody({ summary, items: [], total: 0 }) } });
    await screen.findByText('Không tìm thấy giao dịch');

    expect(card('Tổng thu thực nhận')).toHaveTextContent(/^Tổng thu thực nhận0 đ$/);
    expect(card('Giao dịch thành công')).toHaveTextContent(/^Giao dịch thành công0$/);
    expect(card('Đã hủy · Hoàn tiền')).toHaveTextContent(/^Đã hủy · Hoàn tiền0$/);
    expect(card('Đã hoàn tiền')).toHaveTextContent(/^Đã hoàn tiền0 đ$/);
  });

  it('bảng 7 cột theo giờ Việt Nam, ghi giá cũ, chỉ xem', async () => {
    renderPage();
    await loaded();

    expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
      'Mã giao dịch',
      'Thời gian',
      'Mã phiếu',
      'Chuyên khoa',
      'Mã BN',
      'Số tiền',
      'Trạng thái',
    ]);
    expect(cellsOf('GD-2026-061650')).toEqual([
      'GD-2026-061650',
      '21/12/2026 08:40',
      'LK-2026-055450',
      'Tiêu hóa',
      'BN000002',
      '150.000 đ',
      'Đã thanh toán',
    ]);
    expect(cellsOf('GD-2026-061649')).toEqual([
      'GD-2026-061649',
      '21/12/2026 00:05',
      'LK-2026-055449',
      'Thần kinh',
      'BN000002',
      '250.000 đÁp dụng giá cũ',
      'Đã hủy · Hoàn tiền',
    ]);
    // Chỉ có 7 nút sắp xếp ở hàng tiêu đề, không có nút thao tác trên dòng.
    expect(within(screen.getByRole('table')).getAllByRole('button')).toHaveLength(7);
    expect(screen.getByText('Chỉ xem')).toBeInTheDocument();
    expect(
      screen.getByText('Hiển thị 1–8 trên 1.350 giao dịch trong tuần · Phiếu cũ giữ giá cũ'),
    ).toBeInTheDocument();
  });

  it('đang tải, tải lỗi thì hiện thông báo và thử lại được', async () => {
    let calls = 0;
    const { user } = renderPage({
      [LIST]: () => {
        calls += 1;
        return calls === 1
          ? apiError(500, 'INTERNAL_ERROR', 'Máy chủ gặp lỗi.')
          : { body: listBody() };
      },
    });
    expect(screen.getByText('Đang tải danh sách…')).toHaveAttribute('role', 'status');

    expect(await screen.findByRole('alert')).toHaveTextContent('Máy chủ gặp lỗi.');
    expect(card('Tổng thu thực nhận')).toHaveTextContent('—');
    await user.click(screen.getByRole('button', { name: 'Thử lại' }));

    expect(await loaded()).toBeInTheDocument();
  });
});

describe('client/src/pages/AdminPaymentsPage.tsx · bộ lọc', () => {
  it('lọc trạng thái gửi đúng tham số, giữ trên địa chỉ trang và về trang 1', async () => {
    const { user, fetchMock } = renderPage({}, '/admin/thanh-toan?page=2');
    await loaded();

    await user.click(buttonIn('Trạng thái', 'Đã hủy'));

    await waitFor(() =>
      expect(lastQuery(fetchMock)).toEqual({ ...DEFAULT_QUERY, status: 'REFUNDED' }),
    );
    expect(addressBar()).toHaveTextContent('?status=REFUNDED');
    expect(buttonIn('Trạng thái', 'Đã hủy')).toHaveAttribute('aria-pressed', 'true');

    await user.click(buttonIn('Trạng thái', 'Đã thanh toán'));
    await waitFor(() => expect(lastQuery(fetchMock).status).toBe('PAID'));
  });

  it('kỳ tháng này đổi tham số và dòng dưới bảng', async () => {
    const { user, fetchMock } = renderPage();
    await loaded();

    await user.click(buttonIn('Kỳ', 'Tháng này'));

    await waitFor(() =>
      expect(lastQuery(fetchMock)).toEqual({ ...DEFAULT_QUERY, period: 'MONTH' }),
    );
    expect(addressBar()).toHaveTextContent('?period=MONTH');
    expect(screen.getByText(/trong tháng · Phiếu cũ giữ giá cũ$/)).toBeInTheDocument();
  });

  it('kỳ tùy chọn: chọn khoảng ngày rồi mới gọi, hiện khoảng đã chọn', async () => {
    const { user, fetchMock } = renderPage();
    await loaded();

    await user.click(buttonIn('Kỳ', 'Tùy chọn'));
    // Chưa áp dụng thì vẫn là kỳ cũ.
    expect(lastQuery(fetchMock)).toEqual(DEFAULT_QUERY);
    await fillRange(user, '2026-12-01', '2026-12-05');

    await waitFor(() =>
      expect(lastQuery(fetchMock)).toEqual({
        ...DEFAULT_QUERY,
        period: 'CUSTOM',
        from: '2026-12-01',
        to: '2026-12-05',
      }),
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(addressBar()).toHaveTextContent('?period=CUSTOM&from=2026-12-01&to=2026-12-05');
    expect(buttonIn('Kỳ', '01/12 – 05/12/2026')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/từ 01\/12\/2026 đến 05\/12\/2026 · Phiếu cũ/)).toBeInTheDocument();

    // Mở lại thì giữ khoảng đang chọn; hủy thì không đổi gì.
    await user.click(buttonIn('Kỳ', '01/12 – 05/12/2026'));
    expect(within(dialog()).getByLabelText('Từ ngày')).toHaveValue('2026-12-01');
    await user.click(within(dialog()).getByRole('button', { name: 'Hủy' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(buttonIn('Kỳ', 'Tuần này'));
    await waitFor(() => expect(lastQuery(fetchMock)).toEqual(DEFAULT_QUERY));
    expect(addressBar()).toHaveTextContent(/^$/);
  });

  it('chọn chuyên khoa thì gửi specialtyId và nút ghi tên khoa', async () => {
    const { user, fetchMock } = renderPage();
    await loaded();
    const select = screen.getByRole('combobox', { name: 'Chuyên khoa' });
    await waitFor(() =>
      expect(
        within(select)
          .getAllByRole('option')
          .map((option) => option.textContent),
      ).toEqual(['Tất cả chuyên khoa', 'Tiêu hóa', 'Thần kinh']),
    );

    await user.selectOptions(select, '6');

    await waitFor(() =>
      expect(lastQuery(fetchMock)).toEqual({ ...DEFAULT_QUERY, specialtyId: '6' }),
    );
    expect(addressBar()).toHaveTextContent('?specialtyId=6');
  });

  it('gõ tìm thì gửi q sau khi ngừng gõ', async () => {
    const { user, fetchMock } = renderPage({}, '/admin/thanh-toan?page=3');
    await loaded();

    await user.type(
      screen.getByRole('searchbox', { name: 'Tìm mã GD, phiếu' }),
      ' GD-2026-061650 ',
    );

    await waitFor(() =>
      expect(lastQuery(fetchMock)).toEqual({ ...DEFAULT_QUERY, q: 'GD-2026-061650' }),
    );
    expect(addressBar()).toHaveTextContent('?q=GD-2026-061650');
  });

  it('bấm tiêu đề cột để sắp xếp, bấm lần nữa thì đảo chiều', async () => {
    const { user, fetchMock } = renderPage({}, '/admin/thanh-toan?page=2');
    await loaded();

    for (const [header, sort] of [
      ['Mã giao dịch', 'code'],
      ['Thời gian', 'paidAt'],
      ['Mã phiếu', 'appointmentCode'],
      ['Chuyên khoa', 'specialty'],
      ['Mã BN', 'patientCode'],
      ['Số tiền', 'amount'],
      ['Trạng thái', 'status'],
    ] as const) {
      await user.click(within(screen.getByRole('table')).getByRole('button', { name: header }));
      await waitFor(() =>
        expect(lastQuery(fetchMock)).toEqual({ ...DEFAULT_QUERY, sort, order: 'asc' }),
      );
    }

    await user.click(within(screen.getByRole('table')).getByRole('button', { name: 'Trạng thái' }));
    await waitFor(() => expect(lastQuery(fetchMock).order).toBe('desc'));
    expect(screen.getByRole('columnheader', { name: 'Trạng thái' })).toHaveAttribute(
      'aria-sort',
      'descending',
    );
  });

  it('chuyển trang giữ nguyên bộ lọc', async () => {
    const { user, fetchMock } = renderPage({}, '/admin/thanh-toan?status=PAID');
    await loaded();

    await user.click(screen.getByRole('button', { name: 'Trang 2' }));

    await waitFor(() =>
      expect(lastQuery(fetchMock)).toEqual({ ...DEFAULT_QUERY, status: 'PAID', page: '2' }),
    );
    expect(addressBar()).toHaveTextContent('?status=PAID&page=2');
  });

  it('đọc bộ lọc từ địa chỉ trang, giá trị lạ thì bỏ qua', async () => {
    const { fetchMock } = renderPage(
      {},
      '/admin/thanh-toan?status=LA&period=CUSTOM&from=2026-12-05&to=2026-12-01&specialtyId=-2&sort=x&page=0',
    );
    await loaded();

    expect(lastQuery(fetchMock)).toEqual(DEFAULT_QUERY);
  });

  it('địa chỉ trỏ quá trang cuối thì lùi về trang cuối', async () => {
    const { fetchMock } = renderPage(
      {
        [LIST]: ({ url }) => {
          const page = Number(new URL(url, 'http://localhost').searchParams.get('page'));
          return { body: listBody({ items: page > 2 ? [] : ITEMS, page, total: 10 }) };
        },
      },
      '/admin/thanh-toan?page=9',
    );

    await waitFor(() => expect(lastQuery(fetchMock).page).toBe('2'));
    expect(await loaded()).toBeInTheDocument();
  });

  it('không có kết quả thì hiện màn trống và đặt lại được bộ lọc', async () => {
    const { user, fetchMock } = renderPage(
      {
        [LIST]: ({ url }) => {
          const status = new URL(url, 'http://localhost').searchParams.get('status');
          return {
            body: status === 'ALL' ? listBody() : listBody({ items: [], total: 0 }),
          };
        },
      },
      '/admin/thanh-toan?status=REFUNDED&q=abc',
    );
    await screen.findByText('Không tìm thấy giao dịch');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Phân trang' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Đặt lại bộ lọc' }));

    await loaded();
    expect(lastQuery(fetchMock)).toEqual(DEFAULT_QUERY);
    expect(screen.getByRole('searchbox', { name: 'Tìm mã GD, phiếu' })).toHaveValue('');
  });
});
