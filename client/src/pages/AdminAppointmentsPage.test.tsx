import { screen, waitFor, within } from '@testing-library/react';
import { useLocation } from 'react-router-dom';
import { describe, expect, it, type Mock } from 'vitest';
import type { AdminAppointment, AdminAppointmentsResponse } from '../api/types';
import { apiError, type MockApiRoutes } from '../test/mockApi';
import { renderWithProviders } from '../test/render';
import { AdminAppointmentsPage } from './AdminAppointmentsPage';

const waitingRow: AdminAppointment = {
  id: 55450,
  code: 'LK-2026-055450',
  date: '2026-12-22',
  timeSlot: '07:00',
  specialty: { id: 1, name: 'Tiêu hóa' },
  doctor: { id: 11, fullName: 'Nguyễn Văn An', title: 'BS.' },
  patientCode: 'BN000002',
  price: 150_000,
  status: 'WAITING',
};
const row = (
  id: number,
  status: AdminAppointment['status'],
  overrides: Partial<AdminAppointment> = {},
): AdminAppointment => ({
  ...waitingRow,
  id,
  code: `LK-2026-0${id}`,
  status,
  ...overrides,
});

const ITEMS = [
  waitingRow,
  row(55449, 'ARRIVED', {
    timeSlot: '09:00',
    specialty: { id: 6, name: 'Thần kinh' },
    doctor: { id: 61, fullName: 'Trịnh Minh Khôi', title: 'ThS. BS.' },
    price: 300_000,
  }),
  row(55448, 'IN_PROGRESS'),
  row(55447, 'COMPLETED'),
  row(55446, 'NO_SHOW'),
  row(55445, 'CANCELLED'),
];

const SUMMARY: AdminAppointmentsResponse['summary'] = {
  from: '2026-12-21',
  to: '2026-12-27',
  total: 1350,
  totalChange: 5.1,
  waiting: 1186,
  completed: 44,
  noShowOrCancelled: 120,
};

const listBody = (
  overrides: Partial<AdminAppointmentsResponse> = {},
): AdminAppointmentsResponse => ({
  summary: SUMMARY,
  items: ITEMS,
  page: 1,
  pageSize: 8,
  total: 1350,
  ...overrides,
});

const LIST = 'GET /api/admin/appointments';
const SPECIALTIES = 'GET /api/admin/specialties';
const DOCTORS = 'GET /api/admin/doctors';

/** Trả đúng kỳ và trang được hỏi để kiểm tra chữ đổi theo dữ liệu. */
const listRoute: MockApiRoutes[string] = ({ url }) => {
  const params = new URL(url, 'http://localhost').searchParams;
  const period = params.get('period');
  const range =
    period === 'MONTH'
      ? { from: '2026-12-01', to: '2026-12-31' }
      : period === 'CUSTOM'
        ? { from: params.get('from')!, to: params.get('to')! }
        : { from: SUMMARY.from, to: SUMMARY.to };
  return {
    body: listBody({ summary: { ...SUMMARY, ...range }, page: Number(params.get('page')) }),
  };
};

const API: MockApiRoutes = {
  [LIST]: listRoute,
  [SPECIALTIES]: {
    body: {
      items: [
        { id: 1, name: 'Tiêu hóa' },
        { id: 6, name: 'Thần kinh' },
      ],
    },
  },
  [DOCTORS]: ({ url }) => {
    const all = [
      { doctorId: 11, fullName: 'Nguyễn Văn An', title: 'BS.', specialty: { id: 1 } },
      { doctorId: 61, fullName: 'Trịnh Minh Khôi', title: 'ThS. BS.', specialty: { id: 6 } },
    ];
    const specialtyId = new URL(url, 'http://localhost').searchParams.get('specialtyId');
    return {
      body: {
        items: all.filter((d) => !specialtyId || d.specialty.id === Number(specialtyId)),
      },
    };
  },
};

function LocationSearch() {
  return <output data-testid="search">{useLocation().search}</output>;
}

function renderPage(api: MockApiRoutes = {}, route = '/admin/lich-dat-kham') {
  return renderWithProviders(
    <>
      <AdminAppointmentsPage />
      <LocationSearch />
    </>,
    { route, path: '/admin/lich-dat-kham', api: { ...API, ...api } },
  );
}

