import { ChevronLeft, ChevronRight, TrendingDown, TrendingUp } from 'lucide-react';
import { pageWindow } from '../lib/pagination';

export function formatDecimalVN(val: number): string {
  return val.toFixed(1).replace('.', ',');
}

export function TrendChip({ value }: { value: number | null }) {
  if (value === null || Number.isNaN(value)) return null;
  const up = value >= 0;
  return (
    <span className="adm-trend" data-dir={up ? 'up' : 'down'}>
      {up ? (
        <TrendingUp size={12} strokeWidth={2.2} aria-hidden="true" />
      ) : (
        <TrendingDown size={12} strokeWidth={2.2} aria-hidden="true" />
      )}
      {up ? '+' : ''}
      {formatDecimalVN(value)}%
    </span>
  );
}

export function AdminPagination({
  page,
  pageSize,
  total,
  onChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onChange: (nextPage: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (total <= 0) return null;
  const fromIdx = (page - 1) * pageSize + 1;
  const toIdx = Math.min(total, page * pageSize);

  return (
    <div className="adm-pager">
      <span className="tabular-nums">
        Hiển thị <strong>{fromIdx.toLocaleString('vi-VN')}</strong>–
        <strong>{toIdx.toLocaleString('vi-VN')}</strong> trên tổng{' '}
        <strong>{total.toLocaleString('vi-VN')}</strong> dòng
      </span>
      {totalPages > 1 && (
        <div className="adm-pager__btns" role="navigation" aria-label="Phân trang">
          <button
            type="button"
            className="adm-pager__page inline-flex items-center justify-center"
            disabled={page <= 1}
            aria-label="Trang trước"
            onClick={() => onChange(page - 1)}
          >
            <ChevronLeft size={15} aria-hidden="true" />
          </button>
          {pageWindow(page, totalPages).map((p, idx) =>
            p === 'gap' ? (
              <span key={`gap-${idx}`} className="adm-pager__gap" aria-hidden="true">
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                className="adm-pager__page"
                aria-label={`Trang ${p}`}
                aria-current={p === page ? 'page' : undefined}
                onClick={() => onChange(p)}
              >
                {p}
              </button>
            ),
          )}
          <button
            type="button"
            className="adm-pager__page inline-flex items-center justify-center"
            disabled={page >= totalPages}
            aria-label="Trang sau"
            onClick={() => onChange(page + 1)}
          >
            <ChevronRight size={15} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
