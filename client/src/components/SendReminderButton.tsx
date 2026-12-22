import { useMutation } from '@tanstack/react-query';
import { ApiError, apiClient } from '../api/client';
import { Button } from './Button';
import { useToast } from './Toast';

export function SendReminderButton({
  appointmentId,
  label = 'Gửi thử email nhắc',
}: {
  appointmentId: number;
  label?: string;
}) {
  const { showToast } = useToast();
  const send = useMutation({
    mutationFn: () =>
      apiClient.post<{ sent: boolean }>(`/api/appointments/${appointmentId}/send-reminder`),
    onSuccess: ({ sent }) =>
      showToast(
        sent
          ? { tone: 'success', title: 'Đã gửi email nhắc thử' }
          : { tone: 'error', title: 'Chưa gửi được email nhắc. Vui lòng thử lại.' },
      ),
    onError: (error) =>
      showToast({
        tone: 'error',
        title:
          error instanceof ApiError ? error.message : 'Không thể gửi email nhắc. Vui lòng thử lại.',
      }),
  });
  return (
    <Button variant="ghost" size="sm" isLoading={send.isPending} onClick={() => send.mutate()}>
      {label}
    </Button>
  );
}
