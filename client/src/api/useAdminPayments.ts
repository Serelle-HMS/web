import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiClient } from './client';
import type { AdminPaymentsResponse } from './types';

export const PAYMENT_STATUS_FILTERS = ['ALL', 'PAID', 'REFUNDED'] as const;
export const PAYMENT_PERIODS = ['WEEK', 'MONTH', 'CUSTOM'] as const;
export const PAYMENT_SORTS = [
  'code',
  'paidAt',
  'appointmentCode',
  'specialty',
  'patientCode',
  'amount',
  'status',
] as const;

export interface AdminPaymentFilters {
  status: (typeof PAYMENT_STATUS_FILTERS)[number];
  period: (typeof PAYMENT_PERIODS)[number];
  /** Chỉ dùng khi period = CUSTOM. */
  from: string;
  to: string;
  specialtyId: number | null;
  q: string;
  /** null là thứ tự mặc định của máy chủ: mã giao dịch giảm dần. */
  sort: (typeof PAYMENT_SORTS)[number] | null;
  order: 'asc' | 'desc';
  page: number;
}

/** Tham số khác mặc định, dùng chung cho địa chỉ trang và lời gọi API. */
export function paymentParams(filters: AdminPaymentFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.status !== 'ALL') params.set('status', filters.status);
  if (filters.period !== 'WEEK') params.set('period', filters.period);
  if (filters.period === 'CUSTOM') {
    params.set('from', filters.from);
    params.set('to', filters.to);
  }
  if (filters.specialtyId !== null) params.set('specialtyId', String(filters.specialtyId));
  if (filters.q) params.set('q', filters.q);
  if (filters.sort) {
    params.set('sort', filters.sort);
    params.set('order', filters.order);
  }
  if (filters.page > 1) params.set('page', String(filters.page));
  return params;
}

export function useAdminPayments(filters: AdminPaymentFilters) {
  return useQuery({
    queryKey: ['admin', 'payments', filters],
    queryFn: ({ signal }) => {
      const params = paymentParams(filters);
      params.set('status', filters.status);
      params.set('period', filters.period);
      params.set('page', String(filters.page));
      return apiClient.get<AdminPaymentsResponse>(`/api/admin/payments?${params}`, { signal });
    },
    // Giữ bảng cũ trong lúc tải bộ lọc mới để không nháy.
    placeholderData: keepPreviousData,
  });
}
