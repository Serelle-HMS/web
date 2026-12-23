import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiClient } from './client';
import type { AuditActor, AuditLogsResponse } from './types';

export const AUDIT_GROUPS = ['ALL', 'ACCOUNT', 'RECORD', 'CATALOG'] as const;
export const AUDIT_PERIODS = ['TODAY', 'LAST_7_DAYS', 'CUSTOM'] as const;

export interface AdminAuditLogFilters {
  group: (typeof AUDIT_GROUPS)[number];
  period: (typeof AUDIT_PERIODS)[number];
  /** Chỉ dùng khi period là CUSTOM. */
  from: string;
  to: string;
  actorUserId: number | null;
  page: number;
}

export function useAdminAuditLogs(filters: AdminAuditLogFilters) {
  return useQuery({
    queryKey: ['admin', 'audit-logs', filters],
    queryFn: ({ signal }) => {
      const { group, period, from, to, actorUserId, page } = filters;
      const params = new URLSearchParams({ group, period });
      if (period === 'CUSTOM') {
        params.set('from', from);
        params.set('to', to);
      }
      if (actorUserId !== null) params.set('actorUserId', String(actorUserId));
      params.set('page', String(page));
      return apiClient.get<AuditLogsResponse>(`/api/admin/audit-logs?${params}`, { signal });
    },
    // Giữ bảng cũ trong lúc tải bộ lọc mới để không nháy.
    placeholderData: keepPreviousData,
  });
}

/** Người có thể chọn ở bộ lọc "Người thực hiện": quản trị viên và bác sĩ. */
export function useAuditActors() {
  return useQuery({
    queryKey: ['admin', 'audit-actors'],
    queryFn: ({ signal }) =>
      apiClient.get<AuditActor[]>('/api/admin/audit-logs/actors', { signal }),
  });
}