/** Tham số của lần gọi danh sách lịch gần nhất. */
function lastQuery(fetchMock: Mock<typeof fetch>) {
  const urls = fetchMock.mock.calls
    .map(([input]) => String(input))
    .filter((url) => url.startsWith('/api/admin/appointments'));
  return Object.fromEntries(new URL(urls.at(-1)!, 'http://localhost').searchParams);
}

const DEFAULT_QUERY = { status: 'ALL', period: 'WEEK', page: '1' };

const loaded = () => screen.findByText('LK-2026-055450');
const card = (name: string) => screen.getByRole('group', { name });
const addressBar = () => screen.getByTestId('search');
const select = (name: string) => screen.getByRole('combobox', { name });
const optionsOf = (name: string) =>
  within(select(name))
    .getAllByRole('option')
    .map((option) => option.textContent);
const statusButton = (name: string) =>
  within(screen.getByRole('group', { name: 'Trạng thái' })).getByRole('button', { name });
const cellsOf = (code: string) =>
  within(screen.getByText(code).closest('tr')!)
    .getAllByRole('cell')
    .map((cell) => cell.textContent);
const dialog = () => screen.getByRole('dialog', { name: 'Chọn khoảng ngày' });

async function openRangeDialog(user: ReturnType<typeof renderPage>['user']) {
  await user.selectOptions(select('Kỳ'), 'PICK');
  return dialog();
}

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

describe('client/src/pages/AdminAppointmentsPage.tsx · danh sách', () => {
  it('gọi mặc định tuần này, mọi trạng thái, trang 1', async () => {
    const { fetchMock } = renderPage();
    await loaded();

    expect(lastQuery(fetchMock)).toEqual(DEFAULT_QUERY);
    expect(addressBar()).toHaveTextContent(/^$/);
  });

  it('bốn thẻ số của tuần: thay đổi, khoảng ngày làm việc và tỷ lệ', async () => {
    renderPage();
    await loaded();

    expect(card('Tổng phiếu tuần này')).toHaveTextContent('1.350+5,1% ▲');
    expect(card('Chờ khám')).toHaveTextContent('1.18621–25/12');
    expect(card('Hoàn tất')).toHaveTextContent('443,3%');
    expect(card('Vắng / Đã hủy')).toHaveTextContent('1208,9%');
  });

  it('không so được kỳ trước và chưa có phiếu thì không hiện chip', async () => {
    const summary = {
      ...SUMMARY,
      total: 0,
      totalChange: null,
      waiting: 0,
      completed: 0,
      noShowOrCancelled: 0,
    };
    renderPage({ [LIST]: { body: listBody({ summary, items: [], total: 0 }) } });
    await screen.findByText('Không tìm thấy lịch đặt khám');

    expect(card('Tổng phiếu tuần này')).toHaveTextContent(/^Tổng phiếu tuần này0$/);
    expect(card('Hoàn tất')).toHaveTextContent(/^Hoàn tất0$/);
    expect(card('Vắng / Đã hủy')).toHaveTextContent(/^Vắng \/ Đã hủy0$/);
  });

  it('bảng 7 cột, mỗi dòng đủ thông tin và không có tên người bệnh hay nút thao tác', async () => {
    renderPage();
    await loaded();

    expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
      'Mã phiếu',
      'Ngày & khung giờ',
      'Chuyên khoa',
      'Bác sĩ',
      'Mã BN',
      'Giá khám',
      'Trạng thái',
    ]);
    expect(cellsOf('LK-2026-055450')).toEqual([
      'LK-2026-055450',
      '22/12/2026 · 07:00–09:00',
      'Tiêu hóa',
      'BS. Nguyễn Văn An',
      'BN000002',
      '150.000 đ',
      'Chờ khám',
    ]);
    expect(cellsOf('LK-2026-055449')).toEqual([
      'LK-2026-055449',
      '22/12/2026 · 09:00–11:00',
      'Thần kinh',
      'ThS. BS. Trịnh Minh Khôi',
      'BN000002',
      '300.000 đ',
      'Đã đến',
    ]);
    expect(cellsOf('LK-2026-055448').at(-1)).toBe('Đang khám');
    expect(cellsOf('LK-2026-055447').at(-1)).toBe('Hoàn tất');
    expect(cellsOf('LK-2026-055446').at(-1)).toBe('Vắng');
    expect(cellsOf('LK-2026-055445').at(-1)).toBe('Đã hủy');
    expect(within(screen.getByRole('table')).queryAllByRole('cell')).toHaveLength(6 * 7);
    expect(within(screen.getByRole('table')).getAllByRole('button')).toHaveLength(7);
    expect(screen.getByText('Chỉ xem')).toBeInTheDocument();
    expect(
      screen.getByText('Hiển thị 1–8 trên 1.350 lịch đặt khám trong tuần'),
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
    expect(card('Tổng phiếu tuần này')).toHaveTextContent('—');
    await user.click(screen.getByRole('button', { name: 'Thử lại' }));

    expect(await loaded()).toBeInTheDocument();
  });
});

