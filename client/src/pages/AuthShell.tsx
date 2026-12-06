import { Eye, EyeOff } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { Input, type InputProps } from '../components';

// Bố cục 2 cột dùng chung cho P1, P1a, P1b: tranh màu nước bên trái, biểu mẫu bên phải (khung Figma 1440 px).
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-[820px] grid-cols-2">
      <div className="relative overflow-hidden">
        <img
          src="/images/illustrations/tranh-dang-nhap.png"
          alt=""
          className="pointer-events-none absolute inset-0 h-full w-full object-cover mix-blend-multiply"
        />
        <p className="absolute bottom-16 left-16 w-[480px] font-display text-[32px] leading-10 font-light text-forest">
          Lịch khám, kết quả và đơn thuốc của bạn ở cùng một nơi.
        </p>
      </div>
      <div className="flex flex-col items-center justify-center gap-6 py-8">{children}</div>
    </div>
  );
}

export function AuthHeading({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <h1 className="text-heading-32 tracking-[-0.16px] text-forest">{title}</h1>
      <p className="text-body-14 text-ink-secondary">{subtitle}</p>
      {children}
    </div>
  );
}

// Ô mật khẩu có nút hiện/ẩn mật khẩu (icon mắt theo Figma).
export function PasswordInput(props: Omit<InputProps, 'type' | 'trailingIcon'>) {
  const [visible, setVisible] = useState(false);
  return (
    <Input
      {...props}
      type={visible ? 'text' : 'password'}
      trailingIcon={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          aria-pressed={visible}
          className="flex cursor-pointer items-center"
        >
          {visible ? <EyeOff size={18} strokeWidth={1.75} /> : <Eye size={18} strokeWidth={1.75} />}
        </button>
      }
    />
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-md bg-danger-bg px-3 py-2 text-body-14 text-danger-text">
      {message}
    </p>
  );
}
