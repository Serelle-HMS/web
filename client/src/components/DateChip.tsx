export type DateChipState = 'default' | 'selected' | 'today' | 'disabled';

export interface DateChipProps {
  /** Nhãn thứ ngắn gọn, ví dụ "T2", "T3", "T4", "T5", "T6". */
  weekdayLabel: string;
  /** Nhãn ngày ngắn gọn, ví dụ "04/12". */
  dayLabel: string;
  state?: DateChipState;
  /**
   * Dòng phụ dưới cùng:
   * - `today`: mặc định "Hôm nay"
   * - `disabled` (theo Q12): "Hết chỗ" hoặc "Đã qua" (mặc định "Hết chỗ")
   */
  subLabel?: string;
  onClick?: () => void;
  className?: string;
}

export function DateChip({
  weekdayLabel,
  dayLabel,
  state = 'default',
  subLabel,
  onClick,
  className = '',
}: DateChipProps) {
  const isDisabled = state === 'disabled';
  const resolvedSubLabel =
    subLabel ?? (state === 'today' ? 'Hôm nay' : state === 'disabled' ? 'Hết chỗ' : undefined);

  const containerStyle =
    state === 'selected'
      ? 'border-[1.5px] border-forest bg-sage cursor-pointer'
      : state === 'today'
        ? 'border border-line-strong bg-surface hover:border-forest cursor-pointer'
        : state === 'disabled'
          ? 'border border-line bg-mist text-ink-muted cursor-not-allowed'
          : 'border border-line bg-surface hover:border-line-strong cursor-pointer';

  const weekdayStyle =
    state === 'selected'
      ? 'text-caption-12-medium text-forest'
      : state === 'disabled'
        ? 'text-caption-12 text-ink-muted'
        : 'text-caption-12 text-ink-secondary';

  const dayStyle =
    state === 'selected'
      ? 'text-body-14-semibold text-forest'
      : state === 'disabled'
        ? 'text-body-14-semibold text-ink-muted'
        : 'text-body-14-semibold text-ink';

  const subStyle =
    state === 'selected'
      ? 'text-caption-12-medium text-forest'
      : state === 'today'
        ? 'text-caption-12-medium text-jade'
        : 'text-caption-12 text-ink-muted';

  return (
    <button
      type="button"
      disabled={isDisabled}
      aria-pressed={state === 'selected'}
      onClick={isDisabled ? undefined : onClick}
      className={[
        'flex h-[72px] min-w-[68px] flex-col items-center justify-center gap-0.5 rounded-md px-2.5 py-2 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest',
        containerStyle,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span className={weekdayStyle}>{weekdayLabel}</span>
      <span className={`${dayStyle} tabular-nums`}>{dayLabel}</span>
      {resolvedSubLabel && <span className={subStyle}>{resolvedSubLabel}</span>}
    </button>
  );
}
