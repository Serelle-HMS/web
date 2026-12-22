import { screen, waitFor, within } from '@testing-library/react';
import { useLocation } from 'react-router-dom';
import { describe, expect, it, type Mock } from 'vitest';
import type { AdminDoctor, AdminDoctorsResponse, Specialty } from '../api/types';
import { apiError, requestBodies, type MockApiRoutes } from '../test/mockApi';
import { renderWithProviders } from '../test/render';
import { AdminDoctorsPage } from './AdminDoctorsPage';

const an: AdminDoctor = {
  doctorId: 1,
  userId: 11,
  fullName: 'Nguyễn Văn An',
  title: 'BS.',
  email: 'bs.tieuhoa1@serelle.test',
  avatarUrl: '/images/doctors/bs-nguyen-van-an.jpg',
  specialty: { id: 1, name: 'Tiêu hóa' },
  room: 'Phòng 101',
  floor: 'Tầng 1',
  experience: 'Hơn 12 năm kinh nghiệm khám và điều trị bệnh lý tiêu hóa.',
  // 18:00 UTC ngày 11 là 01:00 ngày 12 theo giờ Việt Nam.
  createdAt: '2026-01-11T18:00:00.000Z',
  isActive: true,
  isAcceptingBookings: true,
};
const hang: AdminDoctor = {
  ...an,
  doctorId: 4,
  userId: 14,
  fullName: 'Phạm Thu Hằng',
  email: 'bs.noitiet2@serelle.test',
  avatarUrl: null,
  specialty: { id: 2, name: 'Nội tiết' },
  room: 'Phòng 104',
  experience: '',
  isActive: false,
  // Mở khóa không tự bật lại, khóa thì luôn tính là tạm ngưng.
  isAcceptingBookings: true,
};

const SUMMARY: AdminDoctorsResponse['summary'] = {
  total: 12,
  specialtyCount: 6,
  active: 10,
  locked: 2,
  accepting: 9,
  paused: 3,
  pausedLocked: 2,
  weeklyCapacity: 2700,
};

const SPECIALTIES = [
  { id: 1, name: 'Tiêu hóa' },
  { id: 2, name: 'Nội tiết' },
] as Specialty[];

const listBody = (overrides: Partial<AdminDoctorsResponse> = {}): AdminDoctorsResponse => ({
  summary: SUMMARY,
  items: [an, hang],
  page: 1,
  pageSize: 8,
  total: 12,
  ...overrides,
});

const LIST = 'GET /api/admin/doctors';
const CREATE = 'POST /api/admin/doctors';

function LocationSearch() {
  return <output data-testid="search">{useLocation().search}</output>;
}

function renderPage(api: MockApiRoutes = {}, route = '/admin/bac-si') {
  return renderWithProviders(
    <>
      <AdminDoctorsPage />
      <LocationSearch />
    </>,
    {
      route,
      path: '/admin/bac-si',
      api: {
        [LIST]: { status: 200, body: listBody() },
        'GET /api/specialties': { status: 200, body: SPECIALTIES },
        ...api,
      },
    },
  );
}

/** Tham số của lần gọi danh sách gần nhất. */
function lastQuery(fetchMock: Mock<typeof fetch>) {
  const urls = fetchMock.mock.calls
    .filter(([, init]) => (init?.method ?? 'GET') === 'GET')
    .map(([input]) => String(input))
    .filter((url) => url.startsWith('/api/admin/doctors'));
  return Object.fromEntries(new URL(urls.at(-1)!, 'http://localhost').searchParams);
}

const rowOf = async (text: string) => (await screen.findByText(text)).closest('tr')!;
const card = (name: string) => screen.getByRole('group', { name });
const addressBar = () => screen.getByTestId('search');
const toggleOf = (name: string) => screen.getByRole('switch', { name: `Nhận khám của ${name}` });

