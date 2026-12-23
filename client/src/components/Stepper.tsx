const BOOKING_STEPS = ['Chuyên khoa', 'Lịch khám', 'Xác nhận', 'Thanh toán'] as const;

export interface StepperProps {
  currentStep: 1 | 2 | 3 | 4;
  className?: string;
}

export function Stepper({ currentStep, className = '' }: StepperProps) {
  return (
    <ol className={`booking-steps ${className}`} aria-label="Các bước đặt lịch">
      {BOOKING_STEPS.map((label, index) => (
        <li
          key={label}
          aria-current={index + 1 === currentStep ? 'step' : undefined}
          data-complete={index + 1 < currentStep}
        >
          {label}
        </li>
      ))}
    </ol>
  );
}
