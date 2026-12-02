import {
  Calendar,
  ClipboardList,
  FileText,
  LogOut,
  Pill,
  Stethoscope,
  Users,
} from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export interface DoctorSidebarProps {
  todayCount?: number;
  specialtyName?: string;
}

const PRIMARY_ITEMS = [
  { to: '/bac-si/lich-hen', label: 'Lịch hẹn hôm nay', icon: ClipboardList, showBadge: true },
  { to: '/bac-si/lich-lam-viec', label: 'Lịch làm việc', icon: Calendar, showBadge: false },
];

const SECONDARY_ITEMS = [
  { to: '/bac-si/benh-nhan', label: 'Danh sách bệnh nhân', icon: Users },
  { to: '/bac-si/don-thuoc', label: 'Đơn thuốc đã kê', icon: Pill },
  { to: '/bac-si/can-lam-sang', label: 'Kết quả cận lâm sàng', icon: FileText },
];

export function DoctorSidebar({ todayCount, specialtyName }: DoctorSidebarProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/dang-nhap');
  };

  return (
    <aside className="flex min-h-screen w-[264px] shrink-0 flex-col bg-forest text-ink-on-brand">
      <div className="border-b border-forest-raised px-6 py-6">
        <span className="font-display text-[22px] leading-[28px] font-semibold tracking-wider text-ink-on-brand">
          SERELLE
        </span>
        <p className="mt-1 text-[12px] leading-[18px] text-ink-on-brand-muted">Cổng bác sĩ</p>
      </div>

      <nav className="flex flex-1 flex-col gap-6 px-3 py-6">
        <div className="flex flex-col gap-1">
          {PRIMARY_ITEMS.map(({ to, label, icon: Icon, showBadge }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                [
                  'flex items-center justify-between rounded-md px-3 py-2.5 text-[14px] leading-[22px] font-medium transition-colors',
                  isActive
                    ? 'bg-forest-raised text-ink-on-brand'
                    : 'text-ink-on-brand-muted hover:bg-forest-raised/60 hover:text-ink-on-brand',
                ].join(' ')
              }
            >
              <span className="flex items-center gap-3">
                <Icon size={18} strokeWidth={1.75} />
                <span>{label}</span>
              </span>
              {showBadge && typeof todayCount === 'number' && (
                <span className="rounded-full bg-jade px-2 py-0.5 text-[12px] font-medium text-ink-on-brand">
                  {todayCount}
                </span>
              )}
            </NavLink>
          ))}
        </div>

        <div className="border-t border-forest-raised pt-4 flex flex-col gap-1">
          {SECONDARY_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                [
                  'flex items-center gap-3 rounded-md px-3 py-2.5 text-[14px] leading-[22px] font-medium transition-colors',
                  isActive
                    ? 'bg-forest-raised text-ink-on-brand'
                    : 'text-ink-on-brand-muted hover:bg-forest-raised/60 hover:text-ink-on-brand',
                ].join(' ')
              }
            >
              <Icon size={18} strokeWidth={1.75} />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>

      <div className="border-t border-forest-raised p-4">
        <NavLink
          to="/bac-si/ho-so"
          className={({ isActive }) =>
            [
              'flex items-center gap-3 rounded-md p-2.5 transition-colors',
              isActive ? 'bg-forest-raised' : 'hover:bg-forest-raised/60',
            ].join(' ')
          }
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-forest-raised text-ink-on-brand">
            <Stethoscope size={18} strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[14px] font-semibold text-ink-on-brand">
              {user?.fullName ?? 'Bác sĩ'}
            </p>
            <p className="truncate text-[12px] text-ink-on-brand-muted">
              {specialtyName ?? user?.email ?? 'Hồ sơ bác sĩ'}
            </p>
          </div>
        </NavLink>

        <button
          type="button"
          onClick={handleLogout}
          className="mt-2 flex w-full items-center gap-3 rounded-md px-3 py-2 text-[14px] text-ink-on-brand-muted hover:bg-forest-raised/60 hover:text-ink-on-brand cursor-pointer"
        >
          <LogOut size={16} strokeWidth={1.75} />
          <span>Đăng xuất</span>
        </button>
      </div>
    </aside>
  );
}
