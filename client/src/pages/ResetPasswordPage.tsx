import { ChevronLeft } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError, authApi } from '../api/client';
import { Button, DemoChip, Input, useToast } from '../components';
import {
  NETWORK_ERROR_MESSAGE,
  validateConfirm,
  validateEmail,
  validateNewPassword,
} from '../lib/authValidation';
import { PASSWORD_MIN_LENGTH } from '../lib/rules';
import { AuthHeading, AuthShell, FormError, PasswordInput } from './AuthShell';

// P1b · Quên mật khẩu, chỉ để demo: một màn, không gửi email hay mã (Figma 286:608, thông báo T3 311:2117).
export function ResetPasswordPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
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
      newPassword: validateNewPassword(newPassword, 'Mật khẩu mới'),
      confirm: validateConfirm(newPassword, confirm),
    };
    setFieldErrors(errors);
    if (errors.email || errors.newPassword || errors.confirm) return;

    setSubmitting(true);
    try {
      await authApi.resetPassword({ email: email.trim(), newPassword });
      setNewPassword('');
      setConfirm('');
      showToast({
        tone: 'success',
        title: 'Đã cập nhật mật khẩu',
        description: 'Đăng nhập bằng mật khẩu mới để tiếp tục.',
        action: { label: 'Đăng nhập', onClick: () => navigate('/dang-nhap') },
      });
    } catch (err) {
      if (err instanceof ApiError && err.code === 'NOT_FOUND') {
        // Mục 5.13: email chưa đăng ký hoặc là email bác sĩ đều báo "Email này chưa được đăng ký."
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
        <AuthHeading title="Đặt lại mật khẩu" subtitle="Nhập email đã đăng ký và mật khẩu mới.">
          <div className="flex items-center gap-2">
            <DemoChip />
            <span className="text-caption-12 text-ink-secondary">Không gửi mã xác minh</span>
          </div>
        </AuthHeading>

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
            label="Mật khẩu mới"
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Nhập mật khẩu mới"
            helperText={`Tối thiểu ${PASSWORD_MIN_LENGTH} ký tự`}
            error={fieldErrors.newPassword}
          />
          <PasswordInput
            label="Nhập lại mật khẩu mới"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Nhập lại mật khẩu mới"
            error={fieldErrors.confirm}
          />

          <FormError message={formError} />

          <Button type="submit" size="lg" isLoading={submitting} className="w-full">
            Cập nhật mật khẩu
          </Button>
        </form>

        <div className="flex items-center justify-center">
          <Link
            to="/dang-nhap"
            className="flex items-center gap-1 text-body-14-medium text-forest underline"
          >
            <ChevronLeft size={16} strokeWidth={1.75} />
            Quay lại đăng nhập
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}
