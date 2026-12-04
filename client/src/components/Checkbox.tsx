import { Check } from 'lucide-react';
import { useId } from 'react';

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
}

export function Checkbox({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  id,
  className = '',
}: CheckboxProps) {
  const autoId = useId();
  const inputId = id ?? autoId;

  return (
    <label
      htmlFor={inputId}
      className={[
        'inline-flex items-start gap-2.5 select-none',
        disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <input
        id={inputId}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only"
      />
      <span
        aria-hidden="true"
        className={[
          'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border-[1.5px] transition-colors',
          checked
            ? 'border-forest bg-forest text-ink-on-brand'
            : 'border-line-strong bg-surface hover:border-forest',
        ].join(' ')}
      >
        {checked && <Check size={14} strokeWidth={2.5} />}
      </span>
      {(label || description) && (
        <span className="flex flex-col gap-0.5">
          {label && <span className="text-body-14-medium text-ink">{label}</span>}
          {description && <span className="text-caption-12 text-ink-secondary">{description}</span>}
        </span>
      )}
    </label>
  );
}
