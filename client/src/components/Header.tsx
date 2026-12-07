import { Bell, LogOut, User } from 'lucide-react';
import { type MouseEvent as ReactMouseEvent, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Logo } from './Logo';
import { useToast } from './Toast';

import './Header.css';

const HOME_SECTIONS = [
  { id: 'chuyen-khoa', label: 'Chuyên khoa' },
  { id: 'bac-si', label: 'Đội ngũ bác sĩ', page: '/doi-ngu-bac-si' },
];

function isUnmodifiedPrimaryClick(event: ReactMouseEvent<HTMLAnchorElement>) {
  return event.button === 0 && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
}

function scrollToTop(event: ReactMouseEvent<HTMLAnchorElement>) {
  if (isUnmodifiedPrimaryClick(event)) {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
}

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
  const { showToast } = useToast();
  const { pathname, hash, key } = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuTrigger = useRef<HTMLButtonElement>(null);

  const header = useRef<HTMLElement>(null);
  const isHomePage = pathname === '/';
  const overlaysHero = isHomePage || pathname === '/huong-dan-dat-lich';

  useEffect(() => {
    if (!isHomePage || !HOME_SECTIONS.some(({ id }) => hash === '#' + id)) return;
    const target = document.getElementById(hash.slice(1));
    target?.scrollIntoView();
  }, [hash, isHomePage, key]);

  useEffect(() => {
    if (!overlaysHero) {
      header.current?.classList.remove('is-scrolled');
      return;
    }
    const update = () => header.current?.classList.toggle('is-scrolled', window.scrollY > 32);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [overlaysHero]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      menuTrigger.current?.focus();
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [menuOpen]);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    setMenuOpen(false);
    try {
      await logout();
    } catch {
      showToast({
        tone: 'error',
        title: 'Không thể xác nhận đăng xuất',
        description: 'Kiểm tra kết nối và tải lại trang nếu cần thử đăng xuất lại.',
      });
    } finally {
      setLoggingOut(false);
      navigate('/dang-nhap', { replace: true });
    }
  };

  return (
    <header
      ref={header}
      className={overlaysHero ? 'serelle-header serelle-header--overlay' : 'serelle-header'}
    >
      <div className="serelle-header__inner">
        <Link to="/" className="serelle-header__logo" onClick={scrollToTop}>
          <Logo tone="ivory" />
        </Link>

        <nav aria-label="Điều hướng chính" className="serelle-header__nav">
          {HOME_SECTIONS.map(({ id, label, page }) => {
            if (page && !isHomePage) {
              return (
                <NavLink
                  key={id}
                  to={page}
                  end
                  className="serelle-header__control"
                  onClick={scrollToTop}
                >
                  {label}
                </NavLink>
              );
            }

            const currentSpecialty = id === 'chuyen-khoa' && pathname.startsWith('/chuyen-khoa/');
            return (
              <Link
                key={id}
                to={'/#' + id}
                aria-current={currentSpecialty ? 'true' : undefined}
                className="serelle-header__control"
                onClick={(event) => {
                  if (!isHomePage || !isUnmodifiedPrimaryClick(event)) return;
                  const section = document.getElementById(id);
                  if (!section) return;
                  event.preventDefault();
                  section.scrollIntoView();
                }}
              >
                {label}
              </Link>
            );
          })}
          <NavLink
            to="/huong-dan-dat-lich"
            className="serelle-header__control"
            onClick={scrollToTop}
          >
            Hướng dẫn
          </NavLink>
          <NavLink to="/bai-viet" className="serelle-header__control" onClick={scrollToTop}>
            Góc sức khỏe
          </NavLink>
        </nav>

        <div className="serelle-header__actions">
          {user?.role === 'PATIENT' ? (
            <>
              <NavLink to="/lich-hen" className="serelle-header__control" onClick={scrollToTop}>
                Lịch hẹn
              </NavLink>
              <NavLink
                to="/thong-bao"
                aria-label="Thông báo"
                className="serelle-header__control serelle-header__bell"
                onClick={scrollToTop}
              >
                {({ isActive }) => (
                  <>
                    <Bell size={19} strokeWidth={1.65} aria-hidden="true" />
                    {!isActive && unreadCount > 0 && (
                      <span className="serelle-header__unread">
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </span>
                    )}
                  </>
                )}
              </NavLink>

              <div className="relative" ref={menuRef}>
                <button
                  ref={menuTrigger}
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-label="Menu tài khoản"
                  aria-expanded={menuOpen}
                  aria-controls={menuOpen ? 'patient-account-links' : undefined}
                  title={user.fullName ?? user.email}
                  className="serelle-header__control serelle-header__account"
                >
                  <span className="serelle-header__avatar" aria-hidden="true">
                    {getInitials(user.fullName, user.email)}
                    {user.avatarUrl && (
                      <img
                        src={user.avatarUrl}
                        alt=""
                        onError={(event) => {
                          event.currentTarget.hidden = true;
                        }}
                      />
                    )}
                  </span>
                </button>

                {menuOpen && (
                  <div id="patient-account-links" className="serelle-header__account-menu">
                    <NavLink
                      to="/ho-so"
                      onClick={(event) => {
                        setMenuOpen(false);
                        scrollToTop(event);
                      }}
                      className="serelle-header__control"
                    >
                      <User size={16} strokeWidth={1.65} aria-hidden="true" />
                      Hồ sơ bệnh nhân
                    </NavLink>
                    <button
                      type="button"
                      disabled={loggingOut}
                      onClick={handleLogout}
                      className="serelle-header__control"
                    >
                      <LogOut size={16} strokeWidth={1.65} aria-hidden="true" />
                      Đăng xuất
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <Link to="/dang-nhap" className="serelle-header__login" onClick={scrollToTop}>
              Đăng nhập
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
