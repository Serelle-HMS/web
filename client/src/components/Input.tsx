import { forwardRef, type InputHTMLAttributes, useId } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, helperText, error, id, className = '', required, disabled, ...props },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-[14px] leading-[22px] font-medium text-ink">
          {label}
          {required && <span className="ml-1 text-danger-text">*</span>}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        required={required}
        disabled={disabled}
        aria-invalid={Boolean(error)}
        className={[
          'h-12 w-full rounded-md border bg-surface px-4 text-[16px] leading-[26px] text-ink placeholder:text-ink-muted outline-none transition-colors',
          error
            ? 'border-danger-text focus:border-danger-text'
            : 'border-line-strong focus:border-forest',
          disabled ? 'bg-mist text-ink-muted cursor-not-allowed' : '',
          className,
        ].join(' ')}
        {...props}
      />
      {error ? (
        <p className="text-[12px] leading-[18px] text-danger-text">{error}</p>
      ) : helperText ? (
        <p className="text-[12px] leading-[18px] text-ink-secondary">{helperText}</p>
      ) : null}
    </div>
  );
});
