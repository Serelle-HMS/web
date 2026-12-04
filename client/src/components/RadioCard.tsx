import { useId } from 'react';

export interface RadioCardProps {
  name: string;
  value: string;
  checked: boolean;
  onChange: (value: string) => void;
  title: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}

export function RadioCard({
  name,
  value,
  checked,
  onChange,
  title,
  description,
  disabled = false,
  className = '',
}: RadioCardProps) {
  const id = useId();

  return (
    <label
      htmlFor={id}
      className={[
        'flex items-start gap-3 rounded-md p-4 transition-colors',
        checked
          ? 'border-[1.5px] border-forest bg-sage'
          : 'border border-line bg-surface hover:border-line-strong',
        disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <input
        id={id}
        type="radio"
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        onChange={() => onChange(value)}
        className="sr-only"
      />
      <span
        aria-hidden="true"
        className={[
          'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.5px] bg-surface transition-colors',
          checked ? 'border-forest' : 'border-line-strong',
        ].join(' ')}
      >
        {checked && <span className="h-2.5 w-2.5 rounded-full bg-forest" />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={['text-title-16', checked ? 'text-forest' : 'text-ink'].join(' ')}>
          {title}
        </span>
        {description && <span className="text-body-14 text-ink-secondary">{description}</span>}
      </span>
    </label>
  );
}
