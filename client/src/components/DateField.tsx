import { Calendar } from 'lucide-react';
import { forwardRef, useId, type InputHTMLAttributes } from 'react';

export interface DateFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  helper?: string;
  error?: string;
  inputType?: 'date' | 'text';
}

export const DateField = forwardRef<HTMLInputElement, DateFieldProps>(function DateField(
  { label, helper, error, id, inputType = 'date', className = '', ...rest },
  ref,
) {
  const autoId = useId();
  const fieldId = id ?? autoId;

  return (
    <div className="flex w-full flex-col gap-1.5">
      {label && (
        <label htmlFor={fieldId} className="text-body-14-medium text-ink">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        <input
          ref={ref}
          id={fieldId}
          type={inputType}
          aria-invalid={Boolean(error)}
          className={[
            'h-12 w-full rounded-md border bg-surface px-4 pr-11 text-body-14 text-ink placeholder:text-ink-muted',
            'transition-colors focus:border-[1.5px] focus:border-forest focus:outline-none',
            'disabled:cursor-not-allowed disabled:bg-mist disabled:text-ink-muted',
            '[&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:right-3 [&::-webkit-calendar-picker-indicator]:h-5 [&::-webkit-calendar-picker-indicator]:w-5 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0',
            error ? 'border-danger-text focus:border-danger-text' : 'border-line',
            className,
          ]
            .filter(Boolean)
            .join(' ')}
          {...rest}
        />
        <Calendar
          size={18}
          strokeWidth={1.75}
          aria-hidden="true"
          className="pointer-events-none absolute right-3.5 text-ink-secondary"
        />
      </div>
      {error ? (
        <p className="text-caption-12 text-danger-text">{error}</p>
      ) : helper ? (
        <p className="text-caption-12 text-ink-secondary">{helper}</p>
      ) : null}
    </div>
  );
});
