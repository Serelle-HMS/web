import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { MockApiRoutes } from '../test/mockApi';
import { renderWithProviders } from '../test/render';
import { AdminOverviewPage } from './AdminOverviewPage';

const statsApi: MockApiRoutes = {
  'GET /api/admin/stats/capacity': {
    body: {
      from: '2026-12-21',
      to: '2026-12-27',
      booked: 1350,
      capacity: 2700,
      rate: 50,
      bookedChange: 5.1,
      capacityChange: -10,
      acceptingDoctors: 30,
    },
  },
  'GET /api/admin/stats/patients': { body: { totalProfiles: 18426, newProfiles: 486 } },
  'GET /api/admin/stats/return-rate': {
    body: {
      returnVisits: 440,
      totalVisits: 1350,
      rate: 32.6,
      updatedAt: '2026-12-21T01:45:00.000Z',
    },
  },
  'GET /api/admin/stats/visits-by-month': {
    body: {
      year: 2026,
      months: Array.from({ length: 12 }, (_, i) => ({
        month: i + 1,
        completed: 4000 + i * 100,
        cancelled: 500,
      })),
      totalCompleted: 55450,
      totalCancelled: 6200,
      completedChange: 12.4,
      cancelledChange: -8.5,
    },
  },
  'GET /api/admin/stats/visits-by-specialty': {
    body: [
      { specialtyId: 1, name: 'Tiêu hóa', booked: 330, completed: 291 },
      { specialtyId: 2, name: 'Nội tiết', booked: 220, completed: 193 },
    ],
  },
  'GET /api/admin/stats/upcoming': {
    body: [
      {
        doctor: { id: 1, fullName: 'Nguyễn Văn An', title: 'BS.' },
        specialty: { id: 1, name: 'Tiêu hóa' },
        date: '2026-12-22',
        count: 52,
      },
    ],
  },
  'GET /api/admin/stats/patients-by-week': {
    body: ['2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21'].map(
      (weekStart, i) => ({ weekStart, newVisits: 800 + i * 10, returnVisits: 400 + i * 10 }),
    ),
  },
  'GET /api/admin/stats/age-groups': {
    body: [
      { group: 'OVER_60', count: 3317, percent: 18, change: 4.1 },
      { group: '45_60', count: 4422, percent: 24, change: 6.3 },
      { group: '30_45', count: 4975, percent: 27, change: 8.2 },
      { group: '18_30', count: 4054, percent: 22, change: -1.5 },
      { group: 'UNDER_18', count: 1658, percent: 9, change: 2.7 },
    ],
  },
};

