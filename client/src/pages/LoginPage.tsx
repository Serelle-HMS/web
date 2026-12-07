import { LockKeyhole, Mail } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError, authApi } from '../api/client';
import { Button, Input } from '../components';
import { useAuth } from '../contexts/AuthContext';
import { NETWORK_ERROR_MESSAGE, validateEmail } from '../lib/authValidation';
import { AuthLayout } from './AuthLayout';
import { FormError, PasswordInput } from './AuthShell';

// P1 · Đăng nhập dùng chung cho bệnh nhân và bác sĩ.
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
    <AuthLayout>
      <div className="auth-login__heading">
        <h1 id="login-title">Đăng nhập</h1>
        <p>Chào mừng bạn quay lại với SERELLE.</p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        aria-labelledby="login-title"
        aria-busy={submitting}
        className="auth-login__form"
      >
        <Input
          id="login-email"
          label="Email"
          type="email"
          autoComplete="email"
          required
          leadingIcon={<Mail size={20} strokeWidth={1.65} />}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Nhập email"
          error={fieldErrors.email}
        />
        <PasswordInput
          id="login-password"
          label="Mật khẩu"
          autoComplete="current-password"
          required
          leadingIcon={<LockKeyhole size={20} strokeWidth={1.65} />}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Nhập mật khẩu"
          error={fieldErrors.password}
        />
        <Link to="/quen-mat-khau" className="auth-login__link auth-login__forgot">
          Quên mật khẩu?
        </Link>
        <FormError message={formError} />
        <Button type="submit" size="lg" isLoading={submitting} className="auth-login__submit">
          Đăng nhập
        </Button>
      </form>

      <div className="auth-login__footer">
        <p>
          Chưa có tài khoản?{' '}
          <Link to="/dang-ky" className="auth-login__link">
            Đăng ký ngay
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
