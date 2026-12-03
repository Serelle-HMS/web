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
        <label htmlFor={selectId} className="text-body-14-medium text-ink">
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
            'h-12 w-full appearance-none [-webkit-appearance:none] [-moz-appearance:none] whitespace-nowrap truncate rounded-md border bg-surface pl-4 pr-10 text-body-14 text-ink outline-none transition-colors',
            error
              ? 'border-danger-text focus:border-[1.5px] focus:border-danger-text'
              : 'border-line focus:border-[1.5px] focus:border-forest',
            disabled ? 'bg-mist text-ink-secondary cursor-not-allowed' : 'cursor-pointer',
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
          className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-ink-secondary"
        />
      </div>
      {error ? (
        <p className="text-caption-12 text-danger-text">{error}</p>
      ) : helperText ? (
        <p className="text-caption-12 text-ink-secondary">{helperText}</p>
      ) : null}
    </div>
  );
});
