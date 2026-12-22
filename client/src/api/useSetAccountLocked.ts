import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';
import type { AccountLockResult } from './types';

/** Khóa hoặc mở khóa tài khoản bệnh nhân, bác sĩ (mục 5.38). */
export function useSetAccountLocked() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, locked }: { userId: number; locked: boolean }) =>
      apiClient.patch<AccountLockResult>(`/api/admin/users/${userId}/lock`, { locked }),
    // Bảng và thẻ số của cả A3 lẫn A5 đều đổi theo. Trả promise để hộp thoại đóng khi đã tải lại.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['admin'] }),
  });
}
