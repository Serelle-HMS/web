import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';

export interface AdminButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger-soft';
  /** md cao 36 px (nút trong bảng, thanh công cụ); lg cao 44 px (hộp thoại, màn trống). */
  size?: 'md' | 'lg';
  icon?: ReactNode;
  isLoading?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

const VARIANT_CLASSES = {
  primary: 'border-transparent bg-admin-accent text-admin-on-accent hover:opacity-90',
  secondary: 'border-admin-border bg-admin-surface text-admin-text hover:bg-admin-bg',
  'danger-soft': 'border-transparent bg-danger-bg text-danger-text hover:opacity-90',
};

const SIZE_CLASSES = {
  md: 'h-9 px-4',
  lg: 'h-11 px-5',
};

export function AdminButton({
  variant = 'secondary',
  size = 'md',
  icon,
  isLoading = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...props
}: AdminButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={[
        'inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border text-admin-nav-active whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      ].join(' ')}
      {...props}
    >
      {icon}
      {isLoading ? 'Đang xử lý...' : children}
    </button>
  );
}
