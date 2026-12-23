import { Link, useLocation } from 'react-router-dom';
import { supportEmail } from '../lib/homeContact';
import { AuthForm } from './AuthForm';

export function ResetPasswordPage() {
  const { state } = useLocation();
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
