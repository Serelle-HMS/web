import { screen, within } from '@testing-library/react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { expect, it } from 'vitest';
import { MOCK_HEALTH_PACKAGES as packages } from '../api/mocks/health-packages.mock';
import { RouteGuard } from '../routes';
import { renderWithProviders } from '../test/render';
import { PackageDetailPage } from './PackageDetailPage';
import { PackagesPage } from './PackagesPage';

function renderCatalog(route = '/goi-kham') {
  return renderWithProviders(
    <Routes>
      <Route path="/goi-kham" element={<PackagesPage />} />
      <Route path="/goi-kham/:slug" element={<PackageDetailPage />} />
      <Route
        path="/dat-lich/chuyen-khoa"
        element={
          <RouteGuard isPublic={false} roles={['PATIENT']}>
            <h1>Chọn chuyên khoa</h1>
          </RouteGuard>
        }
      />
      <Route path="/dang-nhap" element={<LoginDestination />} />
    </Routes>,
    {
      path: '/*',
      route,
      api: {
        'GET /api/health-packages': { body: packages },
        'GET /api/specialties': {
          body: [
            {
              id: 1,
              name: 'Tiêu hóa',
              price: 185000,
              shortDescription: 'Khám tiêu hóa.',
              scope: [],
              note: '',
              doctors: [],
            },
          ],
        },
      },
    },
  );
}

function LoginDestination() {
  const { state } = useLocation();
  return <output>{state.from.pathname}</output>;
}

it('hiển thị giá dịch vụ và đưa khách sang đăng nhập khi đặt lịch khám', async () => {
  const { user } = renderCatalog();
  await user.click(
    await screen.findByRole('link', { name: 'Xem chi tiết Gói sức khỏe TT25 – Nữ' }),
  );
  expect(
    await screen.findByRole('heading', { level: 1, name: 'Gói sức khỏe TT25 – Nữ' }),
  ).toBeInTheDocument();
  const table = screen.getByRole('table', { name: 'Gói khám bao gồm' });
  expect(within(table).getByRole('cell', { name: 'Siêu âm hai bên tuyến vú' })).toBeInTheDocument();
  expect(within(table).getByText('1.350.000 ₫')).toBeInTheDocument();
  expect(screen.queryByText(/tham khảo|Hoàn Mỹ/i)).not.toBeInTheDocument();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  await user.click(screen.getAllByRole('link', { name: 'Đặt lịch gói khám' })[0]);
  expect(await screen.findByText('/dat-lich/chuyen-khoa')).toBeInTheDocument();
});

it('đưa đường dẫn chuyên khoa cũ về danh mục gói khám', async () => {
  renderCatalog('/goi-kham/mat');
  expect(await screen.findByRole('heading', { level: 1, name: 'Gói khám' })).toBeInTheDocument();
});

it('dùng cùng một ảnh cho thẻ TT25 nam và hero chi tiết', async () => {
  const { user, container } = renderCatalog('/goi-kham?type=package');
  const card = await screen.findByRole('link', { name: 'Xem chi tiết Gói sức khỏe TT25 – Nam' });
  const photo = card.querySelector('img')?.getAttribute('src');
  expect(photo).toBe('/images/packages/hm-tt25-nam.webp');

  await user.click(card);
  await screen.findByRole('heading', { level: 1, name: 'Gói sức khỏe TT25 – Nam' });
  const hero = container.querySelector('.detail-hero__photo');
  expect(hero).toHaveAttribute('src', photo);
  expect(hero).toHaveAttribute(
    'srcset',
    `${photo} 880w, /images/packages/hm-tt25-nam-full.jpg 1920w`,
  );
});

it('thay đổi loại dịch vụ trong một danh mục và dùng bộ lọc chung', async () => {
  const { user } = renderCatalog();
  const catalog = screen.getByRole('region', { name: 'Danh mục dịch vụ' });
  const specialty = await within(catalog).findByRole('link', { name: 'Đặt lịch khám Tiêu hóa' });
  expect(specialty).toHaveAttribute('href', '/dat-lich/bac-si?specialtyId=1');
  expect(within(catalog).getByText('/ lượt')).toBeInTheDocument();
  expect(
    within(catalog).getByRole('link', { name: 'Xem chi tiết Gói sức khỏe TT25 – Nữ' }),
  ).toBeInTheDocument();

  await user.click(within(catalog).getByRole('link', { name: 'Gói khám sức khỏe' }));
  expect(
    within(catalog).queryByRole('link', { name: 'Đặt lịch khám Tiêu hóa' }),
  ).not.toBeInTheDocument();
  expect(within(catalog).getByText(/1.350.000/)).toBeInTheDocument();

  await user.click(within(catalog).getByRole('link', { name: 'Khám chuyên khoa' }));
  expect(
    within(catalog).queryByRole('link', { name: 'Xem chi tiết Gói sức khỏe TT25 – Nữ' }),
  ).not.toBeInTheDocument();
  await user.type(within(catalog).getByRole('searchbox'), 'khong-co-dich-vu');
  await user.click(within(catalog).getByRole('button', { name: 'Áp dụng' }));
  expect(await within(catalog).findByText('Không tìm thấy dịch vụ')).toBeInTheDocument();
  await user.click(within(catalog).getByRole('button', { name: 'Xóa bộ lọc' }));
  expect(
    await within(catalog).findByRole('link', { name: 'Đặt lịch khám Tiêu hóa' }),
  ).toBeInTheDocument();
});
