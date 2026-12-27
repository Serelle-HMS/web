import {
  Bell,
  CalendarDays,
  ChevronDown,
  FileText,
  LayoutGrid,
  LogOut,
  Menu,
  User,
  X,
} from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { FEATURES } from '../lib/features';
import { Logo } from './Logo';
import { useToast } from './Toast';
import './Header.css';

const allPublicLinks = [
  ['/chuyen-khoa', 'Chuyên khoa'],
  ['/doi-ngu-bac-si', 'Đội ngũ bác sĩ'],
  ['/huong-dan-dat-lich', 'Hướng dẫn'],
  ['/goi-kham', 'Gói khám'],
  ['/bai-viet', 'Góc sức khỏe'],
] as const;

const publicLinks = allPublicLinks.filter(([to]) => to !== '/goi-kham' || FEATURES.healthPackages);

function getInitials(name: string | null, email: string) {
  const parts = name?.trim().split(/\s+/).filter(Boolean);
  if (!parts?.length) return email.slice(0, 2).toUpperCase();
  return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0][0]).toUpperCase();
}

type Panel = 'navigation' | 'account';

export function Header({ unreadCount = 0 }: { unreadCount?: number }) {
  const { user, isLoading, logout } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const location = useLocation();
  const headerRef = useRef<HTMLElement>(null);
  const navigationTrigger = useRef<HTMLButtonElement>(null);
  const accountTrigger = useRef<HTMLButtonElement>(null);
  const navigationId = useId();
  const accountId = useId();
  const [open, setOpen] = useState<{ panel: Panel; locationKey: string } | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const panel = open?.locationKey === location.key ? open.panel : null;
  const patient = user?.role === 'PATIENT';
  const admin = user?.role === 'ADMIN';
  const appointmentPath = admin ? '/admin' : patient ? '/lich-hen' : '/bac-si/lich-hen';
  const profilePath = admin ? '/admin' : patient ? '/ho-so' : '/bac-si/ho-so';

  function togglePanel(next: Panel) {
    setOpen(panel === next ? null : { panel: next, locationKey: location.key });
  }

  useEffect(() => {
    if (!panel) return;
    function closeOnOutside(event: PointerEvent) {
      if (event.target instanceof Node && !headerRef.current?.contains(event.target)) setOpen(null);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setOpen(null);
      (panel === 'account' ? accountTrigger : navigationTrigger).current?.focus();
    }
    document.addEventListener('pointerdown', closeOnOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [panel]);

  async function signOut() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
    } catch {
      showToast({ tone: 'error', title: 'Không thể xác nhận đăng xuất. Vui lòng thử lại.' });
    } finally {
      setLoggingOut(false);
      setOpen(null);
      navigate('/dang-nhap', { replace: true });
    }
  }

  return (
    <header
      className="site-header"
      ref={headerRef}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget))
          setOpen(null);
      }}
    >
      <div className="site-header__inner">
        <Link className="site-header__logo" to="/" aria-label="SERELLE, về trang chủ">
          <Logo />
        </Link>
        <nav className="site-header__nav" aria-label="Điều hướng chính">
          <button
            className="site-header__menu-button"
            type="button"
            ref={navigationTrigger}
            onClick={() => togglePanel('navigation')}
            aria-label={panel === 'navigation' ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
            aria-controls={navigationId}
            aria-expanded={panel === 'navigation'}
          >
            {panel === 'navigation' ? (
              <X size={22} aria-hidden="true" />
            ) : (
              <Menu size={22} aria-hidden="true" />
            )}
          </button>
          <ul className="site-header__links" id={navigationId} data-open={panel === 'navigation'}>
            {publicLinks.map(([to, label]) => (
              <li key={to}>
                <NavLink to={to} onClick={() => setOpen(null)}>
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="site-header__actions">
          {user ? (
            <>
              {!patient && (
                <NavLink className="site-header__appointments" to={appointmentPath}>
                  {admin ? (
                    <>
                      <LayoutGrid size={17} aria-hidden="true" /> Cổng quản trị
                    </>
                  ) : (
                    <>
                      <CalendarDays size={17} aria-hidden="true" /> Lịch hẹn
                    </>
                  )}
                </NavLink>
              )}
              {patient && (
                <NavLink
                  className="site-header__notifications"
                  to="/thong-bao"
                  aria-label="Thông báo"
                >
                  {({ isActive }) => (
                    <>
                      <Bell size={19} aria-hidden="true" />
                      {!isActive && unreadCount > 0 && (
                        <span>{unreadCount > 99 ? '99+' : unreadCount}</span>
                      )}
                    </>
                  )}
                </NavLink>
              )}
              <div className="site-header__account">
                <button
                  type="button"
                  className="site-header__account-button"
                  ref={accountTrigger}
                  aria-label="Menu tài khoản"
                  aria-controls={accountId}
                  aria-expanded={panel === 'account'}
                  onClick={() => togglePanel('account')}
                >
                  <span className="site-header__initials" aria-hidden="true">
                    {getInitials(user.fullName, user.email)}
                  </span>
                  <span className="site-header__name">{user.fullName ?? user.email}</span>
                  <ChevronDown size={15} aria-hidden="true" />
                </button>
                <div
                  className="site-header__account-links"
                  id={accountId}
                  hidden={panel !== 'account'}
                >
                  {patient && (
                    <NavLink to="/tong-quan" onClick={() => setOpen(null)}>
                      <LayoutGrid size={17} aria-hidden="true" /> Tổng quan
                    </NavLink>
                  )}
                  <NavLink to={profilePath} onClick={() => setOpen(null)}>
                    <User size={17} aria-hidden="true" />{' '}
                    {admin ? 'Cổng quản trị' : 'Hồ sơ cá nhân'}
                  </NavLink>
                  {patient &&
                    (location.pathname.startsWith('/phieu-kham/') ? (
                      <Link to="/lich-hen" aria-current="location" onClick={() => setOpen(null)}>
                        <CalendarDays size={17} aria-hidden="true" /> Lịch hẹn
                      </Link>
                    ) : (
                      <NavLink to="/lich-hen" onClick={() => setOpen(null)}>
                        <CalendarDays size={17} aria-hidden="true" /> Lịch hẹn
                      </NavLink>
                    ))}
                  {patient && (
                    <NavLink to="/ket-qua-kham" onClick={() => setOpen(null)}>
                      <FileText size={17} aria-hidden="true" /> Kết quả &amp; đơn thuốc
                    </NavLink>
                  )}
                  <button type="button" onClick={() => void signOut()} disabled={loggingOut}>
                    <LogOut size={17} aria-hidden="true" /> Đăng xuất
                  </button>
                </div>
              </div>
            </>
          ) : (
            !isLoading && (
              <NavLink className="site-header__login" to="/dang-nhap" state={{ from: location }}>
                Đăng nhập
              </NavLink>
            )
          )}
        </div>
      </div>
    </header>
  );
}
