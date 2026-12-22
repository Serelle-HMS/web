import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiClient } from './client';
import type { AdminPatientsResponse } from './types';

export const PATIENT_STATUSES = ['ALL', 'ACTIVE', 'LOCKED'] as const;
export const PATIENT_PROFILES = ['ALL', 'DECLARED', 'UNDECLARED'] as const;

export interface AdminPatientFilters {
  status: (typeof PATIENT_STATUSES)[number];
  profile: (typeof PATIENT_PROFILES)[number];
  q: string;
  page: number;
}

export function useAdminPatients(filters: AdminPatientFilters) {
  return useQuery({
    queryKey: ['admin', 'patients', filters],
    queryFn: ({ signal }) => {
      const { status, profile, page, q } = filters;
      const params = new URLSearchParams({ status, profile, page: String(page) });
      if (q) params.set('q', q);
      return apiClient.get<AdminPatientsResponse>(`/api/admin/patients?${params}`, { signal });
    },
    // Giữ bảng cũ trong lúc tải bộ lọc mới để không nháy.
    placeholderData: keepPreviousData,
  });
}
