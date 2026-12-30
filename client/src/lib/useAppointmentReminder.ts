import { useMutation } from '@tanstack/react-query';
import { api, ApiError } from '../api/client';
import { useToast } from '../components';

export function useAppointmentReminder() {
  const { showToast } = useToast();
  return useMutation({
    mutationFn: (appointmentId: number) =>
      api.post<{ status: 'sent' | 'already_sent' | 'failed' | 'sending' }>(
        `/api/appointments/${appointmentId}/send-reminder`,
      ),
    onSuccess: ({ status }) => {
      if (status === 'sent') {
        showToast({ tone: 'success', title: 'Máy chủ thư đã nhận email nhắc lịch' });
      } else if (status === 'already_sent') {
        showToast({ tone: 'info', title: 'Yêu cầu nhắc lịch này đã được gửi trước đó' });
      } else if (status === 'sending') {
        showToast({ tone: 'info', title: 'Yêu cầu gửi email đang được xử lý' });
      } else {
        showToast({
          tone: 'error',
          title: 'Chưa gửi được email nhắc',
          description: 'Vui lòng thử lại sau.',
        });
      }
    },
    onError: (err) => {
      showToast({
        tone: 'error',
        title: 'Chưa gửi được email nhắc',
        description: err instanceof ApiError ? err.message : 'Vui lòng thử lại sau.',
      });
    },
  });
}
