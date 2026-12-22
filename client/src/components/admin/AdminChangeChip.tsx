export interface AdminChangeChipProps {
  tone: 'up' | 'down' | 'neutral';
  children: string;
  /** Tắt mũi tên khi chip ghi tỷ lệ chứ không phải mức tăng giảm. */
  arrow?: boolean;
}

const TONE_CLASSES = {
  up: 'border-admin-trend-up-border bg-admin-trend-up-bg text-admin-trend-up-text font-semibold',
  down: 'border-admin-trend-down-border bg-admin-trend-down-bg text-admin-trend-down-text font-semibold',
  neutral: 'border-admin-border bg-admin-accent-soft text-admin-slate-mid font-medium',
};

const ARROWS = { up: '▲', down: '▼', neutral: null };

export function AdminChangeChip({ tone, children, arrow = true }: AdminChangeChipProps) {
  const symbol = arrow ? ARROWS[tone] : null;

  return (
    <span
      className={`inline-flex items-center rounded-pill border px-2 py-0.5 text-[10px] leading-[14px] whitespace-nowrap ${TONE_CLASSES[tone]}`}
    >
      {children}
      {symbol && (
        // Chip là flex nên phải giữ khoảng trắng đầu, không thì mũi tên dính vào số.
        <span aria-hidden="true" className="whitespace-pre">{` ${symbol}`}</span>
      )}
    </span>
  );
}
