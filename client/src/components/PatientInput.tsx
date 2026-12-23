import { forwardRef, type InputHTMLAttributes, type ReactNode, useId } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  trailingIcon?: ReactNode;
}

export const PatientInput = forwardRef<HTMLInputElement, InputProps>(function PatientInput(
  { label, helperText, error, trailingIcon, id, className = '', required, disabled, ...props },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = error || helperText ? `${inputId}-message` : undefined;
  const describedBy = [props['aria-describedby'], messageId].filter(Boolean).join(' ');

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-body-14-medium text-ink">
          {label}
          {required && <span className="ml-1 font-semibold text-[#d92d20]">*</span>}
        </label>
      )}
      <div className="relative">
        <input
          ref={ref}
          id={inputId}
          required={required}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          className={[
            'h-12 w-full rounded-md border bg-surface px-4 text-body-14 text-ink placeholder:text-ink-muted outline-none transition-colors',
            trailingIcon ? 'pr-11' : '',
            error
              ? 'border-danger-text focus:border-[1.5px] focus:border-danger-text'
              : 'border-line focus:border-[1.5px] focus:border-forest',
            disabled ? 'bg-mist text-ink-secondary cursor-not-allowed' : '',
            className,
          ].join(' ')}
          {...props}
          aria-describedby={describedBy || undefined}
        />
        {trailingIcon && (
          <div className="absolute right-3.5 top-1/2 flex -translate-y-1/2 items-center text-ink-secondary">
            {trailingIcon}
          </div>
        )}
      </div>
      {error ? (
        <p id={messageId} className="text-caption-12 text-danger-text">
          {error}
        </p>
      ) : helperText ? (
        <p id={messageId} className="text-caption-12 text-ink-secondary">
          {helperText}
        </p>
      ) : null}
    </div>
  );
});
