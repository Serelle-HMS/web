import { Link } from 'react-router-dom';
import { supportEmail } from '../lib/homeContact';
import { AuthForm } from './AuthForm';

export function ResetPasswordPage() {
  return (
    <AuthForm title="Quên mật khẩu">
      <p className="auth-form__description">
        Liên hệ bộ phận hỗ trợ SERELLE để được hướng dẫn khôi phục tài khoản.
      </p>
      <a className="auth-form__submit" href={`mailto:${supportEmail}`}>
        Liên hệ hỗ trợ
      </a>
      <p className="auth-form__footer">
        <Link to="/dang-nhap">Quay lại đăng nhập</Link>
      </p>
    </AuthForm>
  );
}
