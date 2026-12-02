import { Bell, LogOut, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from './Button';

const GUEST_LINKS = [
  { to: '/huong-dan-dat-lich', label: 'Hướng dẫn đặt lịch' },
  { to: '/bai-viet', label: 'Bài viết' },
];

const PATIENT_LINKS = [
  { to: '/dat-lich/chuyen-khoa', label: 'Đặt lịch khám' },
  { to: '/lich-hen', label: 'Lịch hẹn' },
  { to: '/ket-qua-kham', label: 'Kết quả khám' },
  { to: '/bai-viet', label: 'Bài viết' },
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
    setMenuOpen(false);
    await logout();
    navigate('/dang-nhap');
  };

  const isPatient = user?.role === 'PATIENT';
  const navLinks = isPatient ? PATIENT_LINKS : GUEST_LINKS;

  return (
    <header className="sticky top-0 z-30 h-20 border-b border-line bg-surface">
      <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between px-6">
        <Link
          to="/"
          className="font-display text-[24px] leading-[32px] font-semibold tracking-wider text-forest"
        >
          SERELLE
        </Link>

        <nav className="flex items-center gap-8">
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                [
                  'py-2 text-[14px] leading-[22px] font-medium transition-colors border-b-2',
                  isActive
                    ? 'border-forest text-forest'
                    : 'border-transparent text-ink-secondary hover:text-forest',
                ].join(' ')
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          {isPatient && user ? (
            <>
              <NavLink
                to="/thong-bao"
                aria-label="Thông báo"
                className={({ isActive }) =>
                  [
                    'relative flex h-10 w-10 items-center justify-center rounded-md transition-colors',
                    isActive ? 'bg-sage-50 text-forest' : 'text-ink-secondary hover:bg-sage-50',
                  ].join(' ')
                }
              >
                <Bell size={20} strokeWidth={1.75} />
                {unreadCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-jade px-1 text-[10px] font-semibold text-ink-on-brand">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </NavLink>

              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-label="Menu tài khoản"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-sage text-[14px] font-semibold text-forest cursor-pointer"
                >
                  {getInitials(user.fullName, user.email)}
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-60 rounded-lg border border-line bg-surface p-2 shadow-md">
                    <div className="border-b border-line px-3 py-2">
                      <p className="truncate text-[14px] font-semibold text-ink">
                        {user.fullName ?? 'Bệnh nhân'}
                      </p>
                      <p className="truncate text-[12px] text-ink-secondary">{user.email}</p>
                    </div>
                    <Link
                      to="/ho-so"
                      onClick={() => setMenuOpen(false)}
                      className="mt-1 flex items-center gap-2.5 rounded-sm px-3 py-2 text-[14px] text-ink hover:bg-sage-50"
                    >
                      <User size={16} strokeWidth={1.75} />
                      <span>Hồ sơ bệnh nhân</span>
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 rounded-sm px-3 py-2 text-[14px] text-danger-text hover:bg-danger-bg cursor-pointer"
                    >
                      <LogOut size={16} strokeWidth={1.75} />
                      <span>Đăng xuất</span>
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link to="/dang-nhap">
                <Button variant="ghost" size="md">
                  Đăng nhập
                </Button>
              </Link>
              <Link to="/dang-ky">
                <Button variant="primary" size="md">
                  Đăng ký
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