beforeEach(() => {
  // 01:45 UTC là 08:45 sáng Thứ Hai 21/12/2026 ở Việt Nam.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-21T01:45:00Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

it('hiện lời chào theo buổi và đủ 8 ô như khung Figma A1', async () => {
  renderWithProviders(<AdminOverviewPage />, { route: '/admin', api: statsApi });

  expect(
    screen.getByRole('heading', { level: 1, name: 'Chào buổi sáng, Quản trị viên!' }),
  ).toBeInTheDocument();
  expect(screen.getByText('Thứ Hai, 21/12/2026')).toBeInTheDocument();

  const titles = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
  expect(titles).toEqual([
    'Sức chứa phòng khám',
    'Tổng số hồ sơ bệnh nhân',
    'Tỷ lệ tái khám',
    'Lượt khám',
    'Lượt khám theo chuyên khoa',
    'Lịch khám sắp tới',
    'Bệnh nhân theo tuần',
    'Bệnh nhân theo nhóm tuổi',
  ]);

  expect(await screen.findByText('50,0%')).toBeInTheDocument();
  expect(screen.getByText('+486 trong 7 ngày')).toBeInTheDocument();
  expect(await screen.findByText('440 trên 1.350 lượt khám là tái khám')).toBeInTheDocument();
  expect(screen.getByText('Cập nhật lúc 08:45, 21/12/2026')).toBeInTheDocument();
  expect(await screen.findByText('BS. Nguyễn Văn An')).toBeInTheDocument();
  expect(await screen.findByText('Tuần 6')).toBeInTheDocument();
});

it('nhãn tăng màu xanh kèm ▲, giảm màu đỏ kèm ▼', async () => {
  renderWithProviders(<AdminOverviewPage />, { route: '/admin', api: statsApi });

  const capacity = await screen.findByRole('region', { name: 'Sức chứa phòng khám' });
  await within(capacity).findByText('1.350');
  const pills = [...capacity.querySelectorAll('.adm-ov-pill')].map((el) => ({
    text: el.textContent,
    dir: el.getAttribute('data-dir'),
  }));
  expect(pills).toEqual([
    { text: '+5,1%▲', dir: 'up' },
    { text: '−10,0%▼', dir: 'down' },
  ]);
});

it('đổi kỳ ở một ô chỉ tải lại ô đó', async () => {
  const { user, fetchMock } = renderWithProviders(<AdminOverviewPage />, {
    route: '/admin',
    api: statsApi,
  });
  await screen.findByText('440 trên 1.350 lượt khám là tái khám');
  const before = fetchMock.mock.calls.length;

  await user.click(screen.getByRole('button', { name: 'Kỳ tỷ lệ tái khám' }));
  await user.click(screen.getByRole('option', { name: '30 ngày qua' }));

  await vi.waitFor(() => expect(fetchMock.mock.calls.length).toBe(before + 1));
  expect(String(fetchMock.mock.calls.at(-1)?.[0])).toBe(
    '/api/admin/stats/return-rate?period=LAST_30_DAYS',
  );
});

it('bấm vào thẻ Lịch khám sắp tới mở trang lịch đặt khám', async () => {
  renderWithProviders(<AdminOverviewPage />, { route: '/admin', api: statsApi });

  expect(screen.getByRole('link', { name: 'Lịch khám sắp tới' })).toHaveAttribute(
    'href',
    '/admin/lich-dat-kham',
  );
});

it('mũi tên cạnh tỷ lệ lấp đầy đi theo tỷ lệ, không theo số đã đặt', async () => {
  // Số đã đặt tăng 8,9% nhưng sức chứa tăng 9,5% nên tỷ lệ giảm.
  renderWithProviders(<AdminOverviewPage />, {
    route: '/admin',
    api: {
      ...statsApi,
      'GET /api/admin/stats/capacity': {
        body: {
          booked: 6214,
          capacity: 41400,
          rate: 15,
          bookedChange: 8.9,
          capacityChange: 9.5,
        },
      },
    },
  });

  const capacity = await screen.findByRole('region', { name: 'Sức chứa phòng khám' });
  await within(capacity).findByText('6.214');
  expect(within(capacity).getByLabelText('Giảm so với kỳ trước')).toBeInTheDocument();
  expect(within(capacity).queryByLabelText('Tăng so với kỳ trước')).not.toBeInTheDocument();
});

it('nhóm tuổi không có số kỳ trước thì ẩn phần trăm thay đổi', async () => {
  renderWithProviders(<AdminOverviewPage />, {
    route: '/admin',
    api: {
      ...statsApi,
      'GET /api/admin/stats/age-groups': {
        body: ['OVER_60', '45_60', '30_45', '18_30', 'UNDER_18'].map((group) => ({
          group,
          count: 2,
          percent: 20,
          change: null,
        })),
      },
    },
  });

  const ages = await screen.findByRole('region', { name: 'Bệnh nhân theo nhóm tuổi' });
  await within(ages).findByText('Trên 60');
  expect(ages).not.toHaveTextContent('+0,0%');
  expect(ages.querySelector('.adm-ov-age-legend b')).toBeNull();
});

it('thẻ Lượt khám theo chuyên khoa mở trang lịch đặt khám', () => {
  renderWithProviders(<AdminOverviewPage />, { route: '/admin', api: statsApi });

  expect(screen.getByRole('link', { name: 'Lượt khám theo chuyên khoa' })).toHaveAttribute(
    'href',
    '/admin/lich-dat-kham',
  );
});
