import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError, authApi } from '../api/client';
import { Button, DemoChip, Input, useToast } from '../components';
import { useAuth } from '../contexts/AuthContext';
import {
  NETWORK_ERROR_MESSAGE,
  validateConfirm,
  validateEmail,
  validateNewPassword,
} from '../lib/authValidation';
import { PASSWORD_MIN_LENGTH } from '../lib/rules';
import { AuthFormError, AuthPanel, PasswordInput } from './AuthFields';

function AccountSetupPage({ reset = false }: { reset?: boolean }) {
  const { setUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const passwordLabel = reset ? 'Mật khẩu mới' : 'Mật khẩu';
  const passwordField = reset ? 'newPassword' : 'password';

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setErrorMessage('');
    const errors = {
      email: validateEmail(email),
      [passwordField]: validateNewPassword(password),
      confirmation: validateConfirm(password, confirmation),
    };
    setFieldErrors(errors);
    if (Object.values(errors).some(Boolean)) return;

    setSubmitting(true);
    try {
      if (reset) {
        await authApi.resetPassword({ email: email.trim(), newPassword: password });
        setPassword('');
        setConfirmation('');
        showToast({
          tone: 'success',
          title: 'Đã cập nhật mật khẩu',
          description: 'Đăng nhập bằng mật khẩu mới để tiếp tục.',
          action: { label: 'Đăng nhập', onClick: () => navigate('/dang-nhap', { replace: true }) },
        });
      } else {
        const { user } = await authApi.register({ email: email.trim(), password });
        setUser(user);
        navigate('/ho-so', { replace: true });
      }
    } catch (error) {
      if (
        error instanceof ApiError &&
        (error.code === 'EMAIL_TAKEN' || (reset && error.code === 'NOT_FOUND'))
      ) {
        setFieldErrors({ email: error.message });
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
      title={reset ? 'Đặt lại mật khẩu' : 'Tạo tài khoản bệnh nhân'}
      description={
        reset
          ? 'Nhập email đã đăng ký và mật khẩu mới.'
          : 'Tài khoản bác sĩ do phòng khám cấp, không tự đăng ký.'
      }
      hint={
        reset && (
          <div className="flex flex-wrap items-center justify-center gap-2 text-caption-12 text-ink-secondary">
            <DemoChip />
            <span>Không gửi mã xác minh</span>
          </div>
        )
      }
    >
      <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
        <Input
          type="email"
          label="Email"
          autoComplete="username"
          placeholder={reset ? 'benhnhan@serelle.test' : 'ban@example.com'}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={fieldErrors.email}
          strongBorder
          required
          showRequiredMarker={false}
        />
        <PasswordInput
          label={passwordLabel}
          placeholder={`Nhập ${passwordLabel.toLowerCase()}`}
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          helperText={`Tối thiểu ${PASSWORD_MIN_LENGTH} ký tự`}
          error={fieldErrors[passwordField]}
          strongBorder
          required
          showRequiredMarker={false}
        />
        <PasswordInput
          label={`Nhập lại ${passwordLabel.toLowerCase()}`}
          placeholder={`Nhập lại ${passwordLabel.toLowerCase()}`}
          autoComplete="new-password"
          value={confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
          error={fieldErrors.confirmation}
          strongBorder
          required
          showRequiredMarker={false}
        />
        <AuthFormError>{errorMessage}</AuthFormError>
        <Button type="submit" size="lg" className="min-h-13" isLoading={submitting}>
          {reset ? 'Cập nhật mật khẩu' : 'Đăng ký'}
        </Button>
      </form>
      {reset ? (
        <Link
          to="/dang-nhap"
          className="flex w-fit items-center gap-1 self-center text-body-14-medium underline"
        >
          <img src="/images/auth/back.svg" alt="" />
          Quay lại đăng nhập
        </Link>
      ) : (
        <>
          <p className="text-center text-caption-12 text-ink-secondary">
            Sau khi đăng ký, bạn điền hồ sơ bệnh nhân để đặt khám.
          </p>
          <p className="text-center text-body-14 text-ink-secondary">
            Đã có tài khoản?{' '}
            <Link to="/dang-nhap" className="text-body-14-medium text-ink underline">
              Đăng nhập
            </Link>
          </p>
        </>
      )}
    </AuthPanel>
  );
}

export function RegisterPage() {
  return <AccountSetupPage />;
}

export function ResetPasswordPage() {
  return <AccountSetupPage reset />;
}
