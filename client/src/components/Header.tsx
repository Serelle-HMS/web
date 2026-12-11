import { Bell, ChevronDown, LogOut, User } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Logo } from './Logo';

const GUEST_LINKS = [
  { to: '/huong-dan-dat-lich', label: 'Hướng dẫn đặt lịch' },
  { to: '/bai-viet', label: 'Bài viết sức khỏe' },
];

const HOME_SECTIONS = [
  { id: 'chuyen-khoa', label: 'Chuyên khoa' },
  { id: 'doi-ngu-bac-si', label: 'Bác sĩ' },
];

const HOME_LINKS = [
  { to: '/huong-dan-dat-lich', label: 'Hướng dẫn' },
  { to: '/bai-viet', label: 'Góc sức khỏe' },
];

const PATIENT_LINKS = [
  { to: '/dat-lich/chuyen-khoa', label: 'Đặt lịch khám' },
  { to: '/lich-hen', label: 'Lịch hẹn' },
  { to: '/ket-qua-kham', label: 'Kết quả khám' },
  { to: '/bai-viet', label: 'Bài viết sức khỏe' },
  { to: '/huong-dan-dat-lich', label: 'Hướng dẫn' },
];

function getInitials(name: string | null, email: string): string {
  if (name && name.trim()) {
    const parts = name.trim().split(/\s+/);
    const first = parts[0]?.[0] ?? '';
    const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
    return (first + last).toUpperCase();
  }
  return email.slice(0, 2).toUpperCase();
}

export function Header({
  unreadCount = 0,
  home = false,
  patientPage = false,
}: {
  unreadCount?: number;
  home?: boolean;
  patientPage?: boolean;
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname, hash, key } = useLocation();
  const headerRef = useRef<HTMLElement>(null);
  const publicNavigation =
    home || pathname === '/huong-dan-dat-lich' || /^\/bai-viet(?:\/|$)/.test(pathname);
  const section = pathname === '/' ? HOME_SECTIONS.find(({ id }) => hash === '#' + id) : undefined;

  useLayoutEffect(() => {
    if (!section) return;
    const target = document.getElementById(section.id);
    if (target) {
      window.scrollTo({
        top: target.getBoundingClientRect().top + scrollY - (headerRef.current?.clientHeight ?? 0),
      });
    }
  }, [section, key]);

  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen]);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    setMenuOpen(false);
    try {
      await logout();
      navigate('/dang-nhap', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const isPatient = user?.role === 'PATIENT';
  const navLinks = isPatient ? PATIENT_LINKS : GUEST_LINKS;

  return (
    <header
      ref={headerRef}
      className={
        home
          ? `home-v46-header sticky top-0 z-30 ${patientPage ? 'serelle-patient-header' : ''}`
          : 'sticky top-0 z-30 h-20 bg-canvas'
      }
    >
      <div
        className={
          publicNavigation
            ? 'home-v46-header__inner'
            : 'mx-auto grid h-full max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center px-10'
        }
      >
        <Link to="/" className="flex w-fit items-center">
          <Logo tone="forest" />
        </Link>

        <nav
          aria-label="Điều hướng chính"
          className={publicNavigation ? 'serelle-public-nav' : 'flex items-center gap-1.5'}
        >
          {publicNavigation && (
            <>
              <NavLink to="/chuyen-khoa">Chuyên khoa</NavLink>
              <Link
                to="/doi-ngu-bac-si"
                aria-current={
                  pathname === '/doi-ngu-bac-si'
                    ? 'page'
                    : section?.id === 'doi-ngu-bac-si'
                      ? 'location'
                      : undefined
                }
              >
                Bác sĩ
              </Link>
            </>
          )}
          {publicNavigation
            ? HOME_LINKS.map(({ to, label }) => (
                <NavLink key={to} to={to}>
                  {label}
                </NavLink>
              ))
            : navLinks.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    [
                      'flex h-9 items-center justify-center whitespace-nowrap rounded-full bg-surface px-4 text-overline-12 text-ink transition-colors',
                      isActive
                        ? 'border-[1.5px] border-ink'
                        : 'border border-line hover:border-line-strong',
                    ].join(' ')
                  }
                >
                  {item.label}
                </NavLink>
              ))}
        </nav>

        <div
          className={
            publicNavigation ? 'serelle-public-actions' : 'flex items-center justify-end gap-4'
          }
        >
          {publicNavigation &&
            (user ? (
              <NavLink
                className="serelle-nav-link"
                to={user.role === 'DOCTOR' ? '/bac-si/lich-hen' : '/lich-hen'}
              >
                Lịch hẹn
              </NavLink>
            ) : (
              <Link className="serelle-nav-link serelle-nav-login" to="/dang-nhap">
                Đăng nhập
              </Link>
            ))}
          {isPatient && user ? (
            <>
              <NavLink
                to="/thong-bao"
                aria-label="Thông báo"
                className={({ isActive }) =>
                  [
                    'relative flex h-10 w-10 items-center justify-center rounded-full transition-colors',
                    isActive
                      ? 'border border-forest bg-sage text-ink'
                      : 'text-ink hover:bg-sage-50',
                  ].join(' ')
                }
              >
                {({ isActive }) => (
                  <>
                    <Bell size={20} strokeWidth={1.75} />
                    {!isActive && unreadCount > 0 && (
                      <span className="absolute left-[22px] top-[2px] flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-forest px-1 text-caption-12-medium text-ink-on-brand">
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </span>
                    )}
                  </>
                )}
              </NavLink>

              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-label="Menu tài khoản"
                  aria-expanded={menuOpen}
                  className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 transition-colors hover:bg-sage-50 cursor-pointer"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sage text-body-14-semibold text-ink">
                    {getInitials(user.fullName, user.email)}
                  </span>
                  <span className="max-w-[160px] truncate text-body-14-medium text-ink">
                    {user.fullName ?? user.email}
                  </span>
                  <ChevronDown
                    size={16}
                    strokeWidth={1.75}
                    className="shrink-0 text-ink-secondary"
                  />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2 flex w-[240px] flex-col gap-1 rounded-lg border border-line bg-surface p-2 drop-shadow-[0_8px_12px_rgba(17,17,17,0.1)]">
                    <Link
                      to="/ho-so"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-md px-3 py-2.5 text-body-14-medium text-ink transition-colors hover:bg-sage-50"
                    >
                      <User size={16} strokeWidth={1.75} />
                      <span>Hồ sơ bệnh nhân</span>
                    </Link>
                    <div className="h-px w-full bg-line" />
                    <button
                      type="button"
                      disabled={loggingOut}
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 rounded-md px-3 py-2.5 text-body-14-medium text-danger-text transition-colors hover:bg-danger-bg cursor-pointer disabled:opacity-50"
                    >
                      <LogOut size={16} strokeWidth={1.75} />
                      <span>Đăng xuất</span>
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            !publicNavigation && (
              <div className="flex items-center gap-3">
                <Link
                  to="/dang-nhap"
                  className="inline-flex h-9 items-center justify-center rounded-full px-3.5 text-body-14-medium text-ink transition-colors hover:bg-sage-50"
                >
                  Đăng nhập
                </Link>
                {!home && (
                  <Link
                    to="/dang-nhap"
                    className="inline-flex h-9 items-center justify-center rounded-full bg-forest px-3.5 text-body-14-semibold text-ink-on-brand transition-colors hover:bg-forest-hover"
                  >
                    Đặt lịch khám
                  </Link>
                )}
              </div>
            )
          )}
        </div>
      </div>
    </header>
  );
}
