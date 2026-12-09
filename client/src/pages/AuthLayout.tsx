import { House } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../components';
import './AuthLayout.css';

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="auth-layout">
      <Link to="/" className="auth-layout__back">
        <House size={21} strokeWidth={1.5} aria-hidden="true" />
        Về trang chủ
      </Link>
      <div className="auth-layout__columns">
        <div className="auth-layout__brand">
          <Link to="/" className="auth-layout__home" aria-label="SERELLE, về Trang chủ">
            <Logo tone="ivory" className="auth-layout__logo" />
          </Link>
          <p className="auth-layout__slogan">
            Đồng hành chăm sóc
            <br />
            <em>sức khỏe</em> của bạn.
          </p>
        </div>
        <div className="auth-layout__panel">{children}</div>
      </div>
    </div>
  );
}
