import { ChevronDown } from 'lucide-react';
import { forwardRef, type SelectHTMLAttributes, useId } from 'react';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  helperText?: string;
  error?: string;
  placeholder?: string;
  options: SelectOption[];
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  {
    label,
    helperText,
    error,
    placeholder,
    options,
    id,
    className = '',
    required,
    disabled,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const selectId = id ?? generatedId;

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={selectId} className="text-[14px] leading-[22px] font-medium text-ink">
          {label}
          {required && <span className="ml-1 text-danger-text">*</span>}
        </label>
      )}
      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          required={required}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          className={[
            'h-12 w-full appearance-none rounded-md border bg-surface pl-4 pr-10 text-[16px] leading-[26px] text-ink outline-none transition-colors',
            error
              ? 'border-danger-text focus:border-danger-text'
              : 'border-line-strong focus:border-forest',
            disabled ? 'bg-mist text-ink-muted cursor-not-allowed' : 'cursor-pointer',
            className,
          ].join(' ')}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          size={18}
          strokeWidth={1.75}
          className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-secondary"
        />
      </div>
      {error ? (
        <p className="text-[12px] leading-[18px] text-danger-text">{error}</p>
      ) : helperText ? (
        <p className="text-[12px] leading-[18px] text-ink-secondary">{helperText}</p>
      ) : null}
    </div>
  );
});
