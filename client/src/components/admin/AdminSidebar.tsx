import {
  Activity,
  Calendar,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  LogOut,
  type LucideIcon,
  Stethoscope,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Logo } from '../Logo';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Quản lý',
    items: [
      { to: '/admin', label: 'Tổng quan', icon: LayoutDashboard },
      { to: '/admin/lich-dat-kham', label: 'Lịch đặt khám', icon: Calendar },
      { to: '/admin/benh-nhan', label: 'Bệnh nhân', icon: Users },
      { to: '/admin/chuyen-khoa', label: 'Chuyên khoa', icon: Stethoscope },
      { to: '/admin/bac-si', label: 'Bác sĩ', icon: ClipboardList },
      { to: '/admin/thanh-toan', label: 'Thanh toán', icon: CreditCard },
    ],
  },
  {
    title: 'Hệ thống',
    items: [{ to: '/admin/nhat-ky', label: 'Nhật ký hoạt động', icon: Activity }],
  },
];

/** Chữ viết tắt theo Figma: hai từ đầu của tên ("Quản trị viên" là "QT"). */
function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
}

export function AdminSidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);
  const name = user?.fullName ?? 'Quản trị viên';

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      navigate('/dang-nhap', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <aside className="sticky top-0 flex h-screen w-[248px] shrink-0 flex-col justify-between gap-4 overflow-y-auto border-r border-admin-border bg-admin-surface py-5">
      <div className="flex flex-col gap-3.5">
        <div className="flex flex-col gap-[3px] px-5">
          <Logo />
          <p className="text-admin-label text-admin-text-secondary">Cổng quản trị</p>
        </div>

        <nav aria-label="Điều hướng quản trị" className="flex flex-col gap-3.5">
          {NAV_GROUPS.map((group, index) => (
            <div
              key={group.title}
              className={[
                'flex flex-col gap-0.5 px-3',
                index > 0 ? 'border-t border-admin-border-soft pt-3.5' : '',
              ].join(' ')}
            >
              <p className="pb-1.5 pl-2.5 text-admin-label text-admin-text-secondary">
                {group.title}
              </p>
              {group.items.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  // Tổng quan là đường dẫn gốc nên chỉ sáng khi khớp đúng.
                  end={to === '/admin'}
                  className={({ isActive }) =>
                    [
                      'flex h-[38px] shrink-0 items-center gap-3 rounded-md px-3 transition-colors',
                      isActive
                        ? 'bg-admin-accent-soft text-admin-nav-active text-admin-accent'
                        : 'text-admin-nav text-admin-slate-mid hover:bg-admin-bg',
                    ].join(' ')
                  }
                >
                  <Icon size={18} strokeWidth={1.75} className="shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      </div>

      <div className="flex flex-col gap-2.5 border-t border-admin-border-soft px-4 pt-3.5">
        <div className="flex items-center gap-2.5 px-1 pt-0.5 pb-1">
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-pill bg-admin-slate-track text-admin-table-medium text-admin-accent"
          >
            {initials(name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-admin-nav-active text-admin-text">{name}</p>
            <p className="truncate text-admin-label text-admin-text-secondary">{user?.email}</p>
          </div>
        </div>
        <button
          type="button"
          disabled={loggingOut}
          onClick={handleLogout}
          className="flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-md px-2 text-admin-nav text-admin-text-secondary transition-colors hover:bg-admin-bg disabled:opacity-50"
        >
          <LogOut size={18} strokeWidth={1.75} className="shrink-0" aria-hidden="true" />
          <span>Đăng xuất</span>
        </button>
      </div>
    </aside>
  );
}
