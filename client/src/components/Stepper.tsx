import { Check } from 'lucide-react';

const BOOKING_STEPS = [
  { step: 1, label: 'Chuyên khoa' },
  { step: 2, label: 'Bác sĩ và giờ khám' },
  { step: 3, label: 'Xác nhận' },
  { step: 4, label: 'Thanh toán' },
] as const;

export interface StepperProps {
  currentStep: 1 | 2 | 3 | 4;
  className?: string;
}

export function Stepper({ currentStep, className = '' }: StepperProps) {
  return (
    <ol className={['flex items-center gap-4', className].join(' ')}>
      {BOOKING_STEPS.map(({ step, label }, index) => {
        const isDone = step < currentStep;
        const isActive = step === currentStep;
        return (
          <li key={step} className="flex flex-1 items-center gap-3">
            <span
              className={[
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[14px] font-semibold',
                isDone
                  ? 'bg-forest text-ink-on-brand'
                  : isActive
                    ? 'bg-jade text-ink-on-brand'
                    : 'bg-mist text-ink-secondary',
              ].join(' ')}
            >
              {isDone ? <Check size={16} strokeWidth={1.75} /> : `0${step}`}
            </span>
            <span
              className={[
                'text-[14px] leading-[22px] whitespace-nowrap',
                isActive || isDone ? 'font-semibold text-forest' : 'text-ink-secondary',
              ].join(' ')}
            >
              {label}
            </span>
            {index < BOOKING_STEPS.length - 1 && (
              <span
                className={['h-px flex-1', isDone ? 'bg-forest' : 'bg-line'].join(' ')}
                aria-hidden="true"
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
