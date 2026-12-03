import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger-soft' | 'danger';
export type ButtonSize = 'lg' | 'md' | 'sm';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  isLoading?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-forest text-ink-on-brand hover:bg-forest-hover border border-transparent',
  secondary: 'bg-transparent text-forest border border-forest hover:bg-sage-50',
  ghost: 'bg-transparent text-forest border border-transparent hover:bg-sage-50',
  'danger-soft': 'bg-danger-bg text-danger-text border border-transparent hover:opacity-90',
  danger: 'bg-danger-text text-ink-on-brand border border-transparent hover:opacity-90',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  lg: 'h-12 px-7 text-body-16-medium gap-2',
  md: 'h-10 px-5 text-body-14-medium gap-2',
  sm: 'h-8 px-3.5 text-body-14-medium gap-1.5',
};

export function Button({
  variant = 'primary',
  size = 'md',
  leftIcon,
  rightIcon,
  isLoading = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={[
        'inline-flex items-center justify-center rounded-full whitespace-nowrap transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      ].join(' ')}
      {...props}
    >
      {leftIcon}
      <span>{isLoading ? 'Đang xử lý...' : children}</span>
      {rightIcon}
    </button>
  );
}
