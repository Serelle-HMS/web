import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError, authApi } from '../api/client';
import { Button, DemoChip, Input, useToast } from '../components';
import { useAuth } from '../contexts/AuthContext';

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
    <div className="px-6 py-12">
      <section className="mx-auto max-w-[460px] rounded-lg border border-line bg-surface p-8">
        <div className="flex items-center justify-between">
          <span className="inline-flex h-6 items-center rounded-full bg-jade-soft px-2.5 text-[12px] font-medium text-jade-text">
            P1
          </span>
          <DemoChip />
        </div>

        <h1 className="mt-3 font-display text-[32px] leading-[40px] font-normal text-forest">
          Đăng nhập
        </h1>
        <p className="mt-1 text-[14px] leading-[22px] text-ink-secondary">
          Dùng chung cho bệnh nhân và bác sĩ phòng khám SERELLE.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4" noValidate>
          <Input
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="benhnhan@serelle.test"
            error={fieldErrors.email}
            required
          />
          <Input
            label="Mật khẩu"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Nhập mật khẩu"
            error={fieldErrors.password}
            required
          />

          {errorMessage && (
            <p className="rounded-md bg-danger-bg px-3 py-2 text-[14px] text-danger-text">
              {errorMessage}
            </p>
          )}

          <Button type="submit" size="lg" isLoading={submitting} className="mt-2 w-full">
            Đăng nhập
          </Button>
        </form>

        <div className="mt-6 flex items-center justify-between text-[14px] text-ink-secondary">
          <Link to="/quen-mat-khau" className="text-forest hover:underline">
            Quên mật khẩu
          </Link>
          <Link to="/dang-ky" className="text-forest hover:underline">
            Đăng ký tài khoản
          </Link>
        </div>
      </section>
    </div>
  );
}
