import { type FormEvent, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ApiError, authApi } from '../api/client';
import { USE_MOCKS } from '../api/mocks';
import { Button, Input, useToast } from '../components';
import {
  NETWORK_ERROR_MESSAGE,
  PASSWORD_MIN_LENGTH,
  validateConfirm,
  validateEmail,
  validateNewPassword,
} from '../lib/authValidation';
import { AuthForm } from './AuthForm';
import { supportEmail } from '../lib/homeContact';

export function ResetPasswordPage() {
  const { state } = useLocation();
  if (USE_MOCKS) return <PreviewResetPasswordForm />;

  return (
    <AuthForm title="Quên mật khẩu">
      <p className="auth-form__description">
        Gửi email đến {supportEmail} để được hỗ trợ lấy lại tài khoản. Không gửi mật khẩu qua email.
      </p>
      <a className="auth-form__submit" href={`mailto:${supportEmail}`}>
        Gửi email hỗ trợ
      </a>
      <p className="auth-form__footer">
        <Link to="/dang-nhap" state={state}>
          Quay lại đăng nhập
        </Link>
      </p>
    </AuthForm>
  );
}

function PreviewResetPasswordForm() {
  const { state } = useLocation();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setFormError(null);

    const errors = {
      email: validateEmail(email),
      newPassword: validateNewPassword(newPassword, 'Mật khẩu mới'),
      confirm: validateConfirm(newPassword, confirm),
    };
    setFieldErrors(errors);
    if (errors.email || errors.newPassword || errors.confirm) return;

    setSubmitting(true);
    try {
      await authApi.resetPassword({ email: email.trim(), newPassword });
      setCompleted(true);
      showToast({
        tone: 'success',
        title: 'Đã cập nhật mật khẩu',
        description: 'Bạn có thể đăng nhập lại bằng mật khẩu mới.',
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
    <AuthForm title="Quên mật khẩu">
      {completed ? (
        <div className="auth-form__fields">
          <p className="auth-form__description">
            Mật khẩu của tài khoản <strong>{email.trim()}</strong> đã được cập nhật.
          </p>
          <Link className="auth-form__submit no-underline-link" to="/dang-nhap" state={state}>
            Về trang đăng nhập
          </Link>
        </div>
      ) : (
        <>
          <p className="auth-form__description">
            Nhập email tài khoản bệnh nhân và đặt lại mật khẩu mới.
          </p>
          <form
            onSubmit={handleSubmit}
            noValidate
            className="auth-form__fields"
            aria-busy={submitting}
          >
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
              name="newPassword"
              label="Mật khẩu mới"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Nhập mật khẩu mới"
              helperText={`Tối thiểu ${PASSWORD_MIN_LENGTH} ký tự`}
              error={fieldErrors.newPassword}
              required
            />
            <Input
              name="confirm"
              label="Nhập lại mật khẩu mới"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Nhập lại mật khẩu mới"
              error={fieldErrors.confirm}
              required
            />
            {formError && (
              <p role="alert" className="auth-form__error">
                {formError}
              </p>
            )}
            <Button type="submit" size="lg" isLoading={submitting} className="auth-form__submit">
              Cập nhật mật khẩu
            </Button>
          </form>
          <p className="auth-form__footer">
            <Link to="/dang-nhap" state={state}>
              Quay lại đăng nhập
            </Link>
          </p>
        </>
      )}
    </AuthForm>
  );
}
