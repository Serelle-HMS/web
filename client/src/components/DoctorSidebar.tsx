import { Calendar, ClipboardList, Clock, LogOut, Pill, Users } from 'lucide-react';
import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Logo } from './Logo';

export interface DoctorSidebarProps {
  todayCount?: number;
  specialtyName?: string;
  displayName?: string;
  useScheduleStyle?: boolean;
}

const PRIMARY_ITEMS = [
  { to: '/bac-si/lich-hen', label: 'Lịch hẹn hôm nay', icon: Calendar, showBadge: true },
  { to: '/bac-si/lich-lam-viec', label: 'Lịch làm việc', icon: Clock, showBadge: false },
];

const SECONDARY_ITEMS = [
  { to: '/bac-si/benh-nhan', label: 'Danh sách bệnh nhân', icon: Users },
  { to: '/bac-si/don-thuoc', label: 'Đơn thuốc đã kê', icon: Pill },
  { to: '/bac-si/can-lam-sang', label: 'Kết quả cận lâm sàng', icon: ClipboardList },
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

export function DoctorSidebar({
  todayCount,
  specialtyName,
  displayName,
  useScheduleStyle = false,
}: DoctorSidebarProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);
  const divider = useScheduleStyle ? 'bg-line' : 'bg-forest-raised';
  const muted = useScheduleStyle ? 'text-ink-secondary' : 'text-ink-on-brand-muted';
  const hover = useScheduleStyle
    ? 'hover:bg-sage-50 hover:text-ink'
    : 'hover:bg-forest-raised/60 hover:text-ink-on-brand';
  const active = useScheduleStyle
    ? 'border-ink text-ink'
    : 'bg-forest-raised text-body-14-semibold text-ink-on-brand';
  const itemShape = useScheduleStyle ? 'rounded-full border' : 'rounded-md';
  const inactive = `${muted} ${hover} ${useScheduleStyle ? 'border-transparent' : ''}`;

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
    <aside
      className={`flex min-h-screen w-[264px] shrink-0 flex-col justify-between gap-6 px-4 py-6 ${useScheduleStyle ? 'border-r border-line bg-canvas text-ink' : 'bg-forest text-ink-on-brand'}`}
    >
      <div className="flex flex-col gap-6">
        <div className="px-3">
          <Logo tone={useScheduleStyle ? 'forest' : 'ivory'} />
        </div>

        <nav className="flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            {PRIMARY_ITEMS.map(({ to, label, icon: Icon, showBadge }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  [
                    'flex items-center justify-between px-3 py-2.5 text-body-14-medium transition-colors',
                    itemShape,
                    isActive ? active : inactive,
                  ].join(' ')
                }
              >
                <span className="flex items-center gap-2.5">
                  <Icon size={20} strokeWidth={1.75} className="shrink-0" />
                  <span>{label}</span>
                </span>
                {showBadge && typeof todayCount === 'number' && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-caption-12-medium text-ink-on-brand ${useScheduleStyle ? 'bg-ink' : 'bg-jade'}`}
                  >
                    {todayCount}
                  </span>
                )}
              </NavLink>
            ))}
          </div>

          <div className={`h-px w-full ${divider}`} />

          <div className="flex flex-col gap-1">
            {SECONDARY_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  [
                    'flex items-center gap-2.5 px-3 py-2.5 text-body-14-medium transition-colors',
                    itemShape,
                    isActive ? active : inactive,
                  ].join(' ')
                }
              >
                <Icon size={20} strokeWidth={1.75} className="shrink-0" />
                <span>{label}</span>
              </NavLink>
            ))}
          </div>
        </nav>
      </div>

      <div className="flex flex-col gap-2">
        <div className={`h-px w-full ${divider}`} />
        <NavLink
          to="/bac-si/ho-so"
          className={({ isActive }) =>
            [
              'flex items-center gap-2.5 rounded-md p-2.5 transition-colors',
              isActive ? active : hover,
            ].join(' ')
          }
        >
          {user?.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.fullName ?? 'Bác sĩ'}
              className="h-9 w-9 shrink-0 rounded-full bg-mist object-cover object-top"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sage text-body-14-semibold text-forest">
              {getInitials(user?.fullName ?? null, user?.email ?? 'BS')}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-body-14-semibold">
              {displayName ?? user?.fullName ?? 'Bác sĩ'}
            </p>
            <p className={`truncate text-caption-12 ${muted}`}>
              {specialtyName ?? user?.email ?? 'Hồ sơ bác sĩ'}
            </p>
          </div>
        </NavLink>

        <button
          type="button"
          disabled={loggingOut}
          onClick={handleLogout}
          className={`flex w-full cursor-pointer items-center gap-2.5 rounded-md px-3 py-2.5 text-body-14-medium transition-colors disabled:opacity-50 ${muted} ${hover}`}
        >
          <LogOut size={20} strokeWidth={1.75} className="shrink-0" />
          <span>Đăng xuất</span>
        </button>
      </div>
    </aside>
  );
}
