import { ArrowLeft, CalendarDays, FolderPlus, MessageCircleMore } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../components';
import './AuthLayout.css';

const highlights = [
  { label: 'Đặt lịch dễ dàng', icon: CalendarDays },
  { label: 'Quản lý hồ sơ', icon: FolderPlus },
  { label: 'Tư vấn an toàn', icon: MessageCircleMore },
];

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="auth-layout">
      <div className="auth-layout__columns">
        <div className="auth-layout__brand">
          <div className="auth-layout__masthead">
            <Link to="/" className="auth-layout__home" aria-label="SERELLE, về Trang chủ">
              <Logo tone="ivory" className="auth-layout__logo" />
            </Link>
            <Link to="/" className="auth-layout__back">
              <ArrowLeft size={15} strokeWidth={1.7} aria-hidden="true" />
              Về Trang chủ
            </Link>
          </div>
          <div className="auth-layout__story">
            <p className="auth-layout__eyebrow">Chăm sóc sức khỏe toàn diện</p>
            <h2>
              Chăm sóc sức khỏe,
              <br />
              bắt đầu từ <em>sự lắng nghe.</em>
            </h2>
            <p className="auth-layout__intro">
              Đăng nhập để quản lý lịch hẹn, theo dõi hồ sơ sức khỏe và nhận tư vấn từ đội ngũ bác
              sĩ SERELLE.
            </p>
            <ul className="auth-layout__highlights">
              {highlights.map(({ label, icon: Icon }) => (
                <li key={label} className="auth-layout__highlight">
                  <span className="auth-layout__highlight-icon" aria-hidden="true">
                    <Icon strokeWidth={1.6} />
                  </span>
                  {label}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="auth-layout__panel">{children}</div>
      </div>
    </div>
  );
}
