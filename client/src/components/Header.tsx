import { Bell, ChevronDown, LogOut, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Logo } from './Logo';

const GUEST_LINKS = [
  { to: '/huong-dan-dat-lich', label: 'Hướng dẫn đặt lịch' },
  { to: '/bai-viet', label: 'Bài viết sức khỏe' },
];

const PATIENT_LINKS = [
  { to: '/dat-lich/chuyen-khoa', label: 'Đặt lịch khám' },
  { to: '/lich-hen', label: 'Lịch hẹn' },
  { to: '/ket-qua-kham', label: 'Kết quả khám' },
  { to: '/bai-viet', label: 'Bài viết sức khỏe' },
  { to: '/huong-dan-dat-lich', label: 'Hướng dẫn' },
];

const HOME_PILL =
  'inline-flex h-9 items-center justify-center whitespace-nowrap rounded-full bg-surface/75 text-overline-12 text-ink backdrop-blur-md hover:bg-surface';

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
}: {
  unreadCount?: number;
  home?: boolean;
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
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
  const navLinks = isPatient ? (home ? PATIENT_LINKS.slice(0, 4) : PATIENT_LINKS) : GUEST_LINKS;

  return (
    <header className={`sticky top-0 z-30 h-20 ${home ? '-mb-20' : 'bg-canvas'}`}>
      <div
        className={
          home
            ? 'mx-auto flex h-full max-w-[1440px] items-center gap-1.5 px-10'
            : 'mx-auto grid h-full max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center px-10'
        }
      >
        <Link to="/" className="flex w-fit items-center">
          <Logo tone="forest" />
        </Link>

        <nav
          aria-label="Điều hướng chính"
          className={`flex items-center gap-1.5 ${home ? 'ml-auto' : ''}`}
        >
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                home
                  ? `${HOME_PILL} px-4`
                  : [
                      'flex h-9 items-center justify-center whitespace-nowrap rounded-full bg-surface px-4 text-overline-12 text-ink transition-colors',
                      isActive
                        ? 'border-[1.5px] border-ink'
                        : 'border border-line hover:border-line-strong',
                    ].join(' ')
              }
            >
              {home && isPatient && item.to === '/bai-viet' ? 'Bài viết' : item.label}
            </NavLink>
          ))}
        </nav>

        <div className={`flex items-center justify-end ${home ? 'gap-1.5' : 'gap-4'}`}>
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
                  className={
                    home
                      ? `${HOME_PILL} gap-2 px-2 cursor-pointer`
                      : 'flex items-center gap-2 rounded-full py-1 pl-1 pr-2 transition-colors hover:bg-sage-50 cursor-pointer'
                  }
                >
                  <span
                    className={
                      home
                        ? 'flex size-6 shrink-0 items-center justify-center rounded-full bg-ink text-caption-12-medium text-ink-on-brand'
                        : 'flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sage text-body-14-semibold text-ink'
                    }
                  >
                    {getInitials(user.fullName, user.email)}
                  </span>
                  {!home && (
                    <span className="max-w-[160px] truncate text-body-14-medium text-ink">
                      {user.fullName ?? user.email}
                    </span>
                  )}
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
            <div className="flex items-center gap-3">
              <Link
                to="/dang-nhap"
                className={
                  home
                    ? `${HOME_PILL} px-4`
                    : 'inline-flex h-9 items-center justify-center rounded-full px-3.5 text-body-14-medium text-ink transition-colors hover:bg-sage-50'
                }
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
          )}
        </div>
      </div>
    </header>
  );
}
