import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { getDoctorMeMock, getDoctorScheduleMock } from '../api/mocks/sprint1.mock';
import { addDays, mondayOf, todayVN } from '../lib/time';
import { apiError } from '../test/mockApi';
import { renderWithProviders } from '../test/render';
import { DoctorSchedulePage } from './DoctorSchedulePage';

const route = '/bac-si/lich-lam-viec';
const apiPath = 'GET /api/doctor/schedule';

describe('Lịch làm việc bác sĩ', () => {
  it('hiện số liệu của tuần và mở đúng ngày đã chọn', async () => {
    const currentWeek = mondayOf(todayVN());
    const schedule = getDoctorScheduleMock(currentWeek);
    const { user } = renderWithProviders(<DoctorSchedulePage />, {
      route,
      api: { [apiPath]: { body: schedule }, 'GET /api/doctor/me': { body: getDoctorMeMock() } },
    });
    const days = within(await screen.findByRole('list', { name: 'Lịch làm việc trong tuần' }));
    expect(days.getAllByRole('link')).toHaveLength(5);
    expect(
      await screen.findByText('Phòng 101, Thứ 2 – Thứ 6, tối đa 15 bệnh nhân mỗi khung'),
    ).toBeInTheDocument();
    const friday = days.getAllByRole('link')[4];
    expect(friday).toHaveTextContent(`Tổng: ${schedule.days[4].total} bệnh nhân`);
    for (const slot of schedule.days[4].slots) {
      expect(friday).toHaveTextContent(`${slot.booked}/${slot.capacity}`);
    }
    expect(friday).toHaveTextContent(new RegExp(`\\d{2}/\\d{2}(?!/)`));
    expect(friday).toHaveAttribute('href', `/bac-si/lich-hen?date=${schedule.days[4].date}`);
    await user.click(friday);
    expect(await screen.findByTestId('location')).toHaveTextContent('/bac-si/lich-hen');
  });

  it('hiện chip Đã qua khi xem tuần trước', async () => {
    const currentWeek = mondayOf(todayVN());
    const previous = addDays(currentWeek, -7);
    const { user } = renderWithProviders(<DoctorSchedulePage />, {
      route,
      api: {
        [apiPath]: ({ url }) => ({
          body: getDoctorScheduleMock(
            new URL(url, 'http://localhost').searchParams.get('weekStart'),
          ),
        }),
      },
    });
    await user.click(screen.getByRole('button', { name: 'Tuần trước' }));
    const days = within(await screen.findByRole('list', { name: 'Lịch làm việc trong tuần' }));
    expect(days.getAllByText('Đã qua')).toHaveLength(5);
    expect(days.getAllByRole('link')[0]).toHaveAttribute(
      'href',
      `/bac-si/lich-hen?date=${previous}`,
    );
  });

  it('gọi API bằng đầu tuần mới khi chuyển tuần', async () => {
    const currentWeek = mondayOf(todayVN());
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
    await user.click(screen.getByRole('button', { name: 'Tuần sau' }));
    await waitFor(() => expect(queries).toContain(addDays(currentWeek, 7)));
    await user.click(screen.getByRole('button', { name: 'Tuần trước' }));
    await waitFor(() => expect(queries).toContain(currentWeek));
  });

  it('hiển thị loading, thử lại khi lỗi và trạng thái rỗng khi API không có ngày', async () => {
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
});