describe('client/src/pages/AdminDoctorsPage.tsx · tab Tài khoản', () => {
  it('mặc định mở tab Tài khoản với bốn thẻ số', async () => {
    const { fetchMock } = renderPage();

    await screen.findByText('BS. Nguyễn Văn An');
    expect(screen.getByRole('tab', { name: 'Tài khoản' })).toHaveAttribute('aria-selected', 'true');
    expect(card('Tổng bác sĩ')).toHaveTextContent('126 khoa');
    expect(card('Đang hoạt động')).toHaveTextContent('1083,3%');
    expect(card('Đã khóa')).toHaveTextContent('216,7%');
    expect(card('Đang nhận khám')).toHaveTextContent('9 / 1275,0%');
    expect(lastQuery(fetchMock)).toEqual({ status: 'ALL', page: '1' });
  });

  it('hiện đủ thông tin mỗi tài khoản và phân trang', async () => {
    renderPage();

    const first = await rowOf('BS. Nguyễn Văn An');
    for (const text of [
      'bs.tieuhoa1@serelle.test',
      'Tiêu hóa',
      'Phòng 101',
      '12/01/2026',
      'Hoạt động',
    ]) {
      expect(within(first).getByText(text)).toBeInTheDocument();
    }
    expect(within(first).getByRole('button', { name: 'Khóa' })).toBeInTheDocument();

    const locked = await rowOf('BS. Phạm Thu Hằng');
    expect(within(locked).getByText('Đã khóa')).toBeInTheDocument();
    expect(within(locked).getByRole('button', { name: 'Mở khóa' })).toBeInTheDocument();

    expect(screen.getByText('Hiển thị 1–8 trên 12 tài khoản bác sĩ')).toBeInTheDocument();
  });

  it('lọc, tìm và chuyển trang gửi đúng tham số, đổi bộ lọc thì về trang 1', async () => {
    const { user, fetchMock } = renderPage();
    await screen.findByText('BS. Nguyễn Văn An');

    await user.click(screen.getByRole('button', { name: 'Trang 2' }));
    await waitFor(() => expect(lastQuery(fetchMock).page).toBe('2'));

    const status = screen.getByRole('group', { name: 'Trạng thái' });
    await user.click(within(status).getByRole('button', { name: 'Đã khóa' }));
    await waitFor(() => expect(lastQuery(fetchMock)).toEqual({ status: 'LOCKED', page: '1' }));

    await user.type(screen.getByRole('searchbox', { name: 'Tìm họ tên hoặc email' }), 'an ');
    await waitFor(() =>
      expect(lastQuery(fetchMock)).toEqual({ status: 'LOCKED', page: '1', q: 'an' }),
    );
    expect(screen.getByRole('searchbox')).toHaveValue('an ');
    expect(addressBar()).toHaveTextContent('?status=LOCKED&q=an');
  });

  it('khóa qua hộp xác nhận rồi cập nhật hàng và thẻ số', async () => {
    let locked = false;
    const { user, fetchMock } = renderPage({
      [LIST]: () => ({
        status: 200,
        body: locked
          ? listBody({
              summary: { ...SUMMARY, active: 9, locked: 3, accepting: 8 },
              items: [{ ...an, isActive: false, isAcceptingBookings: false }],
            })
          : listBody({ items: [an] }),
      }),
      'PATCH /api/admin/users/11/lock': () => {
        locked = true;
        return { status: 200, body: { userId: 11, isActive: false } };
      },
    });

    await user.click(
      within(await rowOf('BS. Nguyễn Văn An')).getByRole('button', { name: 'Khóa' }),
    );
    const dialog = screen.getByRole('dialog', { name: 'Khóa tài khoản này?' });
    expect(dialog).toHaveTextContent('BS. Nguyễn Văn An sẽ không đăng nhập được');
    await user.click(within(dialog).getByRole('button', { name: 'Khóa tài khoản' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(requestBodies(fetchMock, 'PATCH /api/admin/users/11/lock')).toEqual([{ locked: true }]);
    expect(within(await rowOf('BS. Nguyễn Văn An')).getByText('Đã khóa')).toBeInTheDocument();
    expect(card('Đã khóa')).toHaveTextContent('3');
    expect(card('Đang nhận khám')).toHaveTextContent('8 / 12');
  });

  it('không tìm thấy thì hiện màn trống, xóa tìm kiếm giữ nguyên bộ lọc trạng thái', async () => {
    const { user, fetchMock } = renderPage(
      {
        [LIST]: ({ url }) => ({
          status: 200,
          body: url.includes('q=zzz') ? listBody({ items: [], total: 0 }) : listBody(),
        }),
      },
      '/admin/bac-si?status=ACTIVE&q=zzz',
    );

    expect(
      await screen.findByRole('heading', { name: 'Không tìm thấy tài khoản' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Thử tìm bằng họ tên hoặc email bác sĩ.')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Phân trang' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Xóa tìm kiếm' }));

    await screen.findByText('BS. Nguyễn Văn An');
    expect(lastQuery(fetchMock)).toEqual({ status: 'ACTIVE', page: '1' });
    expect(screen.getByRole('searchbox')).toHaveValue('');
  });

  it('lọc trạng thái không có ai thì nút trên màn trống bỏ bộ lọc', async () => {
    const { user, fetchMock } = renderPage(
      {
        [LIST]: ({ url }) => ({
          status: 200,
          body: url.includes('status=LOCKED') ? listBody({ items: [], total: 0 }) : listBody(),
        }),
      },
      '/admin/bac-si?status=LOCKED',
    );

    await user.click(await screen.findByRole('button', { name: 'Xóa tìm kiếm' }));

    await screen.findByText('BS. Nguyễn Văn An');
    expect(lastQuery(fetchMock)).toEqual({ status: 'ALL', page: '1' });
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
      '/admin/bac-si?page=3',
    );

    await screen.findByText('BS. Nguyễn Văn An');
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

    expect(await screen.findByText('BS. Nguyễn Văn An')).toBeInTheDocument();
  });
});

describe('client/src/pages/AdminDoctorsPage.tsx · tạo tài khoản bác sĩ', () => {
  async function openDialog(api: MockApiRoutes = {}) {
    const result = renderPage(api);
    await screen.findByText('BS. Nguyễn Văn An');
    await result.user.click(screen.getByRole('button', { name: 'Tạo tài khoản bác sĩ' }));
    const dialog = screen.getByRole('dialog', { name: 'Tạo tài khoản bác sĩ' });
    // Chờ danh sách chuyên khoa tải xong.
    await within(dialog).findByRole('option', { name: 'Nội tiết' });
    return { ...result, dialog, field: (label: string) => within(dialog).getByLabelText(label) };
  }

  it('gửi đủ thông tin, đóng hộp và tải lại danh sách', async () => {
    let created = false;
    const quan = {
      ...an,
      doctorId: 13,
      userId: 30,
      fullName: 'Nguyễn Minh Quân',
      title: 'ThS. BS.',
      email: 'bs.tieuhoa3@serelle.test',
    };
    const { user, dialog, field, fetchMock } = await openDialog({
      [LIST]: () => ({
        status: 200,
        body: created ? listBody({ items: [an, quan], total: 13 }) : listBody(),
      }),
      [CREATE]: () => {
        created = true;
        return { status: 201, body: quan };
      },
    });

    expect(field('Họ và tên')).toHaveFocus();
    expect(dialog).toHaveTextContent('Bác sĩ dùng mật khẩu tạm thời để đăng nhập lần đầu.');

    await user.type(field('Họ và tên'), 'Nguyễn Minh Quân');
    await user.selectOptions(field('Học hàm'), 'ThS. BS.');
    await user.type(field('Email đăng nhập'), 'bs.tieuhoa3@serelle.test');
    await user.type(field('Mật khẩu tạm thời'), 'serelle123');
    await user.selectOptions(field('Chuyên khoa'), 'Tiêu hóa');
    await user.type(field('Phòng'), 'Phòng 107');
    await user.type(field('Tầng'), 'Tầng 1');
    await user.click(within(dialog).getByRole('button', { name: 'Tạo tài khoản' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(requestBodies(fetchMock, CREATE)).toEqual([
      {
        fullName: 'Nguyễn Minh Quân',
        title: 'ThS. BS.',
        email: 'bs.tieuhoa3@serelle.test',
        tempPassword: 'serelle123',
        specialtyId: 1,
        room: 'Phòng 107',
        floor: 'Tầng 1',
      },
    ]);
    expect(screen.getByText('Đã tạo tài khoản bác sĩ')).toBeInTheDocument();
    expect(await screen.findByText('ThS. BS. Nguyễn Minh Quân')).toBeInTheDocument();
  });

  it('lỗi hiện dưới từng ô, sửa ô nào thì xóa lỗi ô đó', async () => {
    const { user, dialog, field, fetchMock } = await openDialog({
      [CREATE]: apiError(400, 'VALIDATION_ERROR', undefined, {
        fullName: 'Họ và tên từ 2 đến 100 ký tự.',
        specialtyId: 'Vui lòng chọn chuyên khoa.',
        room: 'Vui lòng nhập phòng.',
      }),
    });

    await user.click(within(dialog).getByRole('button', { name: 'Tạo tài khoản' }));

    await within(dialog).findByText('Họ và tên từ 2 đến 100 ký tự.');
    expect(field('Họ và tên')).toHaveAccessibleDescription('Họ và tên từ 2 đến 100 ký tự.');
    expect(field('Họ và tên')).toHaveAttribute('aria-invalid', 'true');
    expect(field('Chuyên khoa')).toHaveAccessibleDescription('Vui lòng chọn chuyên khoa.');
    expect(field('Phòng')).toHaveAccessibleDescription('Vui lòng nhập phòng.');
    // Chưa chọn chuyên khoa thì không gửi specialtyId.
    expect(requestBodies(fetchMock, CREATE)[0]).not.toHaveProperty('specialtyId');

    await user.type(field('Họ và tên'), 'A');
    expect(within(dialog).queryByText('Họ và tên từ 2 đến 100 ký tự.')).not.toBeInTheDocument();
    expect(within(dialog).getByText('Vui lòng nhập phòng.')).toBeInTheDocument();
  });

  it('email đã dùng thì báo dưới ô email', async () => {
    const { user, dialog, field } = await openDialog({
      [CREATE]: apiError(409, 'EMAIL_TAKEN', 'Email này đã được đăng ký.'),
    });

    await user.click(within(dialog).getByRole('button', { name: 'Tạo tài khoản' }));

    await within(dialog).findByText('Email này đã được đăng ký.');
    expect(field('Email đăng nhập')).toHaveAccessibleDescription('Email này đã được đăng ký.');
  });

  it('lỗi khác thì báo bằng thông báo nổi và giữ hộp để thử lại', async () => {
    const { user, dialog } = await openDialog({
      [CREATE]: apiError(500, 'INTERNAL_ERROR', 'Đã xảy ra lỗi hệ thống.'),
    });

    await user.click(within(dialog).getByRole('button', { name: 'Tạo tài khoản' }));

    expect(await screen.findByText('Đã xảy ra lỗi hệ thống.')).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Tạo tài khoản bác sĩ' })).toBeInTheDocument();
  });

  it('hiện và ẩn mật khẩu tạm thời', async () => {
    const { user, dialog, field } = await openDialog();

    expect(field('Mật khẩu tạm thời')).toHaveAttribute('type', 'password');
    await user.click(within(dialog).getByRole('button', { name: 'Hiện mật khẩu' }));
    expect(field('Mật khẩu tạm thời')).toHaveAttribute('type', 'text');
    await user.click(within(dialog).getByRole('button', { name: 'Ẩn mật khẩu' }));
    expect(field('Mật khẩu tạm thời')).toHaveAttribute('type', 'password');
  });

  it('bấm Hủy thì không tạo, mở lại hộp thì trống', async () => {
    const { user, dialog, fetchMock } = await openDialog();

    await user.type(within(dialog).getByLabelText('Họ và tên'), 'Nháp');
    await user.click(within(dialog).getByRole('button', { name: 'Hủy' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(requestBodies(fetchMock, CREATE)).toEqual([]);

    await user.click(screen.getByRole('button', { name: 'Tạo tài khoản bác sĩ' }));
    expect(screen.getByLabelText('Họ và tên')).toHaveValue('');
  });
});

describe('client/src/pages/AdminDoctorsPage.tsx · tab Nhận khám', () => {
  const ROUTE = '/admin/bac-si?tab=nhan-kham';

  it('đổi tab thì ghi lên địa chỉ trang và bỏ bộ lọc của tab cũ', async () => {
    const { user, fetchMock } = renderPage({}, '/admin/bac-si?status=ACTIVE&page=2');
    await screen.findByText('BS. Nguyễn Văn An');

    await user.click(screen.getByRole('tab', { name: 'Nhận khám' }));
    expect(addressBar()).toHaveTextContent(/^\?tab=nhan-kham$/);
    expect(screen.getByRole('tab', { name: 'Nhận khám' })).toHaveAttribute('aria-selected', 'true');
    await waitFor(() => expect(lastQuery(fetchMock)).toEqual({ accepting: 'ALL' }));

    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: 'Tài khoản' })).toHaveFocus();
    expect(addressBar()).toHaveTextContent(/^$/);
  });

  it('hiện ba thẻ số', async () => {
    renderPage({}, ROUTE);

    await screen.findByText('BS. Nguyễn Văn An');
    expect(card('Bác sĩ đang nhận khám')).toHaveTextContent('9 / 1275,0%');
    expect(card('Đang tạm ngưng nhận khám')).toHaveTextContent('3 / 122 đã khóa');
    expect(card('Sức chứa lịch khám tuần')).toHaveTextContent('2.700 chỗ300 chỗ / bác sĩ');
  });

  it('hiện ảnh hoặc chữ viết tắt, phòng, kinh nghiệm và công tắc', async () => {
    renderPage({}, ROUTE);

    const first = await rowOf('BS. Nguyễn Văn An');
    expect(first.querySelector('img')).toHaveAttribute('src', an.avatarUrl);
    expect(within(first).getByText('Phòng 101, Tầng 1')).toBeInTheDocument();
    expect(within(first).getByText('12 năm')).toBeInTheDocument();
    expect(toggleOf('BS. Nguyễn Văn An')).toHaveAttribute('aria-checked', 'true');

    const locked = await rowOf('BS. Phạm Thu Hằng');
    expect(within(locked).getByText('PH')).toBeInTheDocument();
    expect(within(locked).getByText('—')).toBeInTheDocument();
    expect(toggleOf('BS. Phạm Thu Hằng')).toHaveAttribute('aria-checked', 'false');
    expect(toggleOf('BS. Phạm Thu Hằng')).toBeDisabled();

    expect(screen.queryByRole('navigation', { name: 'Phân trang' })).not.toBeInTheDocument();
  });

  it('gạt công tắc thì lưu và cập nhật bảng, thẻ số', async () => {
    let paused = false;
    const { user, fetchMock } = renderPage(
      {
        [LIST]: () => ({
          status: 200,
          body: paused
            ? listBody({
                summary: { ...SUMMARY, accepting: 8, paused: 4, weeklyCapacity: 2400 },
                items: [{ ...an, isAcceptingBookings: false }],
              })
            : listBody({ items: [an] }),
        }),
        'PATCH /api/admin/doctors/1/accepting': () => {
          paused = true;
          return { status: 200, body: { ...an, isAcceptingBookings: false } };
        },
      },
      ROUTE,
    );
    await screen.findByText('BS. Nguyễn Văn An');

    await user.click(toggleOf('BS. Nguyễn Văn An'));

    await waitFor(() => expect(card('Sức chứa lịch khám tuần')).toHaveTextContent('2.400 chỗ'));
    expect(requestBodies(fetchMock, 'PATCH /api/admin/doctors/1/accepting')).toEqual([
      { isAcceptingBookings: false },
    ]);
    expect(toggleOf('BS. Nguyễn Văn An')).toHaveAttribute('aria-checked', 'false');
    expect(card('Bác sĩ đang nhận khám')).toHaveTextContent('8 / 12');
  });

  it('gạt công tắc bị lỗi thì báo và giữ trạng thái cũ', async () => {
    const { user } = renderPage(
      { 'PATCH /api/admin/doctors/1/accepting': apiError(404, 'NOT_FOUND', 'Không thấy bác sĩ.') },
      ROUTE,
    );
    await screen.findByText('BS. Nguyễn Văn An');

    await user.click(toggleOf('BS. Nguyễn Văn An'));

    expect(await screen.findByText('Không thấy bác sĩ.')).toBeInTheDocument();
    expect(toggleOf('BS. Nguyễn Văn An')).toHaveAttribute('aria-checked', 'true');
  });

  it('lọc theo nhận khám, chuyên khoa và từ khóa', async () => {
    const { user, fetchMock } = renderPage({}, ROUTE);
    await screen.findByText('BS. Nguyễn Văn An');

    const accepting = screen.getByRole('group', { name: 'Nhận khám' });
    await user.click(within(accepting).getByRole('button', { name: 'Tạm ngưng' }));
    await waitFor(() => expect(lastQuery(fetchMock)).toEqual({ accepting: 'PAUSED' }));

    await screen.findByRole('option', { name: 'Nội tiết' });
    await user.selectOptions(screen.getByRole('combobox', { name: 'Chuyên khoa' }), 'Nội tiết');
    await waitFor(() =>
      expect(lastQuery(fetchMock)).toEqual({ accepting: 'PAUSED', specialtyId: '2' }),
    );
    expect(screen.getByText('Chuyên khoa: Nội tiết')).toBeInTheDocument();

    await user.type(screen.getByRole('searchbox', { name: 'Tìm bác sĩ hoặc phòng' }), '104');
    await waitFor(() =>
      expect(lastQuery(fetchMock)).toEqual({ accepting: 'PAUSED', specialtyId: '2', q: '104' }),
    );
    expect(addressBar()).toHaveTextContent('?tab=nhan-kham&accepting=PAUSED&specialtyId=2&q=104');
  });

  it('không có bác sĩ khớp bộ lọc thì hiện màn trống và đặt lại được', async () => {
    const { user, fetchMock } = renderPage(
      {
        [LIST]: ({ url }) => ({
          status: 200,
          body: url.includes('q=zzz') ? listBody({ items: [], total: 0 }) : listBody(),
        }),
      },
      `${ROUTE}&q=zzz&specialtyId=abc`,
    );

    expect(
      await screen.findByRole('heading', { name: 'Không tìm thấy bác sĩ' }),
    ).toBeInTheDocument();
    // specialtyId sai trên địa chỉ trang thì bỏ qua.
    expect(lastQuery(fetchMock)).toEqual({ accepting: 'ALL', q: 'zzz' });
    await user.click(screen.getByRole('button', { name: 'Đặt lại bộ lọc' }));

    await screen.findByText('BS. Nguyễn Văn An');
    expect(lastQuery(fetchMock)).toEqual({ accepting: 'ALL' });
    expect(addressBar()).toHaveTextContent(/^\?tab=nhan-kham$/);
  });
});
