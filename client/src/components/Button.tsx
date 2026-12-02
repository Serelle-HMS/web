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
  secondary: 'bg-surface text-forest border border-line-strong hover:bg-sage-50',
  ghost: 'bg-transparent text-forest border border-transparent hover:bg-sage-50',
  'danger-soft': 'bg-danger-bg text-danger-text border border-transparent hover:opacity-90',
  danger: 'bg-danger-text text-ink-on-brand border border-transparent hover:opacity-90',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  lg: 'h-12 px-5 text-[16px] leading-[26px] font-medium rounded-md gap-2',
  md: 'h-10 px-4 text-[14px] leading-[22px] font-medium rounded-md gap-2',
  sm: 'h-8 px-3 text-[14px] leading-[22px] font-medium rounded-sm gap-1.5',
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
        'inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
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
