import { Eye, EyeOff } from 'lucide-react';
import { type FormEvent, useId, useState } from 'react';
import { Link, Navigate, useLocation, type Location } from 'react-router-dom';
import { ApiError, authApi } from '../api/client';
import { USE_MOCKS } from '../api/mocks';
import { Button, Input, useToast } from '../components';
import { ERROR_MESSAGES } from '../lib/errorMessages';
import { useAuth } from '../contexts/AuthContext';
import { AuthForm } from './AuthForm';

export function LoginPage() {
  const { user: currentUser, setUser, accountLocked, setAccountLocked } = useAuth();
  const { showToast } = useToast();
  const { state } = useLocation();
  const from = (state as { from?: Location } | null)?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const passwordId = useId();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  if (currentUser) {
    if (currentUser.role === 'ADMIN') return <Navigate to="/admin" replace />;
    if (currentUser.role === 'DOCTOR') return <Navigate to="/bac-si/lich-hen" replace />;
    if (
      from &&
      /^\/(dat-lich\/|phieu-kham\/|lich-hen$|thong-bao$|ho-so$|ket-qua-kham$|(?:chuyen-khoa|bai-viet)(?:\/|$)|doi-ngu-bac-si(?:\/|$)|huong-dan-dat-lich$|tong-quan$|goi-kham(?:\/|$))/.test(
        from.pathname,
      )
    ) {
      return (
        <Navigate to={{ pathname: from.pathname, search: from.search, hash: from.hash }} replace />
      );
    }
    return <Navigate to="/tong-quan" replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setAccountLocked(false);
    setErrorMessage(null);
    setFieldErrors({});
    setSubmitting(true);

    try {
      const { user } = await authApi.login({ email: email.trim(), password });
      setUser(user);
      showToast({
        tone: 'success',
        title: 'Đăng nhập thành công',
      });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'ACCOUNT_LOCKED') setAccountLocked(true);
        else setErrorMessage(err.message);
        if (err.fields) setFieldErrors(err.fields);
      } else {
        setErrorMessage('Không thể đăng nhập. Vui lòng thử lại.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthForm title="Đăng nhập" variant="login">
      <form onSubmit={handleSubmit} className="auth-form__fields" aria-busy={submitting} noValidate>
        <Input
          name="email"
          label="Email"
          type="email"
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="ten@example.com"
          error={fieldErrors.email}
          required
        />
        <Input
          id={passwordId}
          name="password"
          label="Mật khẩu"
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={
            fieldErrors.password ?? (accountLocked ? ERROR_MESSAGES.ACCOUNT_LOCKED : undefined)
          }
          trailingIcon={
            <button
              type="button"
              className="auth-form__password-toggle"
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              aria-controls={passwordId}
              onClick={() => setShowPassword((shown) => !shown)}
            >
              {showPassword ? (
                <EyeOff size={19} aria-hidden="true" />
              ) : (
                <Eye size={19} aria-hidden="true" />
              )}
            </button>
          }
          required
        />
        <Link to="/quen-mat-khau" state={state} className="auth-form__forgot">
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
        Chưa có tài khoản?{' '}
        <Link to="/dang-ky" state={state}>
          Đăng ký
        </Link>
      </p>
      {USE_MOCKS && (
        <div className="mt-4 rounded-xl border border-[#e5e3ef] bg-[#fafafe] p-3 text-[12.5px] text-ink-secondary">
          <p className="m-0 mb-2 font-semibold text-ink">
            Điền nhanh tài khoản minh họa (mật khẩu: serelle123)
          </p>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['Bệnh nhân', 'benhnhan@serelle.test'],
                ['Bác sĩ', 'bs.tieuhoa1@serelle.test'],
                ['Quản trị viên', 'admin@serelle.test'],
              ] as const
            ).map(([roleLabel, demoEmail]) => (
              <button
                key={demoEmail}
                type="button"
                className="cursor-pointer rounded-lg border border-[#dcdaeb] bg-white px-2.5 py-1 text-[12px] font-medium text-brand-ink hover:border-brand hover:bg-brand-wash"
                onClick={() => {
                  setEmail(demoEmail);
                  setPassword('serelle123');
                  setErrorMessage(null);
                  setFieldErrors({});
                }}
              >
                {roleLabel}
              </button>
            ))}
          </div>
        </div>
      )}
    </AuthForm>
  );
}
