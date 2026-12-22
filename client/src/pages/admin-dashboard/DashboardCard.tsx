import { type MouseEvent, type ReactNode, useId } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { UseQueryResult } from '@tanstack/react-query';
import { AdminButton } from '../../components/admin';

export interface DashboardCardProps<T> {
  title: string;
  /** Màn quản lý mở ra khi bấm thẻ, theo prototype Figma. */
  to?: string;
  /** Thêm cạnh tiêu đề, ví dụ icon ⓘ. */
  hint?: ReactNode;
  /** Ô chọn kỳ ở góc phải. */
  action: ReactNode;
  query: UseQueryResult<T>;
  children: (data: T) => ReactNode;
  className?: string;
}

/** Khung một ô của màn Tổng quan: tự lo trạng thái đang tải và tải lỗi của riêng ô đó. */
export function DashboardCard<T>({
  title,
  to,
  hint,
  action,
  query,
  children,
  className = '',
}: DashboardCardProps<T>) {
  const titleId = useId();
  const navigate = useNavigate();

  // Bắt cú bấm trên cả thẻ thay vì phủ link lên trên, để chú giải khi rê chuột vào biểu đồ còn hiện.
  function openFromCard(event: MouseEvent<HTMLElement>) {
    if (!to || (event.target as HTMLElement).closest('a, button, select')) return;
    navigate(to);
  }

  return (
    <section
      aria-labelledby={titleId}
      aria-busy={query.isFetching}
      onClick={openFromCard}
      className={`flex min-w-0 flex-col gap-3 rounded-lg border border-admin-border bg-admin-surface px-3.5 py-4 min-[1440px]:px-[18px] ${to ? 'cursor-pointer' : ''} ${className}`}
    >
      <div className="flex items-center justify-between gap-1.5 min-[1440px]:gap-2">
        <div className="flex min-w-0 items-center gap-1">
          <h2 id={titleId} className="truncate text-admin-card-title">
            {to ? <Link to={to}>{title}</Link> : title}
          </h2>
          {hint}
        </div>
        {action}
      </div>
      {query.data !== undefined ? (
        <div
          className={`flex min-h-0 flex-1 flex-col gap-3 ${query.isPlaceholderData ? 'opacity-60' : ''}`}
        >
          {children(query.data)}
        </div>
      ) : query.isError ? (
        <div className="flex min-h-24 flex-1 flex-col items-center justify-center gap-2 text-center">
          <p role="alert">{query.error.message}</p>
          <AdminButton onClick={() => query.refetch()}>Thử lại</AdminButton>
        </div>
      ) : (
        <p
          role="status"
          className="flex min-h-24 flex-1 items-center justify-center text-admin-text-secondary"
        >
          Đang tải…
        </p>
      )}
    </section>
  );
}