describe('client/src/pages/AdminAppointmentsPage.tsx · bộ lọc', () => {
  it('lọc trạng thái gửi đúng tham số, giữ trên địa chỉ trang và về trang 1', async () => {
    const { user, fetchMock } = renderPage({}, '/admin/lich-dat-kham?page=2');
    await loaded();

    await user.click(statusButton('Đã hủy'));

    await waitFor(() =>
      expect(lastQuery(fetchMock)).toEqual({ ...DEFAULT_QUERY, status: 'CANCELLED' }),
    );
    expect(addressBar()).toHaveTextContent('?status=CANCELLED');
    expect(statusButton('Đã hủy')).toHaveAttribute('aria-pressed', 'true');

    for (const [name, status] of [
      ['Chờ khám', 'WAITING'],
      ['Hoàn tất', 'COMPLETED'],
      ['Vắng', 'NO_SHOW'],
    ] as const) {
      await user.click(statusButton(name));
      await waitFor(() => expect(lastQuery(fetchMock).status).toBe(status));
    }
  });

  it('chọn chuyên khoa thì danh sách bác sĩ thu lại theo khoa', async () => {
    const { user, fetchMock } = renderPage();
    await loaded();
    await waitFor(() =>
      expect(optionsOf('Bác sĩ')).toEqual([
        'Tất cả bác sĩ',
        'BS. Nguyễn Văn An',
        'ThS. BS. Trịnh Minh Khôi',
      ]),
    );
    expect(optionsOf('Chuyên khoa')).toEqual(['Tất cả chuyên khoa', 'Tiêu hóa', 'Thần kinh']);

    await user.selectOptions(select('Chuyên khoa'), '6');

    await waitFor(() =>
      expect(lastQuery(fetchMock)).toEqual({ ...DEFAULT_QUERY, specialtyId: '6' }),
    );
    await waitFor(() =>
      expect(optionsOf('Bác sĩ')).toEqual(['Tất cả bác sĩ', 'ThS. BS. Trịnh Minh Khôi']),
    );

    await user.selectOptions(select('Bác sĩ'), '61');
    await waitFor(() =>
      expect(lastQuery(fetchMock)).toEqual({ ...DEFAULT_QUERY, specialtyId: '6', doctorId: '61' }),
    );
    expect(addressBar()).toHaveTextContent('?specialtyId=6&doctorId=61');

    // Đổi khoa thì bỏ bác sĩ đã chọn vì người đó có thể không thuộc khoa mới.
    await user.selectOptions(select('Chuyên khoa'), '1');
    await waitFor(() =>
      expect(lastQuery(fetchMock)).toEqual({ ...DEFAULT_QUERY, specialtyId: '1' }),
    );
  });

  it('kỳ tháng này đổi tham số, nhãn thẻ, khoảng ngày và dòng dưới bảng', async () => {
    const { user, fetchMock } = renderPage();
    await loaded();
    expect(optionsOf('Kỳ')).toEqual(['Tuần này', 'Tháng này', 'Tùy chọn']);

    await user.selectOptions(select('Kỳ'), 'MONTH');

    await waitFor(() =>
      expect(lastQuery(fetchMock)).toEqual({ ...DEFAULT_QUERY, period: 'MONTH' }),
    );
    expect(addressBar()).toHaveTextContent('?period=MONTH');
    await waitFor(() => expect(card('Chờ khám')).toHaveTextContent('01–31/12'));
    expect(card('Tổng phiếu tháng này')).toBeInTheDocument();
    expect(screen.getByText(/trong tháng$/)).toBeInTheDocument();
  });

  it('kỳ tùy chọn: chọn khoảng ngày rồi mới gọi, hiện khoảng đã chọn', async () => {
    const { user, fetchMock } = renderPage();
    await loaded();

    await openRangeDialog(user);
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
    expect(optionsOf('Kỳ')).toEqual([
      'Tuần này',
      'Tháng này',
      '01/12 – 05/12/2026',
      'Tùy chọn khác…',
    ]);
    expect(select('Kỳ')).toHaveValue('CUSTOM');
    expect(card('Tổng phiếu trong khoảng')).toBeInTheDocument();
    await waitFor(() => expect(card('Chờ khám')).toHaveTextContent('01–05/12'));
    expect(screen.getByText(/từ 01\/12\/2026 đến 05\/12\/2026$/)).toBeInTheDocument();
  });

  it('hộp chọn khoảng ngày báo lỗi đúng ô và hủy được', async () => {
    const { user, fetchMock } = renderPage();
    await loaded();
    await openRangeDialog(user);

    await fillRange(user, '', '');
    expect(within(dialog()).getByLabelText('Từ ngày')).toHaveAccessibleDescription(
      'Chọn ngày bắt đầu.',
    );
    expect(within(dialog()).getByLabelText('Đến ngày')).toHaveAccessibleDescription(
      'Chọn ngày kết thúc.',
    );

    await fillRange(user, '2026-12-05', '2026-12-01');
    expect(within(dialog()).getByLabelText('Đến ngày')).toHaveAccessibleDescription(
      'Ngày kết thúc phải từ ngày bắt đầu trở đi.',
    );

    await fillRange(user, '2025-01-01', '2026-01-02');
    expect(within(dialog()).getByLabelText('Đến ngày')).toHaveAccessibleDescription(
      'Khoảng ngày tối đa 366 ngày.',
    );
    expect(lastQuery(fetchMock)).toEqual(DEFAULT_QUERY);

    await user.click(within(dialog()).getByRole('button', { name: 'Hủy' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(select('Kỳ')).toHaveValue('WEEK');
  });

  it('đang lọc tùy chọn thì mở lại hộp với khoảng đang chọn', async () => {
    const { user } = renderPage(
      {},
      '/admin/lich-dat-kham?period=CUSTOM&from=2026-12-01&to=2026-12-05',
    );
    await loaded();

    await openRangeDialog(user);

    expect(within(dialog()).getByLabelText('Từ ngày')).toHaveValue('2026-12-01');
    expect(within(dialog()).getByLabelText('Đến ngày')).toHaveValue('2026-12-05');
  });

  it('gõ tìm thì gửi q sau khi ngừng gõ', async () => {
    const { user, fetchMock } = renderPage({}, '/admin/lich-dat-kham?page=3');
    await loaded();

    await user.type(screen.getByRole('searchbox', { name: 'Tìm mã phiếu, BN' }), ' BN000002 ');

    await waitFor(() => expect(lastQuery(fetchMock)).toEqual({ ...DEFAULT_QUERY, q: 'BN000002' }));
    expect(addressBar()).toHaveTextContent('?q=BN000002');
  });

  it('bấm tiêu đề cột để sắp xếp, bấm lại để đảo chiều', async () => {
    const { user, fetchMock } = renderPage({}, '/admin/lich-dat-kham?page=2');
    await loaded();
    const header = (name: string) => screen.getByRole('columnheader', { name });
    const sortBy = (name: string) => user.click(within(header(name)).getByRole('button'));

    // Mặc định máy chủ đã xếp mã phiếu giảm dần nên lần bấm đầu là tăng dần.
    await sortBy('Mã phiếu');
    await waitFor(() =>
      expect(lastQuery(fetchMock)).toEqual({ ...DEFAULT_QUERY, sort: 'code', order: 'asc' }),
    );
    expect(header('Mã phiếu')).toHaveAttribute('aria-sort', 'ascending');
    expect(addressBar()).toHaveTextContent('?sort=code&order=asc');

    await sortBy('Mã phiếu');
    await waitFor(() => expect(lastQuery(fetchMock).order).toBe('desc'));

    for (const [name, sort] of [
      ['Ngày & khung giờ', 'date'],
      ['Chuyên khoa', 'specialty'],
      ['Bác sĩ', 'doctor'],
      ['Mã BN', 'patientCode'],
      ['Giá khám', 'price'],
      ['Trạng thái', 'status'],
    ] as const) {
      await sortBy(name);
      await waitFor(() =>
        expect(lastQuery(fetchMock)).toEqual({ ...DEFAULT_QUERY, sort, order: 'asc' }),
      );
    }
  });

  it('chuyển trang gửi page và ghi lên địa chỉ trang', async () => {
    const { user, fetchMock } = renderPage({}, '/admin/lich-dat-kham?status=WAITING');
    await loaded();

    await user.click(screen.getByRole('button', { name: 'Trang 2' }));

    await waitFor(() =>
      expect(lastQuery(fetchMock)).toEqual({ status: 'WAITING', period: 'WEEK', page: '2' }),
    );
    expect(addressBar()).toHaveTextContent('?status=WAITING&page=2');
    expect(await screen.findByText(/^Hiển thị 9–16 trên 1\.350/)).toBeInTheDocument();
  });

  it('đọc lại mọi bộ lọc từ địa chỉ trang', async () => {
    const { fetchMock } = renderPage(
      {},
      '/admin/lich-dat-kham?status=NO_SHOW&period=MONTH&specialtyId=6&doctorId=61&q=LK&sort=price&order=asc&page=2',
    );
    await loaded();

    expect(lastQuery(fetchMock)).toEqual({
      status: 'NO_SHOW',
      period: 'MONTH',
      specialtyId: '6',
      doctorId: '61',
      q: 'LK',
      sort: 'price',
      order: 'asc',
      page: '2',
    });
    expect(statusButton('Vắng')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('searchbox')).toHaveValue('LK');
    await waitFor(() => expect(select('Bác sĩ')).toHaveValue('61'));
  });

  it.each([
    '?status=X&period=YEAR&specialtyId=abc&doctorId=-1&sort=name&order=up&page=0',
    '?period=CUSTOM',
    '?period=CUSTOM&from=2026-12-05&to=2026-12-01',
    '?period=CUSTOM&from=2026-13-01&to=2026-12-01',
    '?period=CUSTOM&from=2024-01-01&to=2026-12-01',
  ])('giá trị lạ trên địa chỉ trang (%s) thì dùng mặc định', async (query) => {
    const { fetchMock } = renderPage({}, `/admin/lich-dat-kham${query}`);
    await loaded();

    expect(lastQuery(fetchMock)).toEqual(DEFAULT_QUERY);
  });

  it('không có kết quả thì hiện màn trống, đặt lại bộ lọc đưa về mặc định', async () => {
    const { user, fetchMock } = renderPage(
      {
        [LIST]: ({ url }) => ({
          body: url.includes('status=COMPLETED') ? listBody({ items: [], total: 0 }) : listBody(),
        }),
      },
      '/admin/lich-dat-kham?status=COMPLETED&period=MONTH&q=abc',
    );
    expect(await screen.findByText('Không tìm thấy lịch đặt khám')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Phân trang' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Đặt lại bộ lọc' }));

    await waitFor(() => expect(lastQuery(fetchMock)).toEqual(DEFAULT_QUERY));
    expect(addressBar()).toHaveTextContent(/^$/);
    expect(screen.getByRole('searchbox')).toHaveValue('');
  });

  it('đang ở quá trang cuối thì lùi về trang cuối còn dữ liệu', async () => {
    const { fetchMock } = renderPage(
      {
        [LIST]: ({ url }) => ({
          body: url.includes('page=2')
            ? listBody({ total: 10, page: 2 })
            : listBody({ total: 10, page: 9, items: [] }),
        }),
      },
      '/admin/lich-dat-kham?page=9',
    );

    await waitFor(() => expect(lastQuery(fetchMock).page).toBe('2'));
    expect(await loaded()).toBeInTheDocument();
  });
});
