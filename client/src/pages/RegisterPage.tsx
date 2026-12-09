import { LockKeyhole, Mail } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError, authApi } from '../api/client';
import { Button, Input } from '../components';
import { useAuth } from '../contexts/AuthContext';
import {
  NETWORK_ERROR_MESSAGE,
  validateConfirm,
  validateEmail,
  validateNewPassword,
} from '../lib/authValidation';
import { PASSWORD_MIN_LENGTH } from '../lib/rules';
import { AuthLayout } from './AuthLayout';
import { FormError, PasswordInput } from './AuthShell';

// P1a · Đăng ký tài khoản bệnh nhân (Figma 286:547). Đăng ký xong server tự đăng nhập (mục 5.12).
export function RegisterPage() {
  const { setUser } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setFormError(null);

    const errors = {
      email: validateEmail(email),
      password: validateNewPassword(password),
      confirm: validateConfirm(password, confirm),
    };
    setFieldErrors(errors);
    if (errors.email || errors.password || errors.confirm) return;

    setSubmitting(true);
    try {
      const { user } = await authApi.register({ email: email.trim(), password });
      setUser(user);
      navigate('/ho-so', { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.code === 'EMAIL_TAKEN') {
        setFieldErrors({ email: err.message });
      } else if (err instanceof ApiError && err.fields) {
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
      <div className="auth-form__heading">
        <h1 id="register-title">Đăng ký tài khoản</h1>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        aria-labelledby="register-title"
        aria-busy={submitting}
        className="auth-form"
      >
        <Input
          id="register-email"
          label="Email"
          type="email"
          autoComplete="email"
          required
          leadingIcon={<Mail size={20} strokeWidth={1.65} />}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Nhập email của bạn"
          error={fieldErrors.email}
        />
        <PasswordInput
          id="register-password"
          label="Mật khẩu"
          autoComplete="new-password"
          required
          leadingIcon={<LockKeyhole size={20} strokeWidth={1.65} />}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Nhập mật khẩu"
          helperText={`Tối thiểu ${PASSWORD_MIN_LENGTH} ký tự`}
          error={fieldErrors.password}
        />
        <PasswordInput
          id="register-confirm"
          label="Nhập lại mật khẩu"
          autoComplete="new-password"
          required
          leadingIcon={<LockKeyhole size={20} strokeWidth={1.65} />}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="Nhập lại mật khẩu"
          error={fieldErrors.confirm}
        />
        <FormError message={formError} />
        <Button type="submit" size="lg" isLoading={submitting} className="auth-form__submit">
          Đăng ký
        </Button>
      </form>

      <div className="auth-form__footer">
        <p>
          Đã có tài khoản?{' '}
          <Link to="/dang-nhap" className="auth-form__link">
            Đăng nhập
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
