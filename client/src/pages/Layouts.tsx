import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { apiClient } from '../api/client';
import type { DoctorMe, UnreadCountResponse } from '../api/types';
import { DoctorSidebar, Footer, Header } from '../components';
import { useAuth } from '../contexts/AuthContext';
import { formatDateVN, todayVN } from '../lib/time';

export interface PublicOrPatientLayoutProps {
  /** Bật cho các trang tràn 1440 px (P0, P0b, P1, P1a, P1b, P18). */
  fullBleed?: boolean;
  /** Hiện Footer ở cuối trang (P0, P0b, P18 theo Figma). */
  showFooter?: boolean;
}

export function PublicOrPatientLayout({
  fullBleed = false,
  showFooter = true,
}: PublicOrPatientLayoutProps) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const isPatient = user?.role === 'PATIENT';
  // Trang chủ (P0) dùng chế độ Light của Figma; các trang còn lại dùng chế độ Sáng.
  const warmChrome =
    pathname === '/' || pathname === '/doi-ngu-bac-si' || /^\/chuyen-khoa(?:\/|$)/.test(pathname);
  const patientChrome =
    isPatient &&
    /^\/(?:dat-lich|lich-hen|phieu-kham|ho-so|ket-qua-kham|thong-bao)(?:\/|$)/.test(pathname);
  const colorMode = warmChrome || patientChrome ? 'light' : undefined;

  const { data: unreadData } = useQuery<UnreadCountResponse | null>({
    queryKey: ['notifications', 'unread-count'],
    queryFn: async () => {
      try {
        return await apiClient.get<UnreadCountResponse>('/api/me/notifications/unread-count', {
          skipAuthRedirect: true,
        });
      } catch {
        // API P12 chưa sẵn sàng ở Sprint 1: ẩn số chưa đọc mà không báo lỗi.
        return null;
      }
    },
    enabled: isPatient,
    retry: false,
    staleTime: 30_000,
  });

  return (
    <div
      data-mode={colorMode}
      className={`flex min-h-screen flex-col ${patientChrome ? 'bg-[#f0ece9]' : 'bg-canvas'}`}
    >
      <Header
        unreadCount={unreadData?.count ?? 0}
        home={warmChrome || patientChrome}
        patientPage={patientChrome}
      />
      <main
        className={fullBleed ? 'w-full flex-1' : 'mx-auto w-full max-w-[1200px] flex-1 px-6 py-10'}
      >
        <Outlet />
      </main>
      {showFooter && <Footer home={warmChrome} />}
    </div>
  );
}

export function DoctorLayout() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  const { data: doctorMe } = useQuery<DoctorMe | null>({
    queryKey: ['doctor', 'me'],
    queryFn: async () => {
      try {
        return await apiClient.get<DoctorMe>('/api/doctor/me', {
          skipAuthRedirect: true,
        });
      } catch {
        // API D1 chưa mở: ẩn số badge trên sidebar, không gây lỗi màn hình.
        return null;
      }
    },
    enabled: user?.role === 'DOCTOR',
    retry: false,
    staleTime: 60_000,
  });

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    const target = trimmed
      ? `/bac-si/benh-nhan?q=${encodeURIComponent(trimmed)}`
      : '/bac-si/benh-nhan';
    navigate(target);
  };

  const todayLabel = formatDateVN(todayVN());
  const specialtySummary = doctorMe
    ? `${doctorMe.specialty.name}, ${doctorMe.room.toLowerCase()}`
    : undefined;

  return (
    <div className="flex min-h-screen bg-canvas">
      <DoctorSidebar todayCount={doctorMe?.todayCount} specialtyName={specialtySummary} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[72px] shrink-0 items-center justify-between border-b border-line bg-canvas px-10">
          <form onSubmit={handleSearch} className="w-[360px]">
            <label className="flex h-10 w-full items-center gap-2.5 rounded-md border border-line bg-surface px-3.5 transition-colors focus-within:border-forest">
              <Search size={16} strokeWidth={1.75} className="shrink-0 text-ink-muted" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm bệnh nhân theo tên hoặc mã BN"
                aria-label="Tìm bệnh nhân theo tên hoặc mã BN"
                className="w-full bg-transparent text-body-14 text-ink placeholder:text-ink-muted outline-none"
              />
            </label>
          </form>
          <p className="text-body-14-medium text-ink-secondary">{todayLabel}</p>
        </header>
        <main className="flex-1 px-10 py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
