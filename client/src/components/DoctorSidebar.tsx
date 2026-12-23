import { Calendar, ClipboardList, Clock, LogOut, Pill, Users } from 'lucide-react';
import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { DoctorAvatar } from './DoctorAvatar';
import { Logo } from './Logo';

export interface DoctorSidebarProps {
  todayCount?: number;
  specialtyName?: string;
  displayName?: string;
}

const PRIMARY_ITEMS = [
  { to: '/bac-si/lich-hen', label: 'Lịch hẹn hôm nay', icon: Calendar, showBadge: true },
  { to: '/bac-si/lich-lam-viec', label: 'Lịch làm việc', icon: Clock, showBadge: false },
];

const SECONDARY_ITEMS = [
  { to: '/bac-si/benh-nhan', label: 'Danh sách bệnh nhân', icon: Users, showBadge: false },
  { to: '/bac-si/don-thuoc', label: 'Đơn thuốc đã kê', icon: Pill, showBadge: false },
  {
    to: '/bac-si/can-lam-sang',
    label: 'Kết quả cận lâm sàng',
    icon: ClipboardList,
    showBadge: false,
  },
];

// Theo component "Sidebar / Bác sĩ" của Figma: mục cao 44 px bo tròn, mục đang mở viền mực 1,5 px.
const ITEM =
  'flex w-full items-center rounded-full px-3 py-[11px] text-body-14-medium transition-colors';
const IDLE = 'text-ink-secondary hover:bg-sage-50 hover:text-ink';
const ACTIVE = 'bg-surface text-ink ring-[1.5px] ring-inset ring-ink';

export function DoctorSidebar({ todayCount, specialtyName, displayName }: DoctorSidebarProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);
  const name = displayName ?? user?.fullName ?? 'Bác sĩ';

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

  const renderGroup = (items: typeof PRIMARY_ITEMS) => (
    <div className="flex flex-col gap-1">
      {items.map(({ to, label, icon: Icon, showBadge }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            [ITEM, 'justify-between', isActive ? ACTIVE : IDLE].join(' ')
          }
        >
          <span className="flex items-center gap-2.5">
            <Icon size={20} strokeWidth={1.75} className="shrink-0" />
            <span>{label}</span>
          </span>
          {showBadge && typeof todayCount === 'number' && (
            <span className="rounded-full bg-ink px-2 py-0.5 text-caption-12-medium text-ink-on-brand">
              {todayCount}
            </span>
          )}
        </NavLink>
      ))}
    </div>
  );

  return (
    <aside className="flex min-h-screen w-[264px] shrink-0 flex-col justify-between gap-6 border-r border-line bg-canvas px-4 py-6 text-ink">
      <div className="flex flex-col gap-6">
        <div className="flex px-3">
          <Logo />
        </div>

        <nav className="flex flex-col gap-6">
          {renderGroup(PRIMARY_ITEMS)}
          <div className="h-px w-full bg-line" />
          {renderGroup(SECONDARY_ITEMS)}
        </nav>
      </div>

      <div className="flex flex-col gap-2">
        <div className="h-px w-full bg-line" />
        <NavLink
          to="/bac-si/ho-so"
          className="flex items-center gap-2.5 rounded-full p-2.5 transition-colors hover:bg-sage-50"
        >
          <DoctorAvatar
            name={user?.fullName ?? user?.email ?? 'BS'}
            avatarUrl={user?.avatarUrl}
            className="h-9 w-9 text-body-14-semibold"
          />
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="truncate text-body-14-semibold">{name}</span>
            <span className="truncate text-caption-12 text-ink-secondary">
              {specialtyName ?? user?.email ?? 'Hồ sơ bác sĩ'}
            </span>
          </span>
        </NavLink>

        <button
          type="button"
          disabled={loggingOut}
          onClick={handleLogout}
          className={`${ITEM} ${IDLE} cursor-pointer gap-2.5 disabled:opacity-50`}
        >
          <LogOut size={20} strokeWidth={1.75} className="shrink-0" />
          <span>Đăng xuất</span>
        </button>
      </div>
    </aside>
  );
}
