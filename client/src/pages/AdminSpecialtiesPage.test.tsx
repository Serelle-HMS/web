import { screen, waitFor, within } from '@testing-library/react';
import { useLocation } from 'react-router-dom';
import { describe, expect, it, type Mock } from 'vitest';
import type { AdminSpecialtiesResponse, AdminSpecialty } from '../api/types';
import { apiError, requestBodies, type MockApiRoutes } from '../test/mockApi';
import { renderWithProviders } from '../test/render';
import { AdminSpecialtiesPage } from './AdminSpecialtiesPage';

const gastro: AdminSpecialty = {
  id: 1,
  name: 'Tiêu hóa',
  shortDescription: 'Khám dạ dày, đại tràng, gan mật và các rối loạn tiêu hóa thường gặp.',
  note: 'Nhịn ăn ít nhất 6 giờ nếu dự kiến xét nghiệm máu.',
  price: 150_000,
  doctorCount: 2,
  isActive: true,
};
const skin: AdminSpecialty = {
  id: 3,
  name: 'Da liễu',
  shortDescription: 'Khám viêm da cơ địa, dị ứng da và mụn trứng cá.',
  note: '',
  price: 200_000,
  doctorCount: 1,
  isActive: true,
};
const neuro: AdminSpecialty = {
  id: 6,
  name: 'Thần kinh',
  shortDescription: 'Khám đau đầu kéo dài, rối loạn giấc ngủ và tiền đình.',
  note: 'Mang theo kết quả chụp chiếu.',
  price: 300_000,
  doctorCount: 3,
  isActive: false,
};

const SUMMARY: AdminSpecialtiesResponse['summary'] = {
  activeSpecialties: 2,
  totalSpecialties: 3,
  acceptingDoctors: 9,
  totalDoctors: 12,
  minPrice: 150_000,
  maxPrice: 300_000,
};

const listBody = (overrides: Partial<AdminSpecialtiesResponse> = {}): AdminSpecialtiesResponse => ({
  summary: SUMMARY,
  items: [gastro, skin, neuro],
  ...overrides,
});

const LIST = 'GET /api/admin/specialties';
const patchOf = (id: number) => `PATCH /api/admin/specialties/${id}`;

function LocationSearch() {
  return <output data-testid="search">{useLocation().search}</output>;
}

function renderPage(api: MockApiRoutes = {}, route = '/admin/chuyen-khoa') {
  return renderWithProviders(
    <>
      <AdminSpecialtiesPage />
      <LocationSearch />
    </>,
    {
      route,
      path: '/admin/chuyen-khoa',
      api: { [LIST]: { body: listBody() }, ...api },
    },
  );
}

/** Tham số của lần gọi danh sách gần nhất. */
function lastQuery(fetchMock: Mock<typeof fetch>) {
  const urls = fetchMock.mock.calls
    .filter(([, init]) => (init?.method ?? 'GET') === 'GET')
    .map(([input]) => String(input))
    .filter((url) => url.startsWith('/api/admin/specialties'));
  return Object.fromEntries(new URL(urls.at(-1)!, 'http://localhost').searchParams);
}

/** Chỉ tìm trong bảng vì tên khoa còn hiện ở thông báo sau khi lưu. */
const rowOf = async (text: string) =>
  (await within(await screen.findByRole('table')).findByText(text)).closest('tr')!;
const rowNames = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0].textContent);
const card = (name: string) => screen.getByRole('group', { name });
const addressBar = () => screen.getByTestId('search');
const toggleOf = (name: string) =>
  screen.getByRole('switch', { name: `Nhận khám của khoa ${name}` });
const filter = (name: string) =>
  within(screen.getByRole('group', { name: 'Nhận khám' })).getByRole('button', { name });

