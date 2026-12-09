import { LockKeyhole, Mail, ShieldCheck } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError, authApi } from '../api/client';
import { Button, Input } from '../components';
import {
  NETWORK_ERROR_MESSAGE,
  validateConfirm,
  validateEmail,
  validateNewPassword,
} from '../lib/authValidation';
import { PASSWORD_MIN_LENGTH } from '../lib/rules';
import { AuthLayout } from './AuthLayout';
import { FormError, PasswordInput } from './AuthShell';

type Step = 'email' | 'otp' | 'password' | 'success';

export function ResetPasswordPage() {
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [challengeId, setChallengeId] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const remaining = Math.max(0, Math.ceil((resendAt - now) / 1000));

  useEffect(() => {
    if (step !== 'otp') return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [step]);

  useEffect(() => {
    document.querySelector<HTMLElement>('#reset-title')?.focus();
  }, [step]);

  async function requestCode() {
    const result = await authApi.requestPasswordReset(email.trim());
    setChallengeId(result.challengeId);
    setOtp('');
    setNow(Date.now());
    setResendAt(Date.now() + result.resendAfter * 1000);
    setStep('otp');
  }

  function showError(err: unknown) {
    if (err instanceof ApiError && err.fields) setFieldErrors(err.fields);
    else setFormError(err instanceof ApiError ? err.message : NETWORK_ERROR_MESSAGE);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    const errors =
      step === 'email'
        ? { email: validateEmail(email) }
        : step === 'otp'
          ? { otp: /^\d{6}$/.test(otp) ? undefined : 'Vui lòng nhập đủ 6 chữ số.' }
          : {
              newPassword: validateNewPassword(password, 'Mật khẩu mới'),
              confirm: validateConfirm(password, confirm),
            };
    setFieldErrors(errors);
    setFormError(null);
    if (Object.values(errors).some(Boolean)) return;
    setSubmitting(true);
    try {
      if (step === 'email') await requestCode();
      else if (step === 'otp') {
        const result = await authApi.verifyPasswordReset({ challengeId, otp });
        setResetToken(result.resetToken);
        setOtp('');
        setStep('password');
      } else if (step === 'password') {
        await authApi.resetPassword({ resetToken, newPassword: password });
        setPassword('');
        setConfirm('');
        setResetToken('');
        setStep('success');
      }
    } catch (err) {
      showError(err);
    } finally {
      setSubmitting(false);
    }
  }

  async function resend() {
    if (submitting || remaining > 0) return;
    setSubmitting(true);
    setFormError(null);
    setFieldErrors({});
    try {
      await requestCode();
    } catch (err) {
      showError(err);
    } finally {
      setSubmitting(false);
    }
  }

  const titles = {
    email: 'Quên mật khẩu',
    otp: 'Xác minh email',
    password: 'Đặt mật khẩu mới',
    success: 'Đã đổi mật khẩu',
  };
  return (
    <AuthLayout>
      <div className="auth-form__heading">
        <h1 id="reset-title" tabIndex={-1}>
          {titles[step]}
        </h1>
        {step === 'email' && (
          <p className="auth-form__hint">Nhập email đã đăng ký để nhận mã xác minh.</p>
        )}
        {step === 'otp' && (
          <p className="auth-form__hint">
            Mã gồm 6 chữ số đã gửi đến <strong>{email.trim()}</strong>. Có hiệu lực trong 10 phút.
          </p>
        )}
        {step === 'success' && (
          <p className="auth-form__hint" role="status">
            Bạn có thể đăng nhập bằng mật khẩu mới.
          </p>
        )}
      </div>
      {step !== 'success' && (
        <form
          onSubmit={handleSubmit}
          noValidate
          aria-labelledby="reset-title"
          aria-busy={submitting}
          className="auth-form"
        >
          {step === 'email' && (
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              required
              leadingIcon={<Mail size={20} strokeWidth={1.65} />}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Nhập email đã đăng ký"
              error={fieldErrors.email}
            />
          )}
          {step === 'otp' && (
            <Input
              label="Mã xác minh"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              required
              leadingIcon={<ShieldCheck size={20} strokeWidth={1.65} />}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="Nhập mã 6 chữ số"
              error={fieldErrors.otp}
            />
          )}
          {step === 'password' && (
            <>
              <PasswordInput
                label="Mật khẩu mới"
                autoComplete="new-password"
                required
                leadingIcon={<LockKeyhole size={20} strokeWidth={1.65} />}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu mới"
                helperText={`Tối thiểu ${PASSWORD_MIN_LENGTH} ký tự`}
                error={fieldErrors.newPassword}
              />
              <PasswordInput
                label="Nhập lại mật khẩu mới"
                autoComplete="new-password"
                required
                leadingIcon={<LockKeyhole size={20} strokeWidth={1.65} />}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Nhập lại mật khẩu mới"
                error={fieldErrors.confirm}
              />
            </>
          )}
          <FormError message={formError} />
          <Button type="submit" size="lg" isLoading={submitting} className="auth-form__submit">
            {step === 'email'
              ? 'Gửi mã xác minh'
              : step === 'otp'
                ? 'Xác minh'
                : 'Cập nhật mật khẩu'}
          </Button>
          {step === 'otp' && (
            <div className="auth-reset__actions">
              <button
                type="button"
                className="auth-form__link"
                disabled={submitting || remaining > 0}
                onClick={resend}
              >
                {remaining > 0 ? `Gửi lại sau ${remaining}s` : 'Gửi lại mã'}
              </button>
              <button
                type="button"
                className="auth-form__link"
                disabled={submitting}
                onClick={() => {
                  setFieldErrors({});
                  setFormError(null);
                  setStep('email');
                }}
              >
                Đổi email
              </button>
            </div>
          )}
          {step === 'password' && (
            <button
              type="button"
              className="auth-form__link"
              disabled={submitting}
              onClick={() => {
                setFieldErrors({});
                setFormError(null);
                setResetToken('');
                setPassword('');
                setConfirm('');
                setStep('email');
              }}
            >
              Yêu cầu mã mới
            </button>
          )}
        </form>
      )}
      <div className="auth-form__footer">
        <Link to="/dang-nhap" className="auth-form__link">
          {step === 'success' ? 'Đăng nhập' : 'Quay lại đăng nhập'}
        </Link>
      </div>
    </AuthLayout>
  );
}
