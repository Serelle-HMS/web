import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, type Mock, vi } from 'vitest';
import type {
  AdminAgeGroupStat,
  AdminUpcomingSchedule,
  AdminVisitsByMonth,
  User,
} from '../api/types';
import { apiError, type MockApiRoutes } from '../test/mockApi';
import { renderWithProviders } from '../test/render';
import { AdminDashboardPage } from './AdminDashboardPage';

const admin: User = {
  id: 1,
  email: 'admin@serelle.test',
  role: 'ADMIN',
  fullName: null,
  avatarUrl: null,
  hasProfile: false,
};

const CAPACITY_WEEK = 'GET /api/admin/stats/capacity?period=WEEK';
const CAPACITY_MONTH = 'GET /api/admin/stats/capacity?period=MONTH';
const PATIENTS_7 = 'GET /api/admin/stats/patients?period=LAST_7_DAYS';
const PATIENTS_30 = 'GET /api/admin/stats/patients?period=LAST_30_DAYS';
const RETURN_7 = 'GET /api/admin/stats/return-rate?period=LAST_7_DAYS';
const RETURN_30 = 'GET /api/admin/stats/return-rate?period=LAST_30_DAYS';
const VISITS_THIS_YEAR = 'GET /api/admin/stats/visits-by-month?year=2026';
const VISITS_LAST_YEAR = 'GET /api/admin/stats/visits-by-month?year=2025';
const SPECIALTY_7 = 'GET /api/admin/stats/visits-by-specialty?period=LAST_7_DAYS';
const SPECIALTY_30 = 'GET /api/admin/stats/visits-by-specialty?period=LAST_30_DAYS';
const UPCOMING_WEEK = 'GET /api/admin/stats/upcoming?period=WEEK';
const UPCOMING_NEXT = 'GET /api/admin/stats/upcoming?period=NEXT_WEEK';
const WEEKLY_6 = 'GET /api/admin/stats/patients-by-week?weeks=6';
const WEEKLY_12 = 'GET /api/admin/stats/patients-by-week?weeks=12';
const AGES = 'GET /api/admin/stats/age-groups';

/** Tháng 11 là số lớn nhất nên nằm ở đỉnh biểu đồ, tháng 1 bằng một nửa. */
function visits(year: number): AdminVisitsByMonth {
  const completed = [2500, 4000, 4500, 4200, 4600, 4700, 4400, 4800, 4900, 4850, 5000, 3000];
  return {
    year,
    months: completed.map((value, index) => ({
      month: index + 1,
      completed: value,
      cancelled: index === 10 ? 500 : 400,
    })),
    totalCompleted: 55450,
    totalCancelled: 6200,
    completedChange: 12.4,
    cancelledChange: -8.5,
  };
}

const specialtyRows = [
  { specialtyId: 1, name: 'Tiêu hóa', booked: 330, completed: 291 },
  { specialtyId: 2, name: 'Nội tiết', booked: 220, completed: 193 },
  { specialtyId: 3, name: 'Da liễu', booked: 0, completed: 0 },
];

const upcoming: AdminUpcomingSchedule[] = [
  {
    doctor: { id: 1, fullName: 'Nguyễn Văn An', title: 'BS.' },
    specialty: { id: 1, name: 'Tiêu hóa' },
    date: '2026-12-22',
    count: 52,
  },
  {
    doctor: { id: 2, fullName: 'Trịnh Minh Khôi', title: 'ThS. BS.' },
    specialty: { id: 6, name: 'Thần kinh' },
    date: '2026-12-23',
    count: 1038,
  },
];

const weeks = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    weekStart: `2026-10-${String(index + 1).padStart(2, '0')}`,
    newVisits: index === 0 ? 915 : 500,
    returnVisits: 250,
  }));

const ages: AdminAgeGroupStat[] = [
  { group: 'OVER_60', count: 3317, percent: 18, change: 4.1 },
  { group: '45_60', count: 4422, percent: 24, change: -1.5 },
  { group: '30_45', count: 4975, percent: 27, change: 8.2 },
  { group: '18_30', count: 4054, percent: 22, change: 0 },
  { group: 'UNDER_18', count: 1658, percent: 9, change: null },
];

