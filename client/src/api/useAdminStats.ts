import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiClient } from './client';
import type {
  AdminAgeGroupStat,
  AdminCapacityPeriod,
  AdminCapacityStats,
  AdminPatientProfileStats,
  AdminRecentPeriod,
  AdminReturnRate,
  AdminSpecialtyVisits,
  AdminUpcomingPeriod,
  AdminUpcomingSchedule,
  AdminVisitsByMonth,
  AdminWeekCount,
  AdminWeeklyPatients,
} from './types';

// Mỗi ô của màn Tổng quan có queryKey riêng nên đổi kỳ ô nào thì chỉ ô đó tải lại.
function useAdminStat<T>(name: string, query = '') {
  return useQuery({
    queryKey: ['admin', 'stats', name, query],
    queryFn: ({ signal }) => apiClient.get<T>(`/api/admin/stats/${name}${query}`, { signal }),
    // Giữ số cũ trong lúc tải kỳ mới để thẻ không nháy.
    placeholderData: keepPreviousData,
  });
}

export const useCapacityStats = (period: AdminCapacityPeriod) =>
  useAdminStat<AdminCapacityStats>('capacity', `?period=${period}`);

/** Gắn kỳ vào dữ liệu để chip "trong 7 ngày" luôn khớp với số đang hiện, kể cả lúc đang đổi kỳ. */
export function usePatientProfileStats(period: AdminRecentPeriod) {
  return useQuery({
    queryKey: ['admin', 'stats', 'patients', period],
    queryFn: async ({ signal }) => ({
      ...(await apiClient.get<AdminPatientProfileStats>(
        `/api/admin/stats/patients?period=${period}`,
        { signal },
      )),
      period,
    }),
    placeholderData: keepPreviousData,
  });
}

export const useReturnRate = (period: AdminRecentPeriod) =>
  useAdminStat<AdminReturnRate>('return-rate', `?period=${period}`);

export const useVisitsByMonth = (year: number) =>
  useAdminStat<AdminVisitsByMonth>('visits-by-month', `?year=${year}`);

export const useVisitsBySpecialty = (period: AdminRecentPeriod) =>
  useAdminStat<AdminSpecialtyVisits[]>('visits-by-specialty', `?period=${period}`);

export const useUpcomingSchedules = (period: AdminUpcomingPeriod) =>
  useAdminStat<AdminUpcomingSchedule[]>('upcoming', `?period=${period}`);

export const usePatientsByWeek = (weeks: AdminWeekCount) =>
  useAdminStat<AdminWeeklyPatients[]>('patients-by-week', `?weeks=${weeks}`);

export const useAgeGroups = () => useAdminStat<AdminAgeGroupStat[]>('age-groups');
