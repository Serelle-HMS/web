import { useQuery } from '@tanstack/react-query';
import { apiClient } from './client';
import type { Appointment } from './types';

export function useAppointmentTicket(id: number | null) {
  return useQuery({
    queryKey: ['appointments', id],
    queryFn: ({ signal }) => apiClient.get<Appointment>(`/api/appointments/${id}`, { signal }),
    enabled: id !== null,
    retry: false,
  });
}
