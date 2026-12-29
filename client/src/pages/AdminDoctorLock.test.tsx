import { screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import type { AdminDoctorItem } from '../api/types';
import { apiError, type MockApiHandler } from '../test/mockApi';
import { renderWithProviders } from '../test/render';
import { AdminDoctorsPage } from './AdminManagementPages';

const doctor: AdminDoctorItem = {
  doctorId: 7,
  userId: 41,
  fullName: 'Lê Hoàng Cường',
  title: 'BS.',
  email: 'bs.noitiet1@serelle.test',
  avatarUrl: null,
  specialty: { id: 2, name: 'Nội tiết' },
  room: 'Phòng 103',
  floor: 'Tầng 1',
  experience: '',
  createdAt: '2026-12-01T00:00:00.000Z',
  isActive: true,
  isAcceptingBookings: true,
};

const appointments = (total: number, firstDate?: string): MockApiHandler => ({
  body: {
    summary: {},
    items: firstDate ? [{ id: 3, date: firstDate }] : [],
    page: 1,
    pageSize: 8,
    total,
  },
});

async function openDialog(handler: MockApiHandler, item = doctor) {
  const view = renderWithProviders(<AdminDoctorsPage />, {
    api: {
      'GET /api/admin/specialties': { body: { summary: {}, items: [] } },
      'GET /api/admin/doctors': {
        body: { summary: {}, items: [item], page: 1, pageSize: 8, total: 1 },
      },
      'GET /api/admin/appointments': handler,
    },
  });
  await view.user.click(
    await screen.findByRole('button', { name: item.isActive ? 'Khóa' : 'Mở khóa' }),
  );
  const dialog = within(screen.getByRole('dialog', { hidden: true }));
  const confirm = () =>
    dialog.getByRole('button', {
      name: item.isActive ? 'Xác nhận khóa' : 'Xác nhận mở khóa',
      hidden: true,
    });
  return { ...view, dialog, confirm };
}

const appointmentCalls = (fetchMock: ReturnType<typeof vi.fn>) =>
  fetchMock.mock.calls
    .map(([input]) => String(input))
    .filter((url) => url.startsWith('/api/admin/appointments'));

it('báo số lịch đã thanh toán chưa khám và ngày sớm nhất trước khi khóa', async () => {
  // 17:30 UTC ngày 28/12 đã là ngày 29/12 ở Việt Nam.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-28T17:30:00Z'));

  const { dialog, fetchMock } = await openDialog(appointments(3, '2026-12-31'));

  const notice = await dialog.findByRole('status', { hidden: true });
  await vi.waitFor(() => expect(notice).toHaveTextContent('Còn 3 lịch đã thanh toán chưa khám'));
  expect(notice).toHaveTextContent('sớm nhất ngày 31/12/2026');
  expect(notice).toHaveTextContent('không hủy các lịch này');
  expect(notice).toHaveTextContent('chưa tự báo cho người bệnh');

  const [url] = appointmentCalls(fetchMock);
  expect(Object.fromEntries(new URL(url!, 'http://x').searchParams)).toEqual({
    doctorId: '7',
    status: 'WAITING',
    period: 'CUSTOM',
    from: '2026-12-29',
    to: '2027-01-28',
    sort: 'date',
    order: 'asc',
  });
});

it('báo rõ khi bác sĩ không còn lịch nào', async () => {
  const { dialog, confirm } = await openDialog(appointments(0));
  expect(
    await dialog.findByText('Không còn lịch đã thanh toán nào chưa khám.'),
  ).toBeInTheDocument();
  expect(confirm()).toBeEnabled();
});

it('chưa cho xác nhận khi còn đang kiểm tra lịch', async () => {
  const { dialog, confirm } = await openDialog(() => new Promise<never>(() => {}));
  expect(dialog.getByText('Đang kiểm tra lịch hẹn…')).toBeInTheDocument();
  expect(confirm()).toBeDisabled();
});

it('vẫn cho khóa khi không kiểm tra được lịch', async () => {
  const { dialog, confirm } = await openDialog(apiError(500, 'INTERNAL_ERROR'));
  expect(await dialog.findByText(/Chưa kiểm tra được lịch hẹn/)).toBeInTheDocument();
  expect(confirm()).toBeEnabled();
});

it('không tra lịch khi mở khóa', async () => {
  const { fetchMock, confirm } = await openDialog(appointments(0), {
    ...doctor,
    isActive: false,
  });
  expect(confirm()).toBeEnabled();
  expect(appointmentCalls(fetchMock)).toEqual([]);
});

it('máy chủ lỗi khi khóa thì báo cho quản trị viên', async () => {
  const view = renderWithProviders(<AdminDoctorsPage />, {
    api: {
      'GET /api/admin/specialties': { body: { summary: {}, items: [] } },
      'GET /api/admin/doctors': {
        body: { summary: {}, items: [doctor], page: 1, pageSize: 8, total: 1 },
      },
      'GET /api/admin/appointments': appointments(0),
      'PATCH /api/admin/users/41/lock': apiError(500, 'INTERNAL_ERROR'),
    },
  });
  await view.user.click(await screen.findByRole('button', { name: 'Khóa' }));
  await screen.findByText('Không còn lịch đã thanh toán nào chưa khám.');
  await view.user.click(screen.getByRole('button', { name: 'Xác nhận khóa', hidden: true }));

  expect(await screen.findByText('Không thể cập nhật trạng thái tài khoản')).toBeInTheDocument();
});