const ROUTES: MockApiRoutes = {
  [CAPACITY_WEEK]: {
    body: {
      from: '2026-12-21',
      to: '2026-12-27',
      booked: 1350,
      capacity: 2700,
      rate: 50,
      bookedChange: 5.1,
      capacityChange: -10,
      acceptingDoctors: 12,
    },
  },
  [CAPACITY_MONTH]: {
    body: {
      from: '2026-12-01',
      to: '2026-12-31',
      booked: 5200,
      capacity: 12000,
      rate: 43.3,
      bookedChange: null,
      capacityChange: null,
      acceptingDoctors: 12,
    },
  },
  [PATIENTS_7]: { body: { totalProfiles: 18426, newProfiles: 486 } },
  [PATIENTS_30]: { body: { totalProfiles: 18426, newProfiles: 2010 } },
  [RETURN_7]: {
    body: {
      returnVisits: 440,
      totalVisits: 1350,
      rate: 32.6,
      updatedAt: '2026-12-21T01:45:00.000Z',
    },
  },
  [RETURN_30]: {
    body: {
      returnVisits: 1970,
      totalVisits: 2627,
      rate: 75,
      updatedAt: '2026-12-21T01:45:00.000Z',
    },
  },
  [VISITS_THIS_YEAR]: { body: visits(2026) },
  [VISITS_LAST_YEAR]: { body: { ...visits(2025), totalCompleted: 49000, completedChange: null } },
  [SPECIALTY_7]: { body: specialtyRows },
  [SPECIALTY_30]: { body: [{ ...specialtyRows[0], booked: 1200, completed: 900 }] },
  [UPCOMING_WEEK]: { body: upcoming },
  [UPCOMING_NEXT]: { body: [] },
  [WEEKLY_6]: { body: weeks(6) },
  [WEEKLY_12]: { body: weeks(12) },
  [AGES]: { body: ages },
};

function renderPage(api: MockApiRoutes = {}, now = '2026-12-21T08:45:00+07:00') {
  // Chỉ giả lập đồng hồ, giữ nguyên bộ hẹn giờ để React Query và userEvent chạy bình thường.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(now));
  return renderWithProviders(<AdminDashboardPage />, {
    route: '/admin',
    authUser: admin,
    api: { ...ROUTES, ...api },
  });
}

const tile = (name: string) => screen.getByRole('region', { name });
/** Chú giải của các điểm trên đường (getByTitle không tìm thấy <title> nằm trong <circle>). */
const dotTitles = (card: HTMLElement) =>
  Array.from(card.querySelectorAll('circle > title'), (title) => title.textContent ?? '');
const dotY = (card: HTMLElement, title: string) => {
  const found = Array.from(card.querySelectorAll('circle > title')).find(
    (node) => node.textContent === title,
  );
  return Number(found?.parentElement?.getAttribute('cy'));
};
/** Đường dẫn các lần gọi số liệu, theo đúng thứ tự. */
const statCalls = (fetchMock: Mock<typeof fetch>) =>
  fetchMock.mock.calls.map(([input]) => String(input)).filter((url) => url.includes('/stats/'));

async function pick(user: ReturnType<typeof renderPage>['user'], name: string, option: string) {
  await user.selectOptions(within(tile(name)).getByRole('combobox'), option);
}

