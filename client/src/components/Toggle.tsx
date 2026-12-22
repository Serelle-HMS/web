import { useId } from 'react';

export interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
  /** admin: màu khi bật theo cổng quản trị, không làm mờ khi bị khóa. */
  tone?: 'default' | 'admin';
}

export function Toggle({
  checked,
  onChange,
  label,
  disabled = false,
  ariaLabel,
  className = '',
  tone = 'default',
}: ToggleProps) {
  const id = useId();

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`.trim()}>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={ariaLabel ?? label ?? 'Chuyển đổi'}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={[
          'relative inline-flex h-6 w-10 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest',
          checked ? (tone === 'admin' ? 'bg-admin-accent' : 'bg-forest') : 'bg-line-strong',
          // Cổng quản trị giữ nguyên màu khi bị khóa, đúng khung Figma A2b.
          disabled
            ? `cursor-not-allowed ${tone === 'admin' ? '' : 'opacity-50'}`
            : 'cursor-pointer',
        ].join(' ')}
      >
        <span
          aria-hidden="true"
          className={[
            'pointer-events-none block h-[18px] w-[18px] rounded-full bg-surface shadow-xs transition-transform',
            checked ? 'translate-x-[19px]' : 'translate-x-[3px]',
          ].join(' ')}
        />
      </button>
      {label && (
        <label
          htmlFor={id}
          className={[
            'text-body-14-medium text-ink select-none',
            disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
          ].join(' ')}
        >
          {label}
        </label>
      )}
    </div>
  );
}
