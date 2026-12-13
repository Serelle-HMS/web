import { EyeOff } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { Input } from '../components';
import type { InputProps } from '../components/Input';

export function AuthPanel({
  title,
  description,
  hint,
  footer,
  children,
}: {
  title: string;
  description: string;
  hint?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col px-5 pb-8">
      <div
        className={
          footer ? 'grid flex-1 place-items-center pb-6' : 'grid flex-1 place-items-center pb-12'
        }
      >
        <section className="flex w-full max-w-[400px] flex-col gap-5">
          <header className="flex flex-col gap-1.5 pb-2 text-center">
            <h1 className="text-heading-32">{title}</h1>
            <p className="text-body-14 text-ink-secondary">{description}</p>
            {hint}
          </header>
          {children}
        </section>
      </div>
      {footer}
    </div>
  );
}

export function PasswordInput({
  eyeSrc = '/images/auth/eye.svg',
  ...props
}: InputProps & {
  eyeSrc?: string;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <Input
      {...props}
      type={visible ? 'text' : 'password'}
      trailingIcon={
        <button
          type="button"
          aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          onClick={() => setVisible((value) => !value)}
          className="flex size-8 cursor-pointer items-center justify-center rounded-sm"
        >
          {visible ? <EyeOff size={18} /> : <img src={eyeSrc} alt="" />}
        </button>
      }
    />
  );
}

export function AuthFormError({ children }: { children?: string }) {
  return children ? (
    <p role="alert" className="rounded-md bg-danger-bg px-3 py-2 text-body-14 text-danger-text">
      {children}
    </p>
  ) : null;
}
