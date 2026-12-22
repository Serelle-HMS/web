import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatNumberVN } from '../../lib/numbers';

export interface AdminPaginationProps {
  page: number;
  pageSize: number;
  total: number;
  /** Phần chữ sau tổng số, ví dụ "tài khoản bệnh nhân". */
  itemLabel: string;
  onPageChange: (page: number) => void;
}

/** Số trang cần hiện; null là chỗ rút gọn bằng dấu "…". */
function visiblePages(page: number, totalPages: number): (number | null)[] {
  const wanted = new Set([1, totalPages, page - 1, page, page + 1]);
  if (page <= 2) wanted.add(2).add(3);
  if (page >= totalPages - 1) wanted.add(totalPages - 1).add(totalPages - 2);

  const sorted = [...wanted].filter((n) => n >= 1 && n <= totalPages).sort((a, b) => a - b);
  const pages: (number | null)[] = [];
  for (const current of sorted) {
    const previous = pages.at(-1) ?? 0;
    // Chỉ thiếu đúng một trang thì ghi luôn số đó thay cho dấu "…".
    if (current - previous === 2) pages.push(current - 1);
    else if (current - previous > 2) pages.push(null);
    pages.push(current);
  }
  return pages;
}

const ARROW_CLASSES =
  'flex size-7 cursor-pointer items-center justify-center rounded-pill border border-admin-border bg-admin-surface disabled:cursor-default disabled:border-transparent disabled:bg-transparent disabled:text-admin-slate-light';

export function AdminPagination({
  page,
  pageSize,
  total,
  itemLabel,
  onPageChange,
}: AdminPaginationProps) {
  if (total === 0) return null;

  const totalPages = Math.ceil(total / pageSize);
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <nav aria-label="Phân trang" className="flex items-center justify-between gap-4 px-1 pt-0.5">
      <p className="text-admin-table text-admin-text-secondary">
        {`Hiển thị ${formatNumberVN(from)}–${formatNumberVN(to)} trên ${formatNumberVN(total)} ${itemLabel}`}
      </p>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          aria-label="Trang trước"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className={ARROW_CLASSES}
        >
          <ChevronLeft size={14} strokeWidth={1.75} />
        </button>
        <ul className="flex items-center gap-1.5">
          {visiblePages(page, totalPages).map((value, index) => (
            <li key={value ?? `gap-${index}`}>
              {value === null ? (
                <span className="flex h-[26px] w-6 items-center justify-center text-admin-table text-admin-text-secondary">
                  …
                </span>
              ) : (
                <button
                  type="button"
                  aria-label={`Trang ${formatNumberVN(value)}`}
                  aria-current={value === page ? 'page' : undefined}
                  onClick={() => onPageChange(value)}
                  className={[
                    'flex h-[26px] min-w-6 cursor-pointer items-center justify-center rounded-pill px-1.5',
                    value === page
                      ? 'bg-admin-accent text-admin-nav-active text-admin-on-accent'
                      : 'text-admin-table text-admin-text-secondary hover:bg-admin-accent-soft',
                  ].join(' ')}
                >
                  {formatNumberVN(value)}
                </button>
              )}
            </li>
          ))}
        </ul>
        <button
          type="button"
          aria-label="Trang sau"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className={ARROW_CLASSES}
        >
          <ChevronRight size={14} strokeWidth={1.75} />
        </button>
      </div>
    </nav>
  );
}
