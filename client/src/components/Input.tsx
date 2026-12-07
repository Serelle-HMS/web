import { forwardRef, type InputHTMLAttributes, type ReactNode, useId } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    helperText,
    error,
    leadingIcon,
    trailingIcon,
    id,
    className = '',
    required,
    disabled,
    'aria-describedby': describedBy,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const feedbackId = error || helperText ? `${inputId}-feedback` : undefined;
  const description = [describedBy, feedbackId].filter(Boolean).join(' ') || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-body-14-medium text-ink">
          {label}
          {required && (
            <span className="ml-1 text-danger-text" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <div className="relative">
        {leadingIcon && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-4 flex -translate-y-1/2 items-center text-forest"
          >
            {leadingIcon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          required={required}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={description}
          className={[
            'h-12 w-full rounded-md border bg-surface text-body-14 text-ink placeholder:text-ink-muted outline-none transition-colors',
            leadingIcon ? 'pl-12' : 'pl-4',
            trailingIcon ? 'pr-11' : 'pr-4',
            error
              ? 'border-danger-text focus:border-[1.5px] focus:border-danger-text'
              : 'border-line focus:border-[1.5px] focus:border-forest',
            disabled ? 'bg-mist text-ink-secondary cursor-not-allowed' : '',
            className,
          ].join(' ')}
          {...props}
        />
        {trailingIcon && (
          <div className="absolute right-3.5 top-1/2 flex -translate-y-1/2 items-center text-ink-secondary">
            {trailingIcon}
          </div>
        )}
      </div>
      {error ? (
        <p id={feedbackId} className="text-caption-12 text-danger-text">
          {error}
        </p>
      ) : helperText ? (
        <p id={feedbackId} className="text-caption-12 text-ink-secondary">
          {helperText}
        </p>
      ) : null}
    </div>
  );
});
