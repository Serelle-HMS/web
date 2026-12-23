import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { DoctorAppointmentDetail, ExamResult, User } from '../api/types';
import { apiError, requestBodies } from '../test/mockApi';
import { renderWithProviders } from '../test/render';
import { DoctorExamResultPage } from './DoctorExamResultPage';

const doctor: User = {
  id: 2,
  email: 'doctor@example.com',
  role: 'DOCTOR',
  fullName: 'Bác sĩ An',
  avatarUrl: null,
  hasProfile: true,
};
const appointment: DoctorAppointmentDetail = {
  id: 4,
  ticketNumber: 2,
  date: '2026-12-21',
  timeSlot: '07:00',
  visitStatus: 'IN_PROGRESS',
  hasInsurance: true,
  patient: {
    id: 9,
    fullName: 'Nguyễn An',
    patientCode: 'BN000009',
    gender: 'FEMALE',
    dateOfBirth: '1990-01-01',
    phone: '0912345678',
    allergyStatus: 'HAS',
    allergyNote: 'Penicillin',
  },
  previousVisit: null,
};
const result: ExamResult = {
  appointmentId: 4,
  resultText: '',
  labResults: null,
  followUpDate: null,
  prescription: [],
  images: [],
  createdAt: null,
  updatedAt: null,
};
const api = {
  'GET /api/doctor/appointments/4': { body: appointment },
  'GET /api/doctor/appointments/4/exam-result': { body: result },
  'PUT /api/doctor/appointments/4/exam-result': {
    body: { ...result, resultText: 'Khám bình thường' },
  },
};

