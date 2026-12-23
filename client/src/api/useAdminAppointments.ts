import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiClient } from './client';
import type { AdminAppointmentsResponse } from './types';

export const APPOINTMENT_STATUS_FILTERS = [
  'ALL',
  'WAITING',
  'COMPLETED',
  'CANCELLED',
  'NO_SHOW',
] as const;
export const APPOINTMENT_PERIODS = ['WEEK', 'MONTH', 'CUSTOM'] as const;
export const APPOINTMENT_SORTS = [
  'code',
  'date',
  'specialty',
  'doctor',
  'patientCode',
  'price',
  'status',
] as const;

export interface AdminAppointmentFilters {
  status: (typeof APPOINTMENT_STATUS_FILTERS)[number];
  period: (typeof APPOINTMENT_PERIODS)[number];
  /** Chỉ dùng khi period = CUSTOM. */
  from: string;
  to: string;
  specialtyId: number | null;
  doctorId: number | null;
  q: string;
  /** null là thứ tự mặc định của máy chủ: mã phiếu giảm dần. */
  sort: (typeof APPOINTMENT_SORTS)[number] | null;
  order: 'asc' | 'desc';
  page: number;
}

/** Tham số khác mặc định, dùng chung cho địa chỉ trang và lời gọi API. */
export function appointmentParams(filters: AdminAppointmentFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.status !== 'ALL') params.set('status', filters.status);
  if (filters.period !== 'WEEK') params.set('period', filters.period);
  if (filters.period === 'CUSTOM') {
    params.set('from', filters.from);
    params.set('to', filters.to);
  }
  if (filters.specialtyId !== null) params.set('specialtyId', String(filters.specialtyId));
  if (filters.doctorId !== null) params.set('doctorId', String(filters.doctorId));
  if (filters.q) params.set('q', filters.q);
  if (filters.sort) {
    params.set('sort', filters.sort);
    params.set('order', filters.order);
  }
  if (filters.page > 1) params.set('page', String(filters.page));
  return params;
}

export function useAdminAppointments(filters: AdminAppointmentFilters) {
  return useQuery({
    queryKey: ['admin', 'appointments', filters],
    queryFn: ({ signal }) => {
      const params = appointmentParams(filters);
      params.set('status', filters.status);
      params.set('period', filters.period);
      params.set('page', String(filters.page));
      return apiClient.get<AdminAppointmentsResponse>(`/api/admin/appointments?${params}`, {
        signal,
      });
    },
    // Giữ bảng cũ trong lúc tải bộ lọc mới để không nháy.
    placeholderData: keepPreviousData,
  });
}
