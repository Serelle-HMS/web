import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError, authApi } from '../api/client';
import { Button, DemoChip, Input, useToast } from '../components';
import { useAuth } from '../contexts/AuthContext';
import { NETWORK_ERROR_MESSAGE, validateEmail } from '../lib/authValidation';
import { ERROR_MESSAGES } from '../lib/errorMessages';
import { homePathFor } from '../lib/roles';
import { AuthFormError, AuthPanel, PasswordInput } from './AuthFields';

export function LoginPage() {
  const { setUser, accountLocked, setAccountLocked } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setErrorMessage('');
    setAccountLocked(false);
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
      showToast({
        tone: 'success',
        title: 'Đăng nhập thành công',
        description: `Xin chào ${user.fullName ?? user.email}.`,
      });
      navigate(homePathFor(user.role), { replace: true });
    } catch (error) {
      if (
        error instanceof ApiError &&
        (error.code === 'INVALID_CREDENTIALS' || error.code === 'ACCOUNT_LOCKED')
      ) {
        setFieldErrors({ password: error.message });
      } else if (error instanceof ApiError && error.fields) {
        setFieldErrors(error.fields);
      } else {
        setErrorMessage(error instanceof ApiError ? error.message : NETWORK_ERROR_MESSAGE);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthPanel
      title="Chào mừng trở lại"
      description="Dùng chung cho bệnh nhân và bác sĩ. Tài khoản bác sĩ do phòng khám cấp sẵn."
      footer={
        <div className="flex flex-wrap items-center justify-center gap-2.5 text-center text-caption-12 text-ink-secondary">
          <DemoChip />
          <span>Tài khoản dùng thử: benhnhan@serelle.test hoặc bs.tieuhoa1@serelle.test</span>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
        <Input
          label="Email"
          type="email"
          autoComplete="username"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="benhnhan@serelle.test"
          error={fieldErrors.email}
          strongBorder
          required
          showRequiredMarker={false}
        />
        <PasswordInput
          label="Mật khẩu"
          labelAction={
            <Link className="text-body-14 underline" to="/quen-mat-khau">
              Quên mật khẩu?
            </Link>
          }
          eyeSrc="/images/auth/eye-login.svg"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={
            fieldErrors.password ?? (accountLocked ? ERROR_MESSAGES.ACCOUNT_LOCKED : undefined)
          }
          required
          showRequiredMarker={false}
        />
        <AuthFormError>{errorMessage}</AuthFormError>
        <Button type="submit" size="lg" className="min-h-13" isLoading={submitting}>
          Đăng nhập
        </Button>
      </form>
      <p className="text-center text-body-14 text-ink-secondary">
        Chưa có tài khoản?{' '}
        <Link to="/dang-ky" className="text-body-14-medium text-ink underline">
          Đăng ký
        </Link>
      </p>
    </AuthPanel>
  );
}