describe('client/src/pages/AdminSpecialtiesPage.tsx · danh sách', () => {
  it('ba thẻ số', async () => {
    const { fetchMock } = renderPage();
    await screen.findByText('Tiêu hóa');

    expect(card('Chuyên khoa đang nhận khám')).toHaveTextContent('2 / 366,7%');
    expect(card('Bác sĩ đang nhận khám')).toHaveTextContent('9 / 1275,0%');
    expect(card('Khung giá khám niêm yết')).toHaveTextContent('150.000 – 300.000 đ3 danh mục');
    expect(lastQuery(fetchMock)).toEqual({ accepting: 'ALL' });
  });

  it('mọi khoa cùng một giá thì thẻ giá chỉ ghi một số', async () => {
    renderPage({ [LIST]: { body: listBody({ summary: { ...SUMMARY, maxPrice: 150_000 } }) } });
    await screen.findByText('Tiêu hóa');

    expect(card('Khung giá khám niêm yết')).toHaveTextContent('150.000 đ3 danh mục');
    expect(card('Khung giá khám niêm yết')).not.toHaveTextContent('–');
  });

  it('bảng đủ cột, giá dạng "150.000 đ", công tắc theo trạng thái', async () => {
    renderPage();
    const row = await rowOf('Tiêu hóa');

    expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
      'Chuyên khoa',
      'Phạm vi khám',
      'Giá khám',
      'Số bác sĩ',
      'Đang nhận khám',
      'Sửa',
    ]);
    for (const text of [gastro.shortDescription, '150.000 đ', '2 bác sĩ']) {
      expect(within(row).getByText(text)).toBeInTheDocument();
    }
    expect(toggleOf('Tiêu hóa')).toBeChecked();
    expect(toggleOf('Thần kinh')).not.toBeChecked();
    expect(screen.getByText('3 chuyên khoa')).toBeInTheDocument();
  });

  it('lọc nhận khám gửi đúng tham số và giữ trên địa chỉ trang', async () => {
    const { user, fetchMock } = renderPage({
      [LIST]: ({ url }) => ({
        body: url.includes('accepting=PAUSED') ? listBody({ items: [neuro] }) : listBody(),
      }),
    });
    await screen.findByText('Tiêu hóa');

    await user.click(filter('Tạm ngưng'));

    await waitFor(() => expect(screen.getByText('1 chuyên khoa')).toBeInTheDocument());
    expect(lastQuery(fetchMock)).toEqual({ accepting: 'PAUSED' });
    expect(addressBar()).toHaveTextContent('?accepting=PAUSED');
    expect(filter('Tạm ngưng')).toHaveAttribute('aria-pressed', 'true');
    expect(card('Chuyên khoa đang nhận khám')).toHaveTextContent('2 / 3');

    await user.click(filter('Tất cả'));
    await waitFor(() => expect(addressBar()).toHaveTextContent(/^$/));
  });

  it('giá trị lạ trên địa chỉ trang thì dùng "Tất cả"', async () => {
    const { fetchMock } = renderPage({}, '/admin/chuyen-khoa?accepting=abc');
    await screen.findByText('Tiêu hóa');

    expect(lastQuery(fetchMock)).toEqual({ accepting: 'ALL' });
    expect(filter('Tất cả')).toHaveAttribute('aria-pressed', 'true');
  });

  it('bấm tiêu đề cột để sắp xếp, bấm lại để đảo chiều', async () => {
    const { user } = renderPage();
    await screen.findByText('Tiêu hóa');
    expect(rowNames()).toEqual(['Tiêu hóa', 'Da liễu', 'Thần kinh']);
    const header = (name: string) => screen.getByRole('columnheader', { name });

    await user.click(screen.getByRole('button', { name: 'Chuyên khoa' }));
    expect(rowNames()).toEqual(['Da liễu', 'Thần kinh', 'Tiêu hóa']);
    expect(header('Chuyên khoa')).toHaveAttribute('aria-sort', 'ascending');

    await user.click(screen.getByRole('button', { name: 'Chuyên khoa' }));
    expect(rowNames()).toEqual(['Tiêu hóa', 'Thần kinh', 'Da liễu']);
    expect(header('Chuyên khoa')).toHaveAttribute('aria-sort', 'descending');

    await user.click(screen.getByRole('button', { name: 'Số bác sĩ' }));
    expect(rowNames()).toEqual(['Da liễu', 'Tiêu hóa', 'Thần kinh']);
    expect(header('Chuyên khoa')).not.toHaveAttribute('aria-sort');

    await user.click(screen.getByRole('button', { name: 'Giá khám' }));
    await user.click(screen.getByRole('button', { name: 'Giá khám' }));
    expect(rowNames()).toEqual(['Thần kinh', 'Da liễu', 'Tiêu hóa']);

    await user.click(screen.getByRole('button', { name: 'Phạm vi khám' }));
    expect(rowNames()).toEqual(['Tiêu hóa', 'Thần kinh', 'Da liễu']);
  });

  it('gạt công tắc đổi ngay, gọi API rồi tải lại bảng và thẻ số', async () => {
    let saved = false;
    let release = () => {};
    const { user, fetchMock } = renderPage({
      [LIST]: () => ({
        body: saved
          ? listBody({
              summary: { ...SUMMARY, activeSpecialties: 1 },
              items: [{ ...gastro, isActive: false }, skin, neuro],
            })
          : listBody(),
      }),
      [patchOf(1)]: () =>
        new Promise((resolve) => {
          release = () => {
            saved = true;
            resolve({ body: { ...gastro, isActive: false } });
          };
        }),
    });
    await screen.findByText('Tiêu hóa');

    await user.click(toggleOf('Tiêu hóa'));

    // Máy chủ chưa trả lời nhưng công tắc đã đổi và không bấm tiếp được.
    expect(toggleOf('Tiêu hóa')).not.toBeChecked();
    expect(toggleOf('Tiêu hóa')).toBeDisabled();
    expect(requestBodies(fetchMock, patchOf(1))).toEqual([{ isActive: false }]);

    release();
    await waitFor(() => expect(toggleOf('Tiêu hóa')).toBeEnabled());
    expect(toggleOf('Tiêu hóa')).not.toBeChecked();
    expect(card('Chuyên khoa đang nhận khám')).toHaveTextContent('1 / 3');
  });

  it('gạt công tắc bị lỗi thì về vị trí cũ và báo lỗi', async () => {
    const { user } = renderPage({
      [patchOf(1)]: apiError(500, 'INTERNAL_ERROR', 'Đã xảy ra lỗi hệ thống.'),
    });
    await screen.findByText('Tiêu hóa');

    await user.click(toggleOf('Tiêu hóa'));

    expect(await screen.findByText('Đã xảy ra lỗi hệ thống.')).toBeInTheDocument();
    await waitFor(() => expect(toggleOf('Tiêu hóa')).toBeEnabled());
    expect(toggleOf('Tiêu hóa')).toBeChecked();
  });

  it('lọc không có khoa nào thì hiện màn trống và đặt lại được bộ lọc', async () => {
    const { user } = renderPage(
      {
        [LIST]: ({ url }) => ({
          body: url.includes('accepting=PAUSED') ? listBody({ items: [] }) : listBody(),
        }),
      },
      '/admin/chuyen-khoa?accepting=PAUSED',
    );

    expect(
      await screen.findByRole('heading', { name: 'Không có chuyên khoa nào' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Đặt lại bộ lọc' }));

    expect(await screen.findByText('Tiêu hóa')).toBeInTheDocument();
    expect(addressBar()).toHaveTextContent(/^$/);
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

    expect(await screen.findByText('Tiêu hóa')).toBeInTheDocument();
  });
});

describe('client/src/pages/AdminSpecialtiesPage.tsx · sửa chuyên khoa', () => {
  async function openDialog(api: MockApiRoutes = {}) {
    const result = renderPage(api);
    await screen.findByText('Tiêu hóa');
    await result.user.click(screen.getByRole('button', { name: 'Sửa chuyên khoa Tiêu hóa' }));
    const dialog = screen.getByRole('dialog', { name: 'Sửa chuyên khoa · Tiêu hóa' });
    return {
      ...result,
      dialog,
      field: (label: string) => within(dialog).getByLabelText(label),
      save: () => result.user.click(within(dialog).getByRole('button', { name: 'Lưu thay đổi' })),
    };
  }

  it('nút bút mở hộp điền sẵn thông tin của khoa', async () => {
    const { dialog, field } = await openDialog();

    expect(field('Tên chuyên khoa')).toHaveValue('Tiêu hóa');
    expect(field('Tên chuyên khoa')).toHaveFocus();
    expect(field('Phạm vi khám')).toHaveValue(gastro.shortDescription);
    expect(field('Lưu ý trước khi khám')).toHaveValue(gastro.note);
    expect(field('Giá khám')).toHaveValue('150.000');
    expect(dialog).toHaveTextContent('Giá mới chỉ áp dụng cho lịch đặt sau khi lưu.');
    expect(within(dialog).getByRole('switch', { name: 'Đang nhận khám' })).toBeChecked();
  });

  it('lưu gửi đủ thông tin, đóng hộp, bảng và thẻ số cập nhật', async () => {
    const changed = {
      ...gastro,
      name: 'Tiêu hóa - Gan mật',
      shortDescription: 'Khám gan mật.',
      note: 'Mang kết quả cũ.',
      price: 300_000,
      isActive: false,
    };
    let saved = false;
    const { user, dialog, field, save, fetchMock } = await openDialog({
      [LIST]: () => ({
        body: saved
          ? listBody({
              summary: { ...SUMMARY, activeSpecialties: 1, minPrice: 200_000 },
              items: [changed, skin, neuro],
            })
          : listBody(),
      }),
      [patchOf(1)]: () => {
        saved = true;
        return { body: changed };
      },
    });
    const replace = async (label: string, value: string) => {
      await user.clear(field(label));
      await user.type(field(label), value);
    };

    await replace('Tên chuyên khoa', changed.name);
    await replace('Phạm vi khám', changed.shortDescription);
    await replace('Lưu ý trước khi khám', changed.note);
    await replace('Giá khám', '300000');
    await user.click(within(dialog).getByRole('switch', { name: 'Đang nhận khám' }));
    await save();

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(requestBodies(fetchMock, patchOf(1))).toEqual([
      {
        name: 'Tiêu hóa - Gan mật',
        shortDescription: 'Khám gan mật.',
        note: 'Mang kết quả cũ.',
        price: 300_000,
        isActive: false,
      },
    ]);
    expect(screen.getByText('Đã lưu chuyên khoa')).toBeInTheDocument();
    const row = await rowOf('Tiêu hóa - Gan mật');
    expect(within(row).getByText('300.000 đ')).toBeInTheDocument();
    expect(card('Khung giá khám niêm yết')).toHaveTextContent('200.000 – 300.000 đ');
    expect(card('Chuyên khoa đang nhận khám')).toHaveTextContent('1 / 3');
  });

  it('lỗi hiện dưới từng ô, sửa ô nào thì xóa lỗi ô đó', async () => {
    const { user, field, save } = await openDialog({
      [patchOf(1)]: apiError(400, 'VALIDATION_ERROR', 'Đã có chuyên khoa trùng tên.', {
        name: 'Đã có chuyên khoa trùng tên.',
        shortDescription: 'Phạm vi khám tối đa 500 ký tự.',
        price: 'Giá khám là số nguyên từ 1.000 đến 10.000.000 đồng.',
      }),
    });

    await save();

    expect(await screen.findByText('Đã có chuyên khoa trùng tên.')).toBeInTheDocument();
    expect(field('Tên chuyên khoa')).toHaveAccessibleDescription('Đã có chuyên khoa trùng tên.');
    expect(field('Phạm vi khám')).toHaveAccessibleDescription('Phạm vi khám tối đa 500 ký tự.');
    expect(field('Giá khám')).toHaveAccessibleDescription(
      'Giá khám là số nguyên từ 1.000 đến 10.000.000 đồng.',
    );
    expect(field('Giá khám')).toHaveAttribute('aria-invalid', 'true');

    await user.type(field('Giá khám'), '0');

    expect(field('Giá khám')).toHaveAttribute('aria-invalid', 'false');
    expect(field('Giá khám')).toHaveAccessibleDescription(
      'Giá mới chỉ áp dụng cho lịch đặt sau khi lưu.',
    );
    expect(field('Tên chuyên khoa')).toHaveAttribute('aria-invalid', 'true');
  });

  it('ô giá chỉ nhận số, rời ô thì thêm dấu chấm, để trống thì gửi null cho máy chủ báo lỗi', async () => {
    const { user, field, save, fetchMock } = await openDialog({
      [patchOf(1)]: apiError(400, 'VALIDATION_ERROR', undefined, {
        price: 'Giá khám là số nguyên từ 1.000 đến 10.000.000 đồng.',
      }),
    });

    await user.clear(field('Giá khám'));
    await user.type(field('Giá khám'), '2a5 0-000');
    expect(field('Giá khám')).toHaveValue('250000');
    await user.tab();
    expect(field('Giá khám')).toHaveValue('250.000');

    await user.clear(field('Giá khám'));
    await save();

    await waitFor(() =>
      expect(requestBodies(fetchMock, patchOf(1))).toMatchObject([{ price: null }]),
    );
  });

  it('mới chuyển sang ô giá thì số giữ nguyên, không mất phần đang bôi đen', async () => {
    const { user, field } = await openDialog();

    await user.click(field('Lưu ý trước khi khám'));
    await user.tab();

    // Trình duyệt thật bỏ bôi đen khi giá trị bị đổi lúc nhận con trỏ, gõ vào sẽ nối thêm.
    expect(field('Giá khám')).toHaveFocus();
    expect(field('Giá khám')).toHaveValue('150.000');
    await user.keyboard('200000');
    expect(field('Giá khám')).toHaveValue('200000');
  });

  it('lỗi không gắn với ô nào thì báo thông báo và giữ hộp', async () => {
    const { save } = await openDialog({
      [patchOf(1)]: apiError(404, 'NOT_FOUND', 'Không tìm thấy dữ liệu.'),
    });

    await save();

    expect(await screen.findByText('Không tìm thấy dữ liệu.')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('Hủy đóng hộp, không gửi gì; mở lại thì là thông tin đã lưu', async () => {
    const { user, dialog, field, fetchMock } = await openDialog();

    await user.type(field('Tên chuyên khoa'), ' mới');
    await user.click(within(dialog).getByRole('button', { name: 'Hủy' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(requestBodies(fetchMock, patchOf(1))).toEqual([]);
    await user.click(screen.getByRole('button', { name: 'Sửa chuyên khoa Tiêu hóa' }));
    expect(screen.getByLabelText('Tên chuyên khoa')).toHaveValue('Tiêu hóa');
  });
});
