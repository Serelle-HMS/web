import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { getDoctorMeMock, getDoctorScheduleMock } from '../api/mocks/sprint1.mock';
import { addDays, formatDateVN, mondayOf, todayVN } from '../lib/time';
import { apiError } from '../test/mockApi';
import { renderWithProviders } from '../test/render';
import { DoctorSchedulePage } from './DoctorSchedulePage';

const route = '/bac-si/lich-lam-viec';
const apiPath = 'GET /api/doctor/schedule';
describe('Lịch làm việc bác sĩ', () => {
  it('hiện đúng 5 ngày, các ca và điều hướng theo ngày', async () => {
    const schedule = getDoctorScheduleMock(mondayOf(todayVN()));
    const { user } = renderWithProviders(<DoctorSchedulePage />, {
      route,
      api: { [apiPath]: { body: schedule }, 'GET /api/doctor/me': { body: getDoctorMeMock() } },
    });
    const grid = within(await screen.findByRole('region', { name: 'Lịch làm việc trong tuần' }));
    const friday = schedule.days[4];
    const day = grid.getByRole('link', { name: `Xem lịch hẹn ${formatDateVN(friday.date)}` });
    expect(day).toHaveTextContent(`Tổng: ${friday.total} BN`);
    expect(grid.getAllByRole('link')).toHaveLength(25);
    for (const slot of friday.slots)
      expect(
        grid.getByRole('link', {
          name: new RegExp(`${formatDateVN(friday.date)}, khung ${slot.timeSlot}`),
        }),
      ).toHaveTextContent(`${slot.booked}/${slot.capacity}`);
    expect(day).toHaveAttribute('href', `/bac-si/lich-hen?date=${friday.date}`);
    await user.click(day);
    expect(await screen.findByTestId('location')).toHaveTextContent('/bac-si/lich-hen');
  });
  it('chuyển tuần, hiển thị trạng thái đã qua và về tuần này', async () => {
    const current = mondayOf(todayVN());
    const queries: string[] = [];
    const { user } = renderWithProviders(<DoctorSchedulePage />, {
      route,
      api: {
        [apiPath]: ({ url }) => {
          const week = new URL(url, 'http://localhost').searchParams.get('weekStart');
          if (week) queries.push(week);
          return { body: getDoctorScheduleMock(week) };
        },
      },
    });
    await user.click(screen.getByRole('button', { name: 'Tuần trước' }));
    const grid = within(await screen.findByRole('region', { name: 'Lịch làm việc trong tuần' }));
    expect(grid.getAllByText('Đã qua').length).toBeGreaterThanOrEqual(5);
    expect(queries).toContain(addDays(current, -7));
    await user.click(screen.getByRole('button', { name: 'Về tuần này' }));
    await waitFor(() => expect(queries).toContain(current));
    await user.click(screen.getByRole('button', { name: 'Tuần sau' }));
    await waitFor(() => expect(queries).toContain(addDays(current, 7)));
  });
  it('hiện loading, thử lại khi lỗi và trạng thái rỗng', async () => {
    let attempts = 0;
    const { user } = renderWithProviders(<DoctorSchedulePage />, {
      route,
      api: {
        [apiPath]: () =>
          ++attempts === 1 ? apiError(500, 'INTERNAL_ERROR') : { body: { days: [] } },
      },
    });
    expect(screen.getByRole('status')).toHaveTextContent('Đang tải lịch làm việc');
    await user.click(await screen.findByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByText('Chưa có lịch làm việc')).toBeInTheDocument();
  });
  it('không tạo công suất giả khi API không có ca', async () => {
    const schedule = getDoctorScheduleMock(mondayOf(todayVN()));
    schedule.days[0].slots = [];
    renderWithProviders(<DoctorSchedulePage />, { route, api: { [apiPath]: { body: schedule } } });
    expect(await screen.findAllByText('Không có khung giờ')).toHaveLength(4);
  });
});
