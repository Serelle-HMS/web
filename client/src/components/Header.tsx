import { Bell, ChevronDown, LogOut, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from './Button';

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

function getInitials(name: string | null, email: string): string {
  if (name && name.trim()) {
    const parts = name.trim().split(/\s+/);
    const first = parts[0]?.[0] ?? '';
    const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
    return (first + last).toUpperCase();
  }
  return email.slice(0, 2).toUpperCase();
}

export function Header({ unreadCount = 0 }: { unreadCount?: number }) {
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
  const navLinks = isPatient ? PATIENT_LINKS : GUEST_LINKS;

  return (
    <header className="sticky top-0 z-30 h-20 border-b border-line bg-canvas">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between px-[120px] max-xl:px-10">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="font-display text-[22px] leading-[28px] font-semibold tracking-[2.64px] text-forest">
            SERELLE
          </span>
        </Link>

        <nav className={['flex items-center', isPatient ? 'gap-6' : 'gap-8'].join(' ')}>
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className="group flex h-10 flex-col items-center justify-center gap-1"
            >
              {({ isActive }) => (
                <>
                  <span
                    className={[
                      'whitespace-nowrap transition-colors',
                      isActive
                        ? 'text-body-14-semibold text-forest'
                        : 'text-body-14-medium text-ink-secondary group-hover:text-forest',
                    ].join(' ')}
                  >
                    {item.label}
                  </span>
                  <span
                    aria-hidden="true"
                    className={[
                      'h-[2px] w-full transition-colors',
                      isActive ? 'bg-forest' : 'bg-transparent',
                    ].join(' ')}
                  />
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-4">
          {isPatient && user ? (
            <>
              <NavLink
                to="/thong-bao"
                aria-label="Thông báo"
                className={({ isActive }) =>
                  [
                    'relative flex h-10 w-10 items-center justify-center rounded-full transition-colors',
                    isActive
                      ? 'border border-forest bg-sage text-forest'
                      : 'text-ink hover:bg-sage-50',
                  ].join(' ')
                }
              >
                {({ isActive }) => (
                  <>
                    <Bell size={20} strokeWidth={1.75} />
                    {!isActive && unreadCount > 0 && (
                      <span className="absolute left-[22px] top-[2px] flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-jade px-1 text-caption-12-medium text-ink-on-brand">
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
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sage text-body-14-semibold text-forest">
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
                  <div className="absolute right-0 mt-2 flex w-[240px] flex-col gap-1 rounded-lg border border-line bg-surface p-2 drop-shadow-[0_8px_12px_rgba(30,38,33,0.1)]">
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
              <Link to="/dang-nhap">
                <Button variant="ghost" size="md">
                  Đăng nhập
                </Button>
              </Link>
              <Link to="/dang-nhap">
                <Button variant="primary" size="md">
                  Đặt lịch khám
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
