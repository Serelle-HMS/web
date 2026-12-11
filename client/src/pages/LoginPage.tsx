import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError, authApi } from '../api/client';
import { Button, Input, useToast } from '../components';
import { useAuth } from '../contexts/AuthContext';
import { AuthForm } from './AuthForm';

export function LoginPage() {
  const { setUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMessage(null);
    setFieldErrors({});
    setSubmitting(true);

    try {
      const { user } = await authApi.login({ email, password });
      setUser(user);
      showToast({
        tone: 'success',
        title: 'Đăng nhập thành công',
        description: `Xin chào ${user.fullName ?? user.email}.`,
      });
      if (user.role === 'DOCTOR') {
        navigate('/bac-si/lich-hen', { replace: true });
      } else {
        navigate('/dat-lich/chuyen-khoa', { replace: true });
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
        if (err.fields) setFieldErrors(err.fields);
      } else {
        setErrorMessage('Không thể đăng nhập. Vui lòng thử lại.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthForm title="Chào mừng trở lại">
      <form onSubmit={handleSubmit} className="auth-form__fields" aria-busy={submitting} noValidate>
        <Input
          name="email"
          label="Email"
          type="email"
          autoComplete="username"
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
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Nhập mật khẩu"
          error={fieldErrors.password}
          required
        />
        <Link to="/quen-mat-khau" className="auth-form__forgot">
          Quên mật khẩu?
        </Link>
        {errorMessage && (
          <p role="alert" className="auth-form__error">
            {errorMessage}
          </p>
        )}
        <Button type="submit" size="lg" isLoading={submitting} className="auth-form__submit">
          Đăng nhập
        </Button>
      </form>
      <p className="auth-form__footer">
        Chưa có tài khoản? <Link to="/dang-ky">Đăng ký</Link>
      </p>
    </AuthForm>
  );
}
