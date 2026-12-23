import { PatientInput as Input } from '../components/PatientInput';
import { type FormEvent, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ApiError, authApi } from '../api/client';
import { Button } from '../components';
import { useAuth } from '../contexts/AuthContext';
import {
  NETWORK_ERROR_MESSAGE,
  validateConfirm,
  validateEmail,
  validateNewPassword,
} from '../lib/authValidation';
import { homePathFor } from '../lib/roles';
import { PASSWORD_MIN_LENGTH } from '../lib/rules';
import { AuthForm } from './AuthForm';

// P1a · Đăng ký tài khoản bệnh nhân (Figma 286:547). Đăng ký xong server tự đăng nhập (mục 5.12).
export function RegisterPage() {
  const { user: currentUser, setUser } = useAuth();
  const { state } = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (currentUser) {
    if (currentUser.role !== 'PATIENT')
      return <Navigate to={homePathFor(currentUser.role)} replace />;
    const from = state?.from;
    const returnTo = from?.pathname?.startsWith('/dat-lich/')
      ? from.pathname + (from.search ?? '')
      : undefined;
    return <Navigate to="/ho-so" state={{ returnTo }} replace />;
  }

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
      <p className="auth-form__description">
        Sau khi đăng ký, bạn sẽ điền hồ sơ bệnh nhân để đặt lịch khám.
      </p>
      <form onSubmit={handleSubmit} noValidate className="auth-form__fields" aria-busy={submitting}>
        <Input
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="ten@example.com"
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
        Đã có tài khoản?{' '}
        <Link to="/dang-nhap" state={state}>
          Đăng nhập
        </Link>
      </p>
    </AuthForm>
  );
}
