import { Suspense, lazy } from 'react';
import { UI_PREVIEW } from '../api/uiPreview';
import { QuickCareBar } from '../components/QuickCareBar';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Outlet, useLocation, useMatch, useNavigate } from 'react-router-dom';
import { apiClient } from '../api/client';
import type { UnreadCountResponse } from '../api/types';
import { useDoctorMe } from '../api/useDoctorMe';
import { DoctorSidebar, Footer, Header } from '../components';
import { useAuth } from '../contexts/AuthContext';
import { formatDateVN, todayVN } from '../lib/time';
import { PatientRecordBreadcrumb } from './DoctorPatientRecordPage';

export function PublicOrPatientLayout({ auth = false }: { auth?: boolean }) {
  const { user, isLoading } = useAuth();
  const { pathname } = useLocation();
  const isPatient = user?.role === 'PATIENT';
  const home = pathname === '/';
  const showQuickCare = home || pathname === '/chuyen-khoa' || pathname === '/doi-ngu-bac-si';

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
    <div data-mode={home ? 'light' : undefined} className="site-shell">
      <a className="skip-content" href="#content">
        Bỏ qua điều hướng
      </a>
      <Header unreadCount={unreadData?.count ?? 0} />
      <main
        id="content"
        tabIndex={-1}
        className={
          home ? 'site-main site-main--home' : auth ? 'site-main site-main--auth' : 'site-main'
        }
      >
        {showQuickCare && <QuickCareBar key={pathname} />}
        <Suspense
          fallback={
            <p className="site-loading" role="status">
              Đang tải trang…
            </p>
          }
        >
          {auth && isLoading ? <p role="status">Đang tải…</p> : <Outlet />}
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}

const PreviewDoctorLayout = lazy(() => import('./PreviewDoctorLayout'));
export function DoctorLayout() {
  return UI_PREVIEW ? (
    <Suspense fallback={<p>Đang tải bản xem thử…</p>}>
      <PreviewDoctorLayout />
    </Suspense>
  ) : (
    <StandardDoctorLayout />
  );
}

function StandardDoctorLayout() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  // D6 thay ô tìm kiếm và ngày ở thanh trên bằng đường dẫn về danh sách (theo Figma).
  const recordMatch = useMatch('/bac-si/benh-nhan/:patientId');

  const { data: doctorMe } = useDoctorMe(user?.role === 'DOCTOR');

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
      <DoctorSidebar
        todayCount={doctorMe?.todayCount}
        specialtyName={specialtySummary}
        displayName={doctorMe ? `${doctorMe.title} ${doctorMe.fullName}` : undefined}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[72px] shrink-0 items-center justify-between border-b border-line bg-canvas px-10">
          {recordMatch?.params.patientId ? (
            <PatientRecordBreadcrumb patientId={recordMatch.params.patientId} />
          ) : (
            <>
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
            </>
          )}
        </header>
        <main className="flex-1 px-10 py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
