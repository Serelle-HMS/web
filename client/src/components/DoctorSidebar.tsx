import { Calendar, Clock, FilePenLine, FlaskConical, LogOut, Pill, Users } from 'lucide-react';
import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { FEATURES } from '../lib/features';
import { Logo } from './Logo';

export interface DoctorSidebarProps {
  todayCount?: number;
  pendingAmendmentsCount?: number;
  specialtyName?: string;
  doctorName?: string;
}

const PRIMARY_ITEMS = [
  { to: '/bac-si/lich-hen', label: 'Lịch hẹn', icon: Calendar, showBadge: true },
  { to: '/bac-si/lich-lam-viec', label: 'Lịch làm việc', icon: Clock, showBadge: false },
];

const ALL_SECONDARY_ITEMS = [
  { to: '/bac-si/benh-nhan', label: 'Danh sách bệnh nhân', icon: Users, badgeKey: 'none' },
  { to: '/bac-si/don-thuoc', label: 'Đơn thuốc đã kê', icon: Pill, badgeKey: 'none' },
  {
    to: '/bac-si/can-lam-sang',
    label: 'Kết quả cận lâm sàng',
    icon: FlaskConical,
    badgeKey: 'none',
  },
  {
    to: '/bac-si/hieu-chinh',
    label: 'Yêu cầu hiệu chỉnh',
    icon: FilePenLine,
    badgeKey: 'amendments',
  },
];

const SECONDARY_ITEMS = ALL_SECONDARY_ITEMS.filter(
  ({ to }) => to !== '/bac-si/hieu-chinh' || FEATURES.amendments,
);

function getInitials(name: string | null, email: string): string {
  if (name && name.trim()) {
    const clean = name.replace(/^(TS\.|ThS\.|BS\.|CK1|CK2)\s*/gi, '').trim();
    const parts = (clean || name).trim().split(/\s+/);
    const first = parts[0]?.[0] ?? '';
    const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
    return (first + last).toUpperCase();
  }
  return email.slice(0, 2).toUpperCase();
}

export function DoctorSidebar({
  todayCount,
  pendingAmendmentsCount,
  specialtyName,
  doctorName,
}: DoctorSidebarProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const displayName = doctorName ?? user?.fullName ?? 'Bác sĩ';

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
    <aside className="doctor-nav flex w-[248px] shrink-0 flex-col justify-between bg-[#006170] px-3.5 py-5 text-white">
      <div className="flex flex-col gap-6">
        <div className="px-2.5">
          <NavLink to="/bac-si/lich-hen" aria-label="Cổng bác sĩ SERELLE" className="block">
            <Logo tone="ivory" />
          </NavLink>
          <p className="mt-1 text-[12px] font-medium text-[#b8e2e8]">Cổng bác sĩ</p>
        </div>

        <nav aria-label="Điều hướng bác sĩ" className="flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <p className="px-3 pb-1 text-[11px] font-medium uppercase tracking-[0.06em] text-[#9dd5dd]">
              Khám bệnh
            </p>
            {PRIMARY_ITEMS.map(({ to, label, icon: Icon, showBadge }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  [
                    'flex items-center justify-between rounded-[10px] px-3 py-2.5 text-[14px] transition-colors',
                    isActive
                      ? 'bg-white font-semibold text-[#07556b] shadow-xs'
                      : 'font-medium text-[#e0f4f6] hover:bg-white/12 hover:text-white',
                  ].join(' ')
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-2.5">
                      <Icon size={18} strokeWidth={1.85} className="shrink-0" />
                      <span>{label}</span>
                    </span>
                    {showBadge && typeof todayCount === 'number' && (
                      <span
                        className={[
                          'inline-flex min-w-[22px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums',
                          isActive ? 'bg-[#d6eef0] text-[#07556b]' : 'bg-white/18 text-white',
                        ].join(' ')}
                      >
                        {todayCount}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </div>

          <div className="h-px w-full bg-white/14" />

          <div className="flex flex-col gap-1">
            <p className="px-3 pb-1 text-[11px] font-medium uppercase tracking-[0.06em] text-[#9dd5dd]">
              Tra cứu lâm sàng
            </p>
            {SECONDARY_ITEMS.map(({ to, label, icon: Icon, badgeKey }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  [
                    'flex items-center justify-between gap-2 rounded-[10px] px-3 py-2.5 text-[14px] transition-colors',
                    isActive
                      ? 'bg-white font-semibold text-[#07556b] shadow-xs'
                      : 'font-medium text-[#e0f4f6] hover:bg-white/12 hover:text-white',
                  ].join(' ')
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Icon size={18} strokeWidth={1.85} className="shrink-0" />
                      <span className="truncate">{label}</span>
                    </span>
                    {badgeKey === 'amendments' &&
                      typeof pendingAmendmentsCount === 'number' &&
                      pendingAmendmentsCount > 0 && (
                        <span
                          className={[
                            'inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums',
                            isActive
                              ? 'bg-[#d6eef0] text-[#07556b]'
                              : 'bg-[#f59e0b] text-[#182f37]',
                          ].join(' ')}
                        >
                          {pendingAmendmentsCount}
                        </span>
                      )}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      </div>

      <div className="flex flex-col gap-2 pt-4">
        <div className="h-px w-full bg-white/14" />
        <NavLink
          aria-label="Hồ sơ bác sĩ"
          to="/bac-si/ho-so"
          className={({ isActive }) =>
            [
              'mt-1 flex items-center gap-2.5 rounded-[10px] p-2.5 transition-colors',
              isActive ? 'bg-white/16' : 'hover:bg-white/10',
            ].join(' ')
          }
        >
          {user?.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={displayName}
              className="h-9 w-9 shrink-0 rounded-full bg-mist object-cover object-top"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/90 text-[13px] font-semibold text-[#07556b]">
              {getInitials(displayName, user?.email ?? 'BS')}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13.5px] font-semibold text-white">{displayName}</p>
            <p className="truncate text-[11.5px] text-[#bfe6ec]">
              {specialtyName ?? user?.email ?? 'Hồ sơ bác sĩ'}
            </p>
          </div>
        </NavLink>

        <button
          type="button"
          disabled={loggingOut}
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-[14px] font-medium text-[#d8f1f4] transition-colors hover:bg-white/12 hover:text-white cursor-pointer disabled:opacity-50"
        >
          <LogOut size={18} strokeWidth={1.85} className="shrink-0" />
          <span>Đăng xuất</span>
        </button>
      </div>
    </aside>
  );
}