describe('DoctorExamResultPage', () => {
  it('validates the result and medicine before saving', async () => {
    const { user, fetchMock } = renderWithProviders(<DoctorExamResultPage />, {
      route: '/bac-si/nhap-ket-qua/4',
      path: '/bac-si/nhap-ket-qua/:id',
      authUser: doctor,
      api,
    });
    await user.click(await screen.findByRole('button', { name: 'Lưu kết quả và hoàn tất' }));
    expect(await screen.findByText('Vui lòng nhập kết quả khám và điều trị.')).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Kết quả khám và điều trị/), 'Khám bình thường');
    await user.click(screen.getByRole('button', { name: 'Thêm thuốc' }));
    await user.click(screen.getByRole('button', { name: 'Lưu kết quả và hoàn tất' }));
    expect(screen.getByText('Mỗi dòng thuốc cần có tên thuốc và liều dùng.')).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Tên thuốc 1/), 'Thuốc A');
    await user.type(screen.getByLabelText(/Liều dùng 1/), '1 viên');
    await user.click(screen.getByRole('button', { name: 'Lưu kết quả và hoàn tất' }));
    expect(await screen.findByTestId('location')).toHaveTextContent('/bac-si/lich-hen');
    expect(requestBodies(fetchMock, 'PUT /api/doctor/appointments/4/exam-result')).toEqual([
      expect.objectContaining({
        resultText: 'Khám bình thường',
        prescription: [{ name: 'Thuốc A', dosage: '1 viên', instructions: '' }],
      }),
    ]);
  });
  it('rejects non-JPEG files before upload', async () => {
    const { fetchMock } = renderWithProviders(<DoctorExamResultPage />, {
      route: '/bac-si/nhap-ket-qua/4',
      path: '/bac-si/nhap-ket-qua/:id',
      authUser: doctor,
      api,
    });
    const input = await screen.findByLabelText(/Chọn hoặc kéo thả ảnh JPG/);
    fireEvent.change(input, {
      target: { files: [new File(['x'], 'file.png', { type: 'image/png' })] },
    });
    expect(await screen.findByText('Chỉ nhận ảnh JPG không quá 5 MB.')).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith('/images'))).toBe(false);
  });
  it('does not upload the same image again when saving the result needs a retry', async () => {
    let attempts = 0;
    const { user, fetchMock } = renderWithProviders(<DoctorExamResultPage />, {
      route: '/bac-si/nhap-ket-qua/4',
      path: '/bac-si/nhap-ket-qua/:id',
      authUser: doctor,
      api: {
        ...api,
        'POST /api/doctor/appointments/4/images': {
          status: 201,
          body: [
            {
              id: 7,
              name: 'ketqua',
              fileName: 'ketqua.jpg',
              size: 3,
              url: '/api/files/exam-images/7',
            },
          ],
        },
        'PUT /api/doctor/appointments/4/exam-result': () =>
          ++attempts === 1
            ? apiError(500, 'INTERNAL_ERROR')
            : { body: { ...result, resultText: 'Khám bình thường' } },
      },
    });
    await user.type(await screen.findByLabelText(/Kết quả khám và điều trị/), 'Khám bình thường');
    await user.upload(
      screen.getByLabelText(/Chọn hoặc kéo thả ảnh JPG/),
      new File(['jpg'], 'ketqua.jpg', { type: 'image/jpeg' }),
    );
    await user.click(screen.getByRole('button', { name: 'Lưu kết quả và hoàn tất' }));
    expect(
      await screen.findByText(/Các ảnh đã xử lý thành công sẽ được giữ lại/),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Lưu kết quả và hoàn tất' }));
    expect(await screen.findByTestId('location')).toHaveTextContent('/bac-si/lich-hen');
    expect(
      fetchMock.mock.calls.filter(
        ([url, options]) => String(url).endsWith('/images') && options?.method === 'POST',
      ),
    ).toHaveLength(1);
  });
  it('does not delete an existing image if saving the result fails', async () => {
    const withImage = {
      ...result,
      images: [
        { id: 7, name: 'Anh cu', fileName: 'anh.jpg', size: 100, url: '/api/files/exam-images/7' },
      ],
    };
    const { user, fetchMock } = renderWithProviders(<DoctorExamResultPage />, {
      route: '/bac-si/nhap-ket-qua/4',
      path: '/bac-si/nhap-ket-qua/:id',
      authUser: doctor,
      api: {
        ...api,
        'GET /api/doctor/appointments/4/exam-result': { body: withImage },
        'PUT /api/doctor/appointments/4/exam-result': apiError(500, 'INTERNAL_ERROR'),
      },
    });
    await user.type(await screen.findByLabelText(/Kết quả khám và điều trị/), 'Khám bình thường');
    await user.click(screen.getByRole('button', { name: 'Xóa ảnh' }));
    await user.click(screen.getByRole('button', { name: 'Lưu kết quả và hoàn tất' }));
    expect(
      await screen.findByText(/Các ảnh đã xử lý thành công sẽ được giữ lại/),
    ).toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some(
        ([url, options]) => String(url).endsWith('/images/7') && options?.method === 'DELETE',
      ),
    ).toBe(false);
  });
  it('reports when the result was saved but an image could not be deleted', async () => {
    const withImage = {
      ...result,
      images: [
        { id: 7, name: 'Anh cu', fileName: 'anh.jpg', size: 100, url: '/api/files/exam-images/7' },
      ],
    };
    const { user } = renderWithProviders(<DoctorExamResultPage />, {
      route: '/bac-si/nhap-ket-qua/4',
      path: '/bac-si/nhap-ket-qua/:id',
      authUser: doctor,
      api: {
        ...api,
        'GET /api/doctor/appointments/4/exam-result': { body: withImage },
        'DELETE /api/doctor/appointments/4/images/7': apiError(500, 'INTERNAL_ERROR'),
      },
    });
    await user.type(await screen.findByLabelText(/Kết quả khám và điều trị/), 'Khám bình thường');
    await user.click(screen.getByRole('button', { name: 'Xóa ảnh' }));
    await user.click(screen.getByRole('button', { name: 'Lưu kết quả và hoàn tất' }));
    expect(
      await screen.findByText(/Đã lưu kết quả, nhưng chưa xóa được một số ảnh/),
    ).toBeInTheDocument();
    expect(screen.queryByTestId('location')).not.toBeInTheDocument();
  });
  it('warns when the server removes image metadata but reports a deletion error', async () => {
    let deleted = false;
    const withImage = {
      ...result,
      images: [
        { id: 7, name: 'Anh cu', fileName: 'anh.jpg', size: 100, url: '/api/files/exam-images/7' },
      ],
    };
    const { user, fetchMock } = renderWithProviders(<DoctorExamResultPage />, {
      route: '/bac-si/nhap-ket-qua/4',
      path: '/bac-si/nhap-ket-qua/:id',
      authUser: doctor,
      api: {
        ...api,
        'GET /api/doctor/appointments/4/exam-result': () => ({
          body: deleted ? result : withImage,
        }),
        'DELETE /api/doctor/appointments/4/images/7': () => {
          deleted = true;
          return apiError(500, 'INTERNAL_ERROR');
        },
      },
    });
    await user.type(await screen.findByLabelText(/Kết quả khám và điều trị/), 'Khám bình thường');
    await user.click(screen.getByRole('button', { name: 'Xóa ảnh' }));
    await user.click(screen.getByRole('button', { name: 'Lưu kết quả và hoàn tất' }));
    expect(await screen.findByText(/cần kiểm tra tệp lưu trữ/)).toBeInTheDocument();
    expect(screen.queryByTestId('location')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lưu kết quả và hoàn tất' })).toBeDisabled();
    expect(
      fetchMock.mock.calls.filter(
        ([url, options]) => String(url).endsWith('/images/7') && options?.method === 'DELETE',
      ),
    ).toHaveLength(1);
  });
  it('blocks a repeated upload when the server response does not establish whether images were saved', async () => {
    const { user, fetchMock } = renderWithProviders(<DoctorExamResultPage />, {
      route: '/bac-si/nhap-ket-qua/4',
      path: '/bac-si/nhap-ket-qua/:id',
      authUser: doctor,
      api: { ...api, 'POST /api/doctor/appointments/4/images': apiError(500, 'INTERNAL_ERROR') },
    });
    await user.type(await screen.findByLabelText(/Kết quả khám và điều trị/), 'Khám bình thường');
    await user.upload(
      screen.getByLabelText(/Chọn hoặc kéo thả ảnh JPG/),
      new File(['jpg'], 'ketqua.jpg', { type: 'image/jpeg' }),
    );
    await user.click(screen.getByRole('button', { name: 'Lưu kết quả và hoàn tất' }));
    expect(
      await screen.findByText(/Không xác định được ảnh đã tải lên hay chưa/),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lưu kết quả và hoàn tất' })).toBeDisabled();
    expect(
      fetchMock.mock.calls.filter(
        ([url, options]) => String(url).endsWith('/images') && options?.method === 'POST',
      ),
    ).toHaveLength(1);
    expect(requestBodies(fetchMock, 'PUT /api/doctor/appointments/4/exam-result')).toHaveLength(0);
  });
  it('allows correcting a file rejected by the server before it was saved', async () => {
    const { user } = renderWithProviders(<DoctorExamResultPage />, {
      route: '/bac-si/nhap-ket-qua/4',
      path: '/bac-si/nhap-ket-qua/:id',
      authUser: doctor,
      api: { ...api, 'POST /api/doctor/appointments/4/images': apiError(400, 'FILE_INVALID') },
    });
    await user.type(await screen.findByLabelText(/Kết quả khám và điều trị/), 'Khám bình thường');
    await user.upload(
      screen.getByLabelText(/Chọn hoặc kéo thả ảnh JPG/),
      new File(['jpg'], 'ketqua.jpg', { type: 'image/jpeg' }),
    );
    await user.click(screen.getByRole('button', { name: 'Lưu kết quả và hoàn tất' }));
    expect((await screen.findAllByRole('alert')).length).toBeGreaterThan(0);
    expect(
      screen.queryByText(/Không xác định được ảnh đã tải lên hay chưa/),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lưu kết quả và hoàn tất' })).toBeEnabled();
  });
});
