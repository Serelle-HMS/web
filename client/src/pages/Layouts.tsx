import { useQuery } from '@tanstack/react-query';
import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { apiClient } from '../api/client';
import type { DoctorAmendmentsResponse, DoctorMe, UnreadCountResponse } from '../api/types';
import { AdminSidebar } from '../components/AdminSidebar';
import { DoctorSidebar, Footer, Header } from '../components';
import { QuickCareBar } from '../components/QuickCareBar';
import { useAuth } from '../contexts/AuthContext';
import { FEATURES } from '../lib/features';
import { USE_MOCKS } from '../api/mocks';
import './DoctorLayout.css';

export function PublicOrPatientLayout({ auth = false }: { auth?: boolean }) {
  const { user, isLoading } = useAuth();
  const { pathname } = useLocation();
  const isPatient = user?.role === 'PATIENT';
  const home = pathname === '/';
  const showQuickCare = home;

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

function getDoctorTopbarTitle(pathname: string): string {
  if (pathname.startsWith('/bac-si/lich-lam-viec')) return 'Lịch làm việc';
  if (pathname.startsWith('/bac-si/nhap-ket-qua/')) return 'Nhập kết quả khám';
  if (pathname.startsWith('/bac-si/benh-nhan/')) return 'Hồ sơ bệnh nhân';
  if (pathname.startsWith('/bac-si/benh-nhan')) return 'Danh sách bệnh nhân';
  if (pathname.startsWith('/bac-si/don-thuoc')) return 'Đơn thuốc đã kê';
  if (pathname.startsWith('/bac-si/can-lam-sang')) return 'Kết quả cận lâm sàng';
  if (pathname.startsWith('/bac-si/hieu-chinh')) return 'Yêu cầu hiệu chỉnh bệnh án';
  if (pathname.startsWith('/bac-si/ho-so')) return 'Hồ sơ bác sĩ';
  return 'Lịch hẹn';
}

export function DoctorLayout() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const { data: doctorMe } = useQuery({
    queryKey: ['doctor', 'me'],
    queryFn: ({ signal }) => apiClient.get<DoctorMe>('/api/doctor/me', { signal }),
    enabled: user?.role === 'DOCTOR',
    staleTime: 60_000,
  });
  const { data: amendmentsData } = useQuery({
    queryKey: ['doctor', 'amendments', 'ALL'],
    queryFn: ({ signal }) =>
      apiClient.get<DoctorAmendmentsResponse>('/api/doctor/amendments', { signal }),
    enabled: user?.role === 'DOCTOR' && FEATURES.amendments,
    staleTime: 30_000,
  });
  const specialtySummary = doctorMe ? `Khoa ${doctorMe.specialty.name}` : undefined;
  const doctorDisplayName = doctorMe ? `${doctorMe.title} ${doctorMe.fullName}` : undefined;
  const topbarTitle = getDoctorTopbarTitle(pathname);

  return (
    <div className="doctor-workspace">
      <a className="skip-content" href="#content">
        Bỏ qua điều hướng
      </a>
      <DoctorSidebar
        todayCount={doctorMe?.todayCount}
        pendingAmendmentsCount={amendmentsData?.counts.pending}
        specialtyName={specialtySummary}
        doctorName={doctorDisplayName}
      />
      <div className="doctor-main-column">
        <header className="doctor-topbar">
          <div className="doctor-topbar__left">
            <span className="doctor-topbar__title">{topbarTitle}</span>
          </div>
          <div className="doctor-topbar__right">
            {specialtySummary && <span className="doctor-topbar__room">{specialtySummary}</span>}
            {USE_MOCKS && <span className="doctor-topbar__demo">Dữ liệu minh họa</span>}
          </div>
        </header>
        <main id="content" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function getAdminTopbarTitle(pathname: string): string {
  if (pathname.startsWith('/admin/lich-dat-kham')) return 'Lịch đặt khám';
  if (pathname.startsWith('/admin/benh-nhan')) return 'Quản lý bệnh nhân';
  if (pathname.startsWith('/admin/chuyen-khoa')) return 'Chuyên khoa & bảng giá';
  if (pathname.startsWith('/admin/bac-si')) return 'Quản lý bác sĩ';
  if (pathname.startsWith('/admin/thanh-toan')) return 'Theo dõi thanh toán';
  if (pathname.startsWith('/admin/bai-viet')) return 'Quản lý bài viết sức khỏe';
  if (pathname.startsWith('/admin/nhat-ky')) return 'Nhật ký hoạt động';
  return 'Tổng quan';
}

export function AdminLayout() {
  const { pathname } = useLocation();
  const topbarTitle = getAdminTopbarTitle(pathname);

  return (
    <div className="doctor-workspace">
      <a className="skip-content" href="#content">
        Bỏ qua điều hướng
      </a>
      <AdminSidebar />
      <div className="doctor-main-column">
        <header className="doctor-topbar">
          <div className="doctor-topbar__left">
            <span className="doctor-topbar__title">{topbarTitle}</span>
          </div>
          <div className="doctor-topbar__right">
            <span className="doctor-topbar__room">Phòng khám SERELLE</span>
            {USE_MOCKS && <span className="doctor-topbar__demo">Dữ liệu minh họa</span>}
          </div>
        </header>
        <main id="content" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
