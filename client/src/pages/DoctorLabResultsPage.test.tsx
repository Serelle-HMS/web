import { screen, within, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { DoctorLabResultListItem, DoctorLabResultsResponse } from '../api/types';
import { apiError } from '../test/mockApi';
import { renderWithProviders } from '../test/render';
import { DoctorLabResultsPage } from './DoctorLabResultsPage';

const route = '/bac-si/can-lam-sang';
const apiPath = 'GET /api/doctor/lab-results';
const row = (id: number, name: string, raw: string | null): DoctorLabResultListItem => ({
  appointmentId: id,
  date: '2026-12-24',
  patient: { id, fullName: name, patientCode: `BN${id}` },
  labResults: raw,
  images:
    id === 1 ? [{ id: 99, name: 'Ảnh mẫu', url: '/api/files/exam-images/99', size: 200 }] : [],
  followUpDate: id === 1 ? '2027-01-04' : null,
});
const first = row(1, 'Bệnh nhân mẫu A', 'Chỉ số | 3 | U/L | 2–4\nGhi chú do bác sĩ nhập');
const second = row(2, 'Bệnh nhân mẫu B', 'Nội dung B');
const response = (
  items: DoctorLabResultListItem[],
  page = 1,
  total = items.length,
): DoctorLabResultsResponse => ({
  items,
  page,
  pageSize: 2,
  total,
  counts: { all: 3, hasImages: 1, followUp: 1 },
});

describe('Kết quả cận lâm sàng', () => {
  it('hiển thị chi tiết, không tự suy diễn đánh giá, xem ảnh và đổi bệnh nhân', async () => {
    const { user } = renderWithProviders(<DoctorLabResultsPage />, {
      route,
      api: { [apiPath]: { body: response([first, second]) } },
    });
    const detail = within(
      await screen.findByRole('complementary', { name: 'Chi tiết kết quả cận lâm sàng' }),
    );
    expect(detail.getByText('Chưa ghi')).toBeInTheDocument();
    expect(detail.getByText('Ghi chú do bác sĩ nhập')).toBeInTheDocument();
    expect(detail.getByRole('link', { name: 'Mở hồ sơ' })).toHaveAttribute(
      'href',
      '/bac-si/benh-nhan/1',
    );
    await user.click(detail.getByRole('button', { name: 'Xem ảnh Ảnh mẫu' }));
    expect(
      within(screen.getByRole('dialog', { name: 'Ảnh mẫu' })).getByRole('img'),
    ).toHaveAttribute('src', '/api/files/exam-images/99');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Bệnh nhân mẫu B/ }));
    expect(detail.getByText('Nội dung B')).toBeInTheDocument();
    expect(detail.queryByText('Ghi chú do bác sĩ nhập')).not.toBeInTheDocument();
  });
  it('gọi filter và page đúng API, đặt lại lựa chọn và trang khi đổi bộ lọc', async () => {
    const requests: string[] = [];
    const { user } = renderWithProviders(<DoctorLabResultsPage />, {
      route,
      api: {
        [apiPath]: ({ url }) => {
          const params = new URL(url, 'http://localhost').searchParams;
          const page = Number(params.get('page'));
          const filter = params.get('filter');
          requests.push(`${filter}:${page}`);
          return {
            body:
              filter === 'HAS_IMAGES'
                ? response([first])
                : page === 2
                  ? response([row(3, 'Bệnh nhân mẫu C', 'Kết quả C')], 2, 3)
                  : response([first, second], 1, 3),
          };
        },
      },
    });
    await user.click(await screen.findByRole('button', { name: 'Trang sau' }));
    expect(await screen.findByText('Kết quả C')).toBeInTheDocument();
    expect(requests).toContain('ALL:2');
    await user.click(screen.getByRole('button', { name: /Có ảnh đính kèm/ }));
    await waitFor(() => expect(requests).toContain('HAS_IMAGES:1'));
    expect(await screen.findByText('Ghi chú do bác sĩ nhập')).toBeInTheDocument();
    expect(screen.queryByText('Kết quả C')).not.toBeInTheDocument();
  });
  it('hiện lỗi rồi thử lại và dữ liệu rỗng', async () => {
    let attempts = 0;
    const { user } = renderWithProviders(<DoctorLabResultsPage />, {
      route,
      api: {
        [apiPath]: () =>
          ++attempts === 1 ? apiError(500, 'INTERNAL_ERROR') : { body: response([]) },
      },
    });
    expect(screen.getByRole('status')).toHaveTextContent('Đang tải kết quả cận lâm sàng');
    await user.click(await screen.findByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByText('Chưa có kết quả cận lâm sàng phù hợp')).toBeInTheDocument();
  });
});
