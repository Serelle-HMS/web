import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError, authApi } from '../api/client';
import { Button, DemoChip, Input } from '../components';
import { useAuth } from '../contexts/AuthContext';
import { NETWORK_ERROR_MESSAGE, validateEmail } from '../lib/authValidation';
import { AuthHeading, AuthShell, FormError, PasswordInput } from './AuthShell';

// P1 · Đăng nhập, dùng chung cho bệnh nhân và bác sĩ (Figma 286:489).
export function LoginPage() {
  const { setUser } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setFormError(null);

    const errors = {
      email: validateEmail(email),
      password: password ? undefined : 'Vui lòng nhập mật khẩu.',
    };
    setFieldErrors(errors);
    if (errors.email || errors.password) return;

    setSubmitting(true);
    try {
      const { user } = await authApi.login({ email: email.trim(), password });
      setUser(user);
      navigate(user.role === 'DOCTOR' ? '/bac-si/lich-hen' : '/dat-lich/chuyen-khoa', {
        replace: true,
      });
    } catch (err) {
      if (err instanceof ApiError && err.fields) {
        setFieldErrors(err.fields);
      } else {
        setFormError(err instanceof ApiError ? err.message : NETWORK_ERROR_MESSAGE);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <div className="flex w-[400px] flex-col gap-5">
        <AuthHeading
          title="Chào mừng trở lại"
          subtitle="Dùng chung cho bệnh nhân và bác sĩ. Tài khoản bác sĩ do phòng khám cấp sẵn."
        />

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ban@example.com"
            error={fieldErrors.email}
          />
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="login-password" className="text-body-14-medium text-ink">
                Mật khẩu
              </label>
              <Link to="/quen-mat-khau" className="text-body-14-medium text-forest underline">
                Quên mật khẩu?
              </Link>
            </div>
            <PasswordInput
              id="login-password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu"
              error={fieldErrors.password}
            />
          </div>

          <FormError message={formError} />

          <Button type="submit" size="lg" isLoading={submitting} className="w-full">
            Đăng nhập
          </Button>
        </form>

        <p className="flex items-center justify-center gap-1.5 text-body-14 text-ink-secondary">
          Chưa có tài khoản?
          <Link to="/dang-ky" className="text-body-14-semibold text-forest underline">
            Đăng ký
          </Link>
        </p>
      </div>

      <div className="flex w-[400px] items-start justify-center gap-2.5">
        <DemoChip />
        <p className="min-w-0 flex-1 text-caption-12 text-ink-secondary">
          Tài khoản dùng thử: benhnhan@serelle.test hoặc bs.tieuhoa1@serelle.test
        </p>
      </div>
    </AuthShell>
  );
}
