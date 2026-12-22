import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';
import type { AdminSpecialtiesResponse, AdminSpecialty, UpdateSpecialtyBody } from './types';

export const SPECIALTY_ACCEPTING = ['ALL', 'ACTIVE', 'PAUSED'] as const;
export type SpecialtyAccepting = (typeof SPECIALTY_ACCEPTING)[number];

export function useAdminSpecialties(accepting: SpecialtyAccepting) {
  return useQuery({
    queryKey: ['admin', 'specialties', accepting],
    queryFn: ({ signal }) =>
      apiClient.get<AdminSpecialtiesResponse>(`/api/admin/specialties?accepting=${accepting}`, {
        signal,
      }),
    // Giữ bảng cũ trong lúc tải bộ lọc mới để không nháy.
    placeholderData: keepPreviousData,
  });
}

export function useUpdateSpecialty() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: UpdateSpecialtyBody }) =>
      apiClient.patch<AdminSpecialty>(`/api/admin/specialties/${id}`, body),
    // Trả promise để công tắc và hộp sửa giữ nguyên đến khi bảng và thẻ số tải lại xong.
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin'] }),
        // Tên, giá và trạng thái chuyên khoa còn hiện ở màn đặt khám và các ô chọn.
        queryClient.invalidateQueries({ queryKey: ['specialties'] }),
      ]),
  });
}
