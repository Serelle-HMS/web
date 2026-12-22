import { useEffect, useState } from 'react';

const SEARCH_DELAY_MS = 300;

/**
 * Ô tìm hiện ngay chữ đang gõ, ngừng gõ một chút mới ghi lên địa chỉ trang.
 * `onCommit` phải ổn định (useCallback) để hẹn giờ không bị đặt lại liên tục.
 */
export function useSearchDraft(query: string, onCommit: (value: string) => void) {
  const [search, setSearch] = useState(query);
  const [seenQuery, setSeenQuery] = useState(query);
  // Địa chỉ đổi từ bên ngoài (bấm lại mục ở thanh bên, đặt lại bộ lọc) thì ô tìm đổi theo.
  if (query !== seenQuery) {
    setSeenQuery(query);
    if (search.trim() !== query) setSearch(query);
  }

  useEffect(() => {
    const value = search.trim();
    if (value === query) return;
    const timer = setTimeout(() => onCommit(value), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [search, query, onCommit]);

  return [search, setSearch] as const;
}
