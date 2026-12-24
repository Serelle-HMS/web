import { useQuery } from '@tanstack/react-query';
import { Outlet, useLocation } from 'react-router-dom';
import { apiClient } from '../api/client';
import type { DoctorMe, DoctorAmendmentsResponse } from '../api/types';
import { DoctorSidebar as PreviewDoctorSidebar } from '../components/PreviewDoctorSidebar';
import { useAuth } from '../contexts/AuthContext';
import './DoctorLayout.css';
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

export default function PreviewDoctorLayout() {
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
    enabled: user?.role === 'DOCTOR',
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
      <PreviewDoctorSidebar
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
            <span className="doctor-topbar__demo">UI PREVIEW · Dữ liệu giả</span>
          </div>
        </header>
        <main id="content" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
