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
  scheduleLabel?: string;
}

export function Stepper({ currentStep, className = '', scheduleLabel }: StepperProps) {
  return (
    <ol className={['flex h-10 w-full items-center gap-3', className].join(' ')}>
      {BOOKING_STEPS.map(({ step, label }, index) => {
        const isDone = step < currentStep;
        const isActive = step === currentStep;
        return (
          <li
            key={step}
            className={[
              'flex items-center gap-3',
              index < BOOKING_STEPS.length - 1 ? 'flex-1' : 'shrink-0',
            ].join(' ')}
          >
            <div className="flex shrink-0 items-center gap-2.5">
              <span
                className={[
                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
                  isDone
                    ? 'bg-forest text-ink-on-brand'
                    : isActive
                      ? 'border-[1.5px] border-forest bg-surface text-body-14-semibold text-forest'
                      : 'border border-line-strong bg-surface text-body-14-medium text-ink-secondary',
                ].join(' ')}
              >
                {isDone ? <Check size={15} strokeWidth={1.75} /> : step}
              </span>
              <span
                className={[
                  'whitespace-nowrap',
                  isActive
                    ? 'text-title-16 text-forest'
                    : isDone
                      ? 'text-body-14-medium text-forest'
                      : 'text-body-14 text-ink-secondary',
                ].join(' ')}
              >
                {step === 2 ? (scheduleLabel ?? label) : label}
              </span>
            </div>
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
