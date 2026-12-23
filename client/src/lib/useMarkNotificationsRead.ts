import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../api/client';

/** Mục P12: danh sách vừa tải xong thì báo đã đọc hết, một lần cho mỗi lần mở trang. */
export function useMarkNotificationsRead(loaded: boolean) {
  const queryClient = useQueryClient();
  const markedRead = useRef(false);

  useEffect(() => {
    if (!loaded || markedRead.current) return;
    markedRead.current = true;
    void apiClient
      .post('/api/me/notifications/read-all')
      .then(async () => {
        const unreadKey = ['notifications', 'unread-count'];
        await queryClient.cancelQueries({ queryKey: unreadKey });
        queryClient.setQueryData(unreadKey, { count: 0 });
      })
      // Thao tác nền: nếu lỗi thì số trên chuông giữ nguyên và lần mở sau thử lại.
      .catch(() => undefined);
  }, [loaded, queryClient]);
}
