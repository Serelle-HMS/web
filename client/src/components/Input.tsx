import { forwardRef, type InputHTMLAttributes, type ReactNode, useId } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  trailingIcon?: ReactNode;
  labelAction?: ReactNode;
  showRequiredMarker?: boolean;
  strongBorder?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    helperText,
    error,
    trailingIcon,
    labelAction,
    showRequiredMarker = true,
    strongBorder = false,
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
  const messageId = error || helperText ? `${inputId}-message` : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <div className="flex flex-wrap items-baseline justify-between gap-x-2">
          <label htmlFor={inputId} className="text-body-14-medium text-ink">
            {label}
            {required && showRequiredMarker && <span className="ml-1 text-danger-text">*</span>}
          </label>
          {labelAction}
        </div>
      )}
      <div className="relative">
        <input
          ref={ref}
          id={inputId}
          required={required}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={[describedBy, messageId].filter(Boolean).join(' ') || undefined}
          className={[
            'h-12 w-full rounded-md border bg-surface px-4 text-body-14 text-ink placeholder:text-ink-muted outline-none transition-colors',
            trailingIcon ? 'pr-11' : '',
            error
              ? 'border-danger-text focus:border-[1.5px] focus:border-danger-text'
              : `${strongBorder ? 'border-line-strong' : 'border-line'} focus:border-[1.5px] focus:border-forest`,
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
        <p id={messageId} role="alert" className="text-caption-12 text-danger-text">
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
