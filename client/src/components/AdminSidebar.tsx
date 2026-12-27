import {
  Activity,
  BookOpenText,
  CalendarDays,
  CreditCard,
  LayoutGrid,
  LogOut,
  Stethoscope,
  UserCheck,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { FEATURES } from '../lib/features';
import { Logo } from './Logo';

const ALL_PRIMARY_ITEMS = [
  { to: '/admin', label: 'Tổng quan', icon: LayoutGrid, end: true },
  { to: '/admin/lich-dat-kham', label: 'Lịch đặt khám', icon: CalendarDays, end: false },
  { to: '/admin/benh-nhan', label: 'Bệnh nhân', icon: Users, end: false },
  { to: '/admin/chuyen-khoa', label: 'Chuyên khoa & giá', icon: Stethoscope, end: false },
  { to: '/admin/bac-si', label: 'Bác sĩ', icon: UserCheck, end: false },
  { to: '/admin/thanh-toan', label: 'Thanh toán', icon: CreditCard, end: false },
  { to: '/admin/bai-viet', label: 'Bài viết', icon: BookOpenText, end: false },
] as const;

const PRIMARY_ITEMS = ALL_PRIMARY_ITEMS.filter(
  ({ to }) => to !== '/admin/bai-viet' || FEATURES.adminArticles,
);

const SYSTEM_ITEMS = [
  { to: '/admin/nhat-ky', label: 'Nhật ký hoạt động', icon: Activity },
] as const;

export function AdminSidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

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
          <NavLink to="/admin" aria-label="Cổng quản trị SERELLE" className="block">
            <Logo tone="ivory" />
          </NavLink>
          <p className="mt-1 text-[12px] font-medium text-[#b8e2e8]">Cổng quản trị</p>
        </div>

        <nav aria-label="Điều hướng quản trị" className="flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <p className="px-3 pb-1 text-[11px] font-medium uppercase tracking-[0.06em] text-[#9dd5dd]">
              Quản lý
            </p>
            {PRIMARY_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  [
                    'flex items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-[14px] transition-colors',
                    isActive
                      ? 'bg-white font-semibold text-[#07556b] shadow-xs'
                      : 'font-medium text-[#e0f4f6] hover:bg-white/12 hover:text-white',
                  ].join(' ')
                }
              >
                <Icon size={18} strokeWidth={1.85} className="shrink-0" />
                <span>{label}</span>
              </NavLink>
            ))}
          </div>

          <div className="h-px w-full bg-white/14" />

          <div className="flex flex-col gap-1">
            <p className="px-3 pb-1 text-[11px] font-medium uppercase tracking-[0.06em] text-[#9dd5dd]">
              Hệ thống
            </p>
            {SYSTEM_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  [
                    'flex items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-[14px] transition-colors',
                    isActive
                      ? 'bg-white font-semibold text-[#07556b] shadow-xs'
                      : 'font-medium text-[#e0f4f6] hover:bg-white/12 hover:text-white',
                  ].join(' ')
                }
              >
                <Icon size={18} strokeWidth={1.85} className="shrink-0" />
                <span>{label}</span>
              </NavLink>
            ))}
          </div>
        </nav>
      </div>

      <div className="flex flex-col gap-2.5 pt-4">
        <div className="h-px w-full bg-white/14" />
        <div className="flex items-center gap-2.5 rounded-[10px] px-2.5 py-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/18 text-[13px] font-semibold text-white">
            QT
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13.5px] font-semibold text-white">Quản trị viên</p>
            <p className="truncate text-[11.5px] text-[#b8e2e8]">
              {user?.email ?? 'admin@serelle.test'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex w-full cursor-pointer items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13.5px] font-medium text-[#d6eef0] transition-colors hover:bg-white/12 hover:text-white disabled:opacity-50"
        >
          <LogOut size={16} strokeWidth={1.85} />
          <span>{loggingOut ? 'Đang đăng xuất…' : 'Đăng xuất'}</span>
        </button>
      </div>
    </aside>
  );
}
