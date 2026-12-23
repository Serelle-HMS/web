import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ExamResultDetail, ExamResultListItem, User } from '../api/types';
import { renderWithProviders } from '../test/render';
import { ExamResultsPage } from './ExamResultsPage';

const user: User = {
  id: 1,
  email: 'patient@example.com',
  role: 'PATIENT',
  fullName: 'Nguyễn An',
  avatarUrl: null,
  hasProfile: true,
};
const item: ExamResultListItem = {
  appointmentId: 8,
  date: '2026-12-01',
  specialty: { id: 1, name: 'Nội khoa' },
  doctorName: 'BS. An',
  summary: 'Kết quả tốt',
  imageCount: 1,
  medicationCount: 1,
};
const detail: ExamResultDetail = {
  appointmentId: 8,
  date: item.date,
  timeSlot: '07:00',
  specialty: item.specialty,
  doctor: { id: 3, fullName: 'An', title: 'BS.', room: '101' },
  resultText: 'Kết quả tốt',
  labResults: 'Bình thường',
  images: [
    { id: 1, name: 'Ảnh phổi', fileName: 'phoi.jpg', size: 20, url: '/api/files/exam-images/1' },
  ],
  prescription: [{ id: 2, name: 'Thuốc A', dosage: '1 viên', instructions: 'Sau ăn' }],
  followUpDate: '2027-01-01',
};

describe('ExamResultsPage', () => {
  it('loads a selected result, displays its prescription and opens its image', async () => {
    const { user: actor } = renderWithProviders(<ExamResultsPage />, {
      route: '/ket-qua-kham?appointmentId=8',
      authUser: user,
      api: {
        'GET /api/me/exam-results': { body: [item] },
        'GET /api/me/exam-results/8': { body: detail },
      },
    });
    expect(await screen.findByText('Thuốc A')).toBeInTheDocument();
    expect(screen.getByText(/01\/01\/2027/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Bật nhắc uống thuốc' })).toHaveAttribute(
      'href',
      '/thong-bao?appointmentId=8',
    );
    await actor.click(screen.getByRole('button', { name: /Ảnh phổi/ }));
    const dialog = screen.getByRole('dialog', { name: 'Ảnh phổi' });
    expect(within(dialog).getByRole('img', { name: 'Ảnh phổi' })).toBeInTheDocument();
    await actor.click(within(dialog).getByRole('button', { name: 'Đóng' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
  it('links to appointments when no results exist', async () => {
    renderWithProviders(<ExamResultsPage />, {
      route: '/ket-qua-kham',
      authUser: user,
      api: { 'GET /api/me/exam-results': { body: [] } },
    });
    expect(await screen.findByRole('link', { name: 'Xem lịch hẹn' })).toHaveAttribute(
      'href',
      '/lich-hen',
    );
  });
  it('does not silently show a different visit when the requested result is missing', async () => {
    const { user: actor, fetchMock } = renderWithProviders(<ExamResultsPage />, {
      route: '/ket-qua-kham?appointmentId=999',
      authUser: user,
      api: {
        'GET /api/me/exam-results': { body: [item] },
        'GET /api/me/exam-results/8': { body: detail },
      },
    });
    expect(
      await screen.findByRole('heading', { name: 'Không tìm thấy kết quả khám' }),
    ).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith('/exam-results/8'))).toBe(
      false,
    );
    await actor.click(screen.getByRole('button', { name: 'Xem các kết quả khác' }));
    expect(await screen.findByText('Thuốc A')).toBeInTheDocument();
  });
});
