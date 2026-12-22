import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';
import type { AdminDoctor, AdminDoctorsResponse, CreateDoctorBody, Specialty } from './types';

export const DOCTOR_STATUSES = ['ALL', 'ACTIVE', 'LOCKED'] as const;
export const DOCTOR_ACCEPTING = ['ALL', 'ACCEPTING', 'PAUSED'] as const;

/** Tab Tài khoản: có page nên máy chủ phân trang. */
export interface DoctorAccountFilters {
  status: (typeof DOCTOR_STATUSES)[number];
  q: string;
  page: number;
}

/** Tab Nhận khám: không gửi page để lấy mọi bác sĩ. */
export interface DoctorBookingFilters {
  accepting: (typeof DOCTOR_ACCEPTING)[number];
  specialtyId: number | null;
  q: string;
}

export function useAdminDoctors(filters: DoctorAccountFilters | DoctorBookingFilters) {
  return useQuery({
    queryKey: ['admin', 'doctors', filters],
    queryFn: ({ signal }) => {
      const params = new URLSearchParams();
      for (const [key, value] of Object.entries(filters)) {
        if (value !== null && value !== '') params.set(key, String(value));
      }
      return apiClient.get<AdminDoctorsResponse>(`/api/admin/doctors?${params}`, { signal });
    },
    // Giữ bảng cũ trong lúc tải bộ lọc mới để không nháy.
    placeholderData: keepPreviousData,
  });
}

/** Chuyên khoa đang mở, dùng cho ô chọn ở hộp tạo tài khoản và bộ lọc. */
export function useSpecialtyOptions() {
  return useQuery({
    queryKey: ['specialties'],
    queryFn: ({ signal }) => apiClient.get<Specialty[]>('/api/specialties', { signal }),
  });
}

export function useCreateDoctor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateDoctorBody) => apiClient.post<AdminDoctor>('/api/admin/doctors', body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin'] }),
  });
}

export function useSetDoctorAccepting() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      doctorId,
      isAcceptingBookings,
    }: {
      doctorId: number;
      isAcceptingBookings: boolean;
    }) =>
      apiClient.patch<AdminDoctor>(`/api/admin/doctors/${doctorId}/accepting`, {
        isAcceptingBookings,
      }),
    // Trả promise để công tắc giữ vị trí mới đến khi bảng và thẻ số tải lại xong.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['admin'] }),
  });
}
