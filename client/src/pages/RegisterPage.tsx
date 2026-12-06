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
import { AuthHeading, AuthShell, FormError, PasswordInput } from './AuthShell';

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
    <AuthShell>
      <div className="flex w-[400px] flex-col gap-5">
        <AuthHeading
          title="Tạo tài khoản bệnh nhân"
          subtitle="Tài khoản bác sĩ do phòng khám cấp, không tự đăng ký."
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
          <PasswordInput
            label="Mật khẩu"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Nhập mật khẩu"
            helperText={`Tối thiểu ${PASSWORD_MIN_LENGTH} ký tự`}
            error={fieldErrors.password}
          />
          <PasswordInput
            label="Nhập lại mật khẩu"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Nhập lại mật khẩu"
            error={fieldErrors.confirm}
          />

          <FormError message={formError} />

          <Button type="submit" size="lg" isLoading={submitting} className="w-full">
            Đăng ký
          </Button>
        </form>

        <p className="text-center text-caption-12 text-ink-secondary">
          Sau khi đăng ký, bạn điền hồ sơ bệnh nhân để đặt khám.
        </p>
        <p className="flex items-center justify-center gap-1.5 text-body-14 text-ink-secondary">
          Đã có tài khoản?
          <Link to="/dang-nhap" className="text-body-14-semibold text-forest underline">
            Đăng nhập
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
