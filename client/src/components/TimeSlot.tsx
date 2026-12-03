import { Check } from 'lucide-react';

export type TimeSlotVisualState = 'available' | 'almost-full' | 'selected' | 'full' | 'passed';

export interface TimeSlotProps {
  /** Khung giờ hiển thị theo quy ước, ví dụ "07:00 – 09:00". */
  timeRange: string;
  state: TimeSlotVisualState;
  /** Dòng phụ, ví dụ "Còn 6 chỗ", "Còn 1 chỗ". Mặc định "Hết chỗ" / "Đã qua giờ" cho trạng thái khóa. */
  subtitle?: string;
  onClick?: () => void;
  className?: string;
}

export function TimeSlot({ timeRange, state, subtitle, onClick, className = '' }: TimeSlotProps) {
  const isDisabled = state === 'full' || state === 'passed';
  const resolvedSubtitle =
    subtitle ?? (state === 'full' ? 'Hết chỗ' : state === 'passed' ? 'Đã qua giờ' : '');

  const containerStyle =
    state === 'selected'
      ? 'border-[1.5px] border-forest bg-sage pr-10 cursor-pointer'
      : isDisabled
        ? 'border border-line bg-mist cursor-not-allowed'
        : 'border border-line bg-surface hover:border-forest cursor-pointer';

  const timeStyle =
    state === 'selected'
      ? 'text-body-14-semibold text-forest'
      : isDisabled
        ? 'text-body-14-semibold text-ink-muted'
        : 'text-body-14-semibold text-ink';

  const subtitleStyle =
    state === 'selected'
      ? 'text-caption-12-medium text-forest'
      : state === 'available'
        ? 'text-caption-12-medium text-success-text'
        : state === 'almost-full'
          ? 'text-caption-12-medium text-warning-text'
          : 'text-caption-12 text-ink-secondary';

  return (
    <button
      type="button"
      disabled={isDisabled}
      aria-pressed={state === 'selected'}
      onClick={isDisabled ? undefined : onClick}
      className={[
        'relative flex h-16 w-full min-w-0 flex-col justify-center gap-0.5 rounded-md px-3.5 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest',
        containerStyle,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span className={`${timeStyle} tabular-nums`}>{timeRange}</span>
      {resolvedSubtitle && <span className={subtitleStyle}>{resolvedSubtitle}</span>}
      {state === 'selected' && (
        <span
          aria-hidden="true"
          className="absolute right-3 top-1/2 flex h-[18px] w-[18px] -translate-y-1/2 items-center justify-center rounded-full bg-forest text-ink-on-brand"
        >
          <Check size={11} strokeWidth={2.75} />
        </span>
      )}
    </button>
  );
}