describe('AdminDashboardPage (A1)', () => {
  it.each([
    ['2026-12-21T08:45:00+07:00', 'Chào buổi sáng, Quản trị viên!'],
    ['2026-12-21T12:00:00+07:00', 'Chào buổi chiều, Quản trị viên!'],
    ['2026-12-21T18:00:00+07:00', 'Chào buổi tối, Quản trị viên!'],
  ])('chào theo buổi lúc %s và ghi ngày hôm nay', async (now, greeting) => {
    renderPage({}, now);

    expect(await screen.findByText(greeting)).toBeInTheDocument();
    expect(screen.getByText('Thứ Hai, 21/12/2026')).toBeInTheDocument();
  });

  it('tải tám ô bằng tám lời gọi riêng với kỳ mặc định', async () => {
    const { fetchMock } = renderPage();

    await within(tile('Bệnh nhân theo nhóm tuổi')).findByText('Trên 60');

    expect(statCalls(fetchMock).sort()).toEqual(
      [
        '/api/admin/stats/age-groups',
        '/api/admin/stats/capacity?period=WEEK',
        '/api/admin/stats/patients-by-week?weeks=6',
        '/api/admin/stats/patients?period=LAST_7_DAYS',
        '/api/admin/stats/return-rate?period=LAST_7_DAYS',
        '/api/admin/stats/upcoming?period=WEEK',
        '/api/admin/stats/visits-by-month?year=2026',
        '/api/admin/stats/visits-by-specialty?period=LAST_7_DAYS',
      ].sort(),
    );
  });

  it('hiện trạng thái đang tải ở từng ô', () => {
    renderPage({ [CAPACITY_WEEK]: () => new Promise(() => {}) });

    expect(within(tile('Sức chứa phòng khám')).getByRole('status')).toHaveTextContent('Đang tải');
    expect(screen.getAllByRole('region')).toHaveLength(8);
  });

  it('báo lỗi trong đúng ô bị lỗi và tải lại được', async () => {
    let attempts = 0;
    const { user } = renderPage({
      [CAPACITY_WEEK]: () => {
        attempts += 1;
        return attempts === 1 ? apiError(500, 'INTERNAL_ERROR') : ROUTES[CAPACITY_WEEK];
      },
    } as MockApiRoutes);

    const capacity = () => tile('Sức chứa phòng khám');
    expect(await within(capacity()).findByRole('alert')).toBeInTheDocument();
    expect(await within(tile('Tổng số hồ sơ bệnh nhân')).findByText('18.426')).toBeInTheDocument();
    expect(screen.getAllByRole('alert')).toHaveLength(1);

    await user.click(within(capacity()).getByRole('button', { name: 'Thử lại' }));

    expect(await within(capacity()).findByText('50,0%')).toBeInTheDocument();
  });

  it('sức chứa: tỷ lệ, hai ô con kèm thay đổi và chiều của tỷ lệ', async () => {
    const { user } = renderPage();
    const card = () => tile('Sức chứa phòng khám');

    expect(await within(card()).findByText('50,0%')).toBeInTheDocument();
    expect(within(card()).getByText('1.350')).toBeInTheDocument();
    expect(within(card()).getByText('2.700')).toBeInTheDocument();
    expect(within(card()).getByText('+5,1%')).toHaveTextContent('+5,1% ▲');
    expect(within(card()).getByText('−10,0%')).toHaveTextContent('−10,0% ▼');
    expect(
      within(card()).getByRole('img', { name: 'Tỷ lệ lấp đầy tăng so với kỳ trước' }),
    ).toBeInTheDocument();
    expect(within(card()).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50');

    await pick(user, 'Sức chứa phòng khám', 'Tháng này');

    expect(await within(card()).findByText('43,3%')).toBeInTheDocument();
    // Không có kỳ trước để so thì không hiện chip và mũi tên.
    expect(within(card()).queryByText(/▲|▼/)).not.toBeInTheDocument();
    expect(within(card()).queryByRole('img')).not.toBeInTheDocument();
  });

  it('đổi kỳ ô nào thì chỉ ô đó tải lại', async () => {
    const { user, fetchMock } = renderPage();
    const card = () => tile('Tổng số hồ sơ bệnh nhân');
    expect(await within(card()).findByText('+486 trong 7 ngày')).toBeInTheDocument();
    await within(tile('Bệnh nhân theo nhóm tuổi')).findByText('Trên 60');
    const before = statCalls(fetchMock).length;

    await pick(user, 'Tổng số hồ sơ bệnh nhân', '30 ngày');

    expect(await within(card()).findByText('+2.010 trong 30 ngày')).toBeInTheDocument();
    expect(statCalls(fetchMock).slice(before)).toEqual([
      '/api/admin/stats/patients?period=LAST_30_DAYS',
    ]);
  });

  it('các ô còn lại cũng đổi kỳ đúng tham số', async () => {
    const { user, fetchMock } = renderPage();
    await within(tile('Bệnh nhân theo nhóm tuổi')).findByText('Trên 60');
    const before = statCalls(fetchMock).length;

    await pick(user, 'Tỷ lệ tái khám', '30 ngày qua');
    await pick(user, 'Lượt khám', 'Năm trước');
    await pick(user, 'Lượt khám theo chuyên khoa', '30 ngày qua');
    await pick(user, 'Lịch khám sắp tới', 'Tuần sau');
    await pick(user, 'Bệnh nhân theo tuần', '12 tuần qua');

    await waitFor(() =>
      expect(statCalls(fetchMock).slice(before)).toEqual([
        '/api/admin/stats/return-rate?period=LAST_30_DAYS',
        '/api/admin/stats/visits-by-month?year=2025',
        '/api/admin/stats/visits-by-specialty?period=LAST_30_DAYS',
        '/api/admin/stats/upcoming?period=NEXT_WEEK',
        '/api/admin/stats/patients-by-week?weeks=12',
      ]),
    );
    expect(
      await within(tile('Lịch khám sắp tới')).findByText('Chưa có lịch khám sắp tới.'),
    ).toBeInTheDocument();
    expect(await within(tile('Lượt khám')).findAllByText('49.000')).toHaveLength(2);
  });

  it('hồ sơ bệnh nhân: tổng, chip hồ sơ mới và lời giải thích ở icon ⓘ', async () => {
    renderPage();
    const card = tile('Tổng số hồ sơ bệnh nhân');

    expect(await within(card).findByText('18.426')).toBeInTheDocument();
    const info = within(card).getByRole('button', { name: 'Cách tính' });
    const tooltip = within(card).getByRole('tooltip', { hidden: true });
    expect(info).toHaveAttribute('aria-describedby', tooltip.id);
    expect(tooltip).toHaveTextContent(
      'Số người bệnh đã khai hồ sơ, tính đến hôm nay. Chip là số hồ sơ mới trong kỳ.',
    );
  });

  it('tỷ lệ tái khám: đồng hồ theo đúng tỷ lệ, số lượt và giờ cập nhật', async () => {
    renderPage();
    const card = tile('Tỷ lệ tái khám');

    expect(await within(card).findByText('32,6%')).toBeInTheDocument();
    expect(within(card).getByText('440 trên 1.350 lượt khám là tái khám')).toBeInTheDocument();
    expect(within(card).getByText('Cập nhật lúc 08:45, 21/12/2026')).toBeInTheDocument();
    const knob = within(card).getByTestId('gauge-knob');
    expect(Number(knob.getAttribute('cx'))).toBeCloseTo(78, 0);
    expect(Number(knob.getAttribute('cy'))).toBeCloseTo(39, 0);
  });

  it('lượt khám: tổng năm và hai đường theo đúng tỷ lệ số liệu', async () => {
    renderPage();
    const card = tile('Lượt khám');

    expect(await within(card).findAllByText('55.450')).toHaveLength(2);
    expect(within(card).getByText('6.200')).toBeInTheDocument();
    expect(within(card).getAllByText('+12,4%')).toHaveLength(2);
    expect(within(card).getByText('−8,5%')).toHaveTextContent('−8,5% ▼');
    const y = (title: string) => dotY(card, title);
    // Đáy ở 136, số lớn nhất (5.000) ở 32.
    expect(y('Tháng 11: 5.000 đã khám')).toBe(32);
    expect(y('Tháng 1: 2.500 đã khám')).toBe(84);
    expect(y('Tháng 11: 500 đã hủy')).toBeCloseTo(125.6);
    expect(within(card).getByText('T12')).toBeInTheDocument();
  });

  it('lượt khám: năm nay chỉ vẽ đến tháng hiện tại, năm trước vẽ đủ 12 tháng', async () => {
    const { user } = renderPage({}, '2026-03-10T08:00:00+07:00');
    const card = () => tile('Lượt khám');
    await within(card()).findAllByText('55.450');

    const completedDots = () => dotTitles(card()).filter((title) => title.endsWith('đã khám'));
    expect(completedDots()).toHaveLength(3);

    await pick(user, 'Lượt khám', 'Năm trước');

    await waitFor(() => expect(completedDots()).toHaveLength(12));
  });

  it('chuyên khoa: thanh dài theo đúng tỷ lệ trên trục số', async () => {
    renderPage();
    const card = tile('Lượt khám theo chuyên khoa');

    const gastro = await within(card).findByTitle('Tiêu hóa: 330 lịch đặt, 291 đã khám');
    const row = gastro.closest('[data-testid="specialty-row"]')!;
    expect(row.querySelector('[data-series="booked"]')).toHaveAttribute('width', '82.5%');
    expect(row.querySelector('[data-series="completed"]')).toHaveAttribute('width', '72.75%');
    for (const tick of ['0', '100', '200', '300', '400']) {
      expect(within(card).getByText(tick)).toBeInTheDocument();
    }
    expect(within(card).getByText('Da liễu')).toBeInTheDocument();
  });

  it('lịch khám sắp tới: bác sĩ, chuyên khoa, ngày và số phiếu', async () => {
    renderPage();
    const card = tile('Lịch khám sắp tới');

    const rows = await within(card).findAllByRole('row');

    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringContaining('Bác sĩ'),
      'BS. Nguyễn Văn AnTiêu hóa22/12/202652',
      'ThS. BS. Trịnh Minh KhôiThần kinh23/12/20261.038',
    ]);
  });

  it('bệnh nhân theo tuần: hai đường theo đúng tỷ lệ và nhãn tuần', async () => {
    const { user } = renderPage();
    const card = () => tile('Bệnh nhân theo tuần');

    expect(await within(card()).findByText('Tuần 6')).toBeInTheDocument();
    // Trục 0 đến 1.000, từ 116 lên 8.
    expect(dotY(card(), 'Tuần 1 (từ 01/10/2026): 915 lượt mới')).toBeCloseTo(17.18);
    expect(within(card()).getByText('1.000')).toBeInTheDocument();
    expect(within(card()).getByText('Mới')).toBeInTheDocument();
    expect(within(card()).getByText('Tái khám')).toBeInTheDocument();

    await pick(user, 'Bệnh nhân theo tuần', '12 tuần qua');

    // 12 tuần thì ghi nhãn cách một tuần cho khỏi chồng lên nhau.
    expect(await within(card()).findByText('Tuần 12')).toBeInTheDocument();
    expect(within(card()).queryByText('Tuần 11')).not.toBeInTheDocument();
    expect(dotTitles(card()).filter((title) => title.endsWith('lượt mới'))).toHaveLength(12);
  });

  it('nhóm tuổi: thanh xếp chồng theo tỷ lệ, thay đổi và số người', async () => {
    renderPage();
    const card = tile('Bệnh nhân theo nhóm tuổi');

    await within(card).findByText('Trên 60');

    const widths = within(card)
      .getAllByTestId('age-segment')
      .map((segment) => segment.style.width);
    expect(widths).toEqual(['18%', '24%', '27%', '22%', '9%']);
    expect(within(card).getByText('+4,1%')).toHaveClass('text-admin-trend-up-text');
    expect(within(card).getByText('−1,5%')).toHaveClass('text-admin-trend-down-text');
    expect(within(card).getByText('· 3.317')).toBeInTheDocument();
    expect(within(card).getByText('· 1.658')).toBeInTheDocument();
  });

  it('bấm thẻ đi đến màn quản lý tương ứng như prototype', () => {
    renderPage();

    const hrefs = screen
      .getAllByRole('link')
      .map((link) => [link.textContent, link.getAttribute('href')]);

    expect(hrefs).toEqual([
      ['Tổng số hồ sơ bệnh nhân', '/admin/benh-nhan'],
      ['Lượt khám theo chuyên khoa', '/admin/chuyen-khoa'],
      ['Lịch khám sắp tới', '/admin/lich-dat-kham'],
    ]);
  });
});
