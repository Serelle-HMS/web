import { useQuery } from '@tanstack/react-query';
import { apiClient } from './client';
import type { DoctorMe } from './types';

export function useDoctorMe(enabled = true) {
  return useQuery({
    queryKey: ['doctor', 'me'],
    queryFn: ({ signal }) =>
      apiClient.get<DoctorMe>('/api/doctor/me', { signal, skipAuthRedirect: true }),
    enabled,
    retry: false,
    staleTime: 60_000,
  });
}
