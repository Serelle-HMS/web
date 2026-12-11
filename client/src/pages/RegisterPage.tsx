import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError, authApi } from '../api/client';
import { Button, Input } from '../components';
import { useAuth } from '../contexts/AuthContext';
import {
  NETWORK_ERROR_MESSAGE,
  PASSWORD_MIN_LENGTH,
  validateConfirm,
  validateEmail,
  validateNewPassword,
} from '../lib/authValidation';
import { AuthForm } from './AuthForm';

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
    <AuthForm title="Đăng ký tài khoản">
      <p className="auth-form__description">Dành cho bệnh nhân đặt khám tại SERELLE.</p>
      <form onSubmit={handleSubmit} noValidate className="auth-form__fields" aria-busy={submitting}>
        <Input
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Nhập email"
          error={fieldErrors.email}
          required
        />
        <Input
          name="password"
          label="Mật khẩu"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Nhập mật khẩu"
          helperText={`Tối thiểu ${PASSWORD_MIN_LENGTH} ký tự`}
          error={fieldErrors.password}
          required
        />
        <Input
          name="confirm"
          label="Nhập lại mật khẩu"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="Nhập lại mật khẩu"
          error={fieldErrors.confirm}
          required
        />
        {formError && (
          <p role="alert" className="auth-form__error">
            {formError}
          </p>
        )}
        <Button type="submit" size="lg" isLoading={submitting} className="auth-form__submit">
          Đăng ký
        </Button>
      </form>
      <p className="auth-form__footer">
        Đã có tài khoản? <Link to="/dang-nhap">Đăng nhập</Link>
      </p>
    </AuthForm>
  );
}
