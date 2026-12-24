import { UI_PREVIEW } from './api/uiPreview';
import { Suspense } from 'react';
import { homePathFor } from './lib/roles';
import { AdminAppointmentsPage } from './pages/AdminAppointmentsPage';
import { AdminDoctorsPage } from './pages/AdminDoctorsPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminPatientsPage } from './pages/AdminPatientsPage';
import { AdminPaymentsPage } from './pages/AdminPaymentsPage';
import { AdminSpecialtiesPage } from './pages/AdminSpecialtiesPage';
import { AdminAuditLogsPage } from './pages/AdminAuditLogsPage';
import { DoctorProfilePage } from './pages/DoctorProfilePage';
import { DoctorSchedulePage } from './pages/DoctorSchedulePage';
import { DoctorLabResultsPage } from './pages/DoctorLabResultsPage';
import { DoctorPatientRecordPage } from './pages/DoctorPatientRecordPage';
import { PlaceholderPage } from './pages/PlaceholderPage';
import { lazy, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import type { Role } from './api/client';
import { useAuth } from './contexts/AuthContext';
import { PatientOverview } from './pages/PatientOverview';
import { BookingConfirmPage } from './pages/BookingConfirmPage';
import { BookingPaymentPage, BookingTicketPage } from './pages/BookingPaymentPages';
import { BookingPreparationPage } from './pages/BookingPreparationPage';
import { BookingFormPage } from './pages/BookingFormPage';
import {
  PatientAppointmentsPage,
  PatientNotificationsPage,
  PatientProfilePage,
  PatientResultsPage,
} from './pages/PatientBookingPages';
import { BookingGuidePage } from './pages/BookingGuidePage';
import { ClinicDoctorPage } from './pages/ClinicDoctorPage';
import { DoctorDirectoryPage } from './pages/DoctorDirectoryPage';
import './pages/HomePage.css';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { SpecialtyDirectoryPage } from './pages/SpecialtyDirectoryPage';
import { SpecialtyPage } from './pages/SpecialtyPage';

const HomePage = lazy(() =>
  import('./pages/HomePage').then((module) => ({ default: module.HomePage })),
);

const PackagesPage = lazy(() =>
  import('./pages/PackagesPage').then((module) => ({ default: module.PackagesPage })),
);
const PackageDetailPage = lazy(() =>
  import('./pages/PackageDetailPage').then((module) => ({ default: module.PackageDetailPage })),
);
const HealthArticlesPage = lazy(() =>
  import('./pages/HealthArticlesPage').then((module) => ({ default: module.HealthArticlesPage })),
);
const AboutUsPage = lazy(() =>
  import('./pages/AboutUsPage').then((module) => ({ default: module.AboutUsPage })),
);

export type RouteLayoutKind = 'public-full' | 'auth' | 'patient' | 'doctor' | 'admin';

export interface AppRouteConfig {
  code: string;
  ticket: string;
  path: string;
  title: string;
  isPublic: boolean;
  roles?: Role[];
  layout: RouteLayoutKind;
  element: ReactNode;
}

// Bảng cấu hình route dùng chung cho App.tsx, đặt cùng route guards (RequireAuth/RequireGuest).
const PreviewPages = lazy(() => import('./pages/PreviewPages'));
function preview(screen: string, standard: ReactNode): ReactNode {
  if (!UI_PREVIEW) return standard;
  return (
    <Suspense fallback={<p>Đang tải bản xem thử…</p>}>
      <PreviewPages screen={screen} />
    </Suspense>
  );
}
// eslint-disable-next-line react-refresh/only-export-components
export const APP_ROUTES: AppRouteConfig[] = [
  // Công khai (Khách và Đã đăng nhập) — tràn 1440 px
  {
    code: 'P0',
    ticket: 'SE-74', // SE-74 (P0 – Giao diện)
    path: '/',
    title: 'Trang chủ',
    isPublic: true,
    layout: 'public-full',
    element: <HomePage />,
  },
  {
    code: 'P0-doctors',
    ticket: 'SE-74',
    path: '/doi-ngu-bac-si',
    title: 'Tìm bác sĩ',
    isPublic: true,
    layout: 'public-full',
    element: <DoctorDirectoryPage />,
  },
  {
    code: 'P0-doctor-profile',
    ticket: 'SE-74',
    path: '/doi-ngu-bac-si/:specialtyId/:doctorId',
    title: 'Hồ sơ bác sĩ',
    isPublic: true,
    layout: 'public-full',
    element: <ClinicDoctorPage />,
  },
  {
    code: 'P0-packages',
    ticket: 'SE-74',
    path: '/goi-kham',
    title: 'Gói khám',
    isPublic: true,
    layout: 'public-full',
    element: <PackagesPage />,
  },
  {
    code: 'P0-package-detail',
    ticket: 'SE-74',
    path: '/goi-kham/:slug',
    title: 'Chi tiết gói khám',
    isPublic: true,
    layout: 'public-full',
    element: <PackageDetailPage />,
  },
  {
    code: 'P0-specialties',
    ticket: 'SE-74',
    path: '/chuyen-khoa',
    title: 'Chuyên khoa',
    isPublic: true,
    layout: 'public-full',
    element: <SpecialtyDirectoryPage />,
  },
  {
    code: 'P0-specialty-detail',
    ticket: 'SE-74',
    path: '/chuyen-khoa/:slug',
    title: 'Chi tiết chuyên khoa',
    isPublic: true,
    layout: 'public-full',
    element: <SpecialtyPage />,
  },
  {
    code: 'P0b',
    ticket: 'SE-74', // SE-74 (P0 – Giao diện)
    path: '/huong-dan-dat-lich',
    title: 'Hướng dẫn đặt lịch',
    isPublic: true,
    layout: 'public-full',
    element: <BookingGuidePage />,
  },
  {
    code: 'P0-about',
    ticket: 'SE-74',
    path: '/ve-chung-toi',
    title: 'Về chúng tôi',
    isPublic: true,
    layout: 'public-full',
    element: <AboutUsPage />,
  },
  {
    code: 'P1',
    ticket: 'SE-30', // SE-30 (P1 – Giao diện)
    path: '/dang-nhap',
    title: 'Đăng nhập',
    isPublic: true,
    layout: 'auth',
    element: <LoginPage />,
  },
  {
    code: 'P1a',
    ticket: 'SE-30', // SE-30 (P1 – Giao diện)
    path: '/dang-ky',
    title: 'Đăng ký tài khoản',
    isPublic: true,
    layout: 'auth',
    element: <RegisterPage />,
  },
  {
    code: 'P1b',
    ticket: 'SE-30', // SE-30 (P1 – Giao diện)
    path: '/quen-mat-khau',
    title: 'Quên mật khẩu',
    isPublic: true,
    layout: 'auth',
    element: <ResetPasswordPage />,
  },
  {
    code: 'P18',
    ticket: 'SE-64', // SE-64 (P18 – Giao diện)
    path: '/bai-viet',
    title: 'Góc sức khỏe',
    isPublic: true,
    layout: 'public-full',
    element: preview('HealthArticlesPage', <HealthArticlesPage />),
  },
  {
    code: 'P18',
    ticket: 'SE-64', // SE-64 (P18 – Giao diện)
    path: '/bai-viet/:slug',
    title: 'Chi tiết bài viết',
    isPublic: true,
    layout: 'public-full',
    element: preview('HealthArticlesPage', <HealthArticlesPage />),
  },

  // Bệnh nhân (cần đăng nhập, vai trò PATIENT) — khung 1200 px căn giữa
  // Lưu ý Q11: P17 (Hóa đơn, SE-62) chỉ là hộp thoại modal M2 mở từ P9 và P10, không có route riêng.
  {
    code: 'P2',
    ticket: 'SE-32', // SE-32 (P2 – Giao diện)
    path: '/ho-so',
    title: 'Hồ sơ bệnh nhân',
    isPublic: false,
    roles: ['PATIENT'],
    layout: 'patient',
    element: preview('PatientProfilePage', <PatientProfilePage />),
  },
  {
    code: 'P5a',
    ticket: 'SE-36', // SE-36, SE-40 (P5/P7 – Giao diện)
    path: '/dat-lich/chuyen-khoa',
    title: 'Đặt lịch khám',
    isPublic: true,
    layout: 'public-full',
    element: preview('BookingFormPage', <BookingFormPage />),
  },
  {
    code: 'P4/P5b',
    ticket: 'SE-36', // SE-36, SE-34, SE-40 (P4/P5/P7 – Giao diện)
    path: '/dat-lich/bac-si',
    title: 'Đặt lịch khám',
    isPublic: true,
    layout: 'public-full',
    element: preview('BookingFormPage', <BookingFormPage />),
  },
  {
    code: 'P6/P7',
    ticket: 'SE-38', // SE-38, SE-40 (P6/P7 – Giao diện)
    path: '/dat-lich/xac-nhan',
    title: 'Xác nhận thông tin khám',
    isPublic: false,
    roles: ['PATIENT'],
    layout: 'patient',
    element: <BookingConfirmPage />,
  },
  {
    code: 'P8',
    ticket: 'SE-42', // SE-42, SE-54 (P8/P11 – Giao diện)
    path: '/dat-lich/thanh-toan/:id',
    title: 'Thanh toán tiền khám',
    isPublic: false,
    roles: ['PATIENT'],
    layout: 'patient',
    element: <BookingPaymentPage />,
  },
  {
    code: 'P9',
    ticket: 'SE-44', // SE-44, SE-56, SE-62 (P9/P12/P17 – Giao diện)
    path: '/phieu-kham/:id',
    title: 'Phiếu khám điện tử',
    isPublic: false,
    roles: ['PATIENT'],
    layout: 'patient',
    element: <BookingTicketPage />,
  },
  {
    code: 'P9-prep',
    ticket: 'SE-44',
    path: '/phieu-kham/:id/chuan-bi',
    title: 'Chuẩn bị trước buổi khám',
    isPublic: false,
    roles: ['PATIENT'],
    layout: 'patient',
    element: preview('BookingPreparationPage', <BookingPreparationPage />),
  },
  {
    code: 'PatientOverview',
    ticket: '',
    path: '/tong-quan',
    title: 'Tổng quan',
    isPublic: false,
    roles: ['PATIENT'],
    layout: 'patient',
    element: preview('PatientOverview', <PatientOverview />),
  },
  {
    code: 'P10/P11',
    ticket: 'SE-52', // SE-52, SE-54, SE-62 (P10/P11/P17 – Giao diện)
    path: '/lich-hen',
    title: 'Lịch hẹn',
    isPublic: false,
    roles: ['PATIENT'],
    layout: 'patient',
    element: preview('PatientAppointmentsPage', <PatientAppointmentsPage />),
  },
  {
    code: 'P12/P15',
    ticket: 'SE-75', // SE-75, SE-60, SE-56 (P12/P15 – Giao diện)
    path: '/thong-bao',
    title: 'Thông báo',
    isPublic: false,
    roles: ['PATIENT'],
    layout: 'patient',
    element: preview('PatientNotificationsPage', <PatientNotificationsPage />),
  },
  {
    code: 'P13',
    ticket: 'SE-58', // SE-58 (P13 – Giao diện)
    path: '/ket-qua-kham',
    title: 'Kết quả khám',
    isPublic: false,
    roles: ['PATIENT'],
    layout: 'patient',
    element: preview('PatientResultsPage', <PatientResultsPage />),
  },

  {
    code: 'D1',
    ticket: 'SE-46', // SE-46 (D1 – Giao diện)
    path: '/bac-si/ho-so',
    title: 'Hồ sơ bác sĩ',
    isPublic: false,
    roles: ['DOCTOR'],
    layout: 'doctor',
    element: preview('DoctorProfilePage', <DoctorProfilePage />),
  },
  {
    code: 'D2',
    ticket: 'SE-48', // SE-48 (D2 – Giao diện)
    path: '/bac-si/lich-lam-viec',
    title: 'Lịch làm việc',
    isPublic: false,
    roles: ['DOCTOR'],
    layout: 'doctor',
    element: preview('DoctorSchedulePage', <DoctorSchedulePage />),
  },
  {
    code: 'D3/D4',
    ticket: 'SE-50', // SE-50, SE-66 (D3/D4 – Giao diện; hỗ trợ query ?date=YYYY-MM-DD từ D2 theo Q4)
    path: '/bac-si/lich-hen',
    title: 'Lịch hẹn hôm nay',
    isPublic: false,
    roles: ['DOCTOR'],
    layout: 'doctor',
    element: preview('DoctorDayPage', <PlaceholderPage code="D3/D4" title="Lịch hẹn hôm nay" />),
  },
  {
    code: 'D5',
    ticket: 'SE-68', // SE-68 (D5 – Giao diện)
    path: '/bac-si/nhap-ket-qua/:id',
    title: 'Nhập kết quả khám',
    isPublic: false,
    roles: ['DOCTOR'],
    layout: 'doctor',
    element: preview(
      'DoctorExamResultPage',
      <PlaceholderPage code="D5" title="Nhập kết quả khám" />,
    ),
  },
  {
    code: 'D5b',
    ticket: 'SE-82', // SE-82 (D5b – Giao diện)
    path: '/bac-si/don-thuoc',
    title: 'Đơn thuốc đã kê',
    isPublic: false,
    roles: ['DOCTOR'],
    layout: 'doctor',
    element: preview(
      'DoctorPrescriptionsPage',
      <PlaceholderPage code="D5b" title="Đơn thuốc đã kê" />,
    ),
  },
  {
    code: 'D5c',
    ticket: 'SE-84', // SE-84 (D5c – Giao diện)
    path: '/bac-si/can-lam-sang',
    title: 'Kết quả cận lâm sàng',
    isPublic: false,
    roles: ['DOCTOR'],
    layout: 'doctor',
    element: preview('DoctorLabResultsPage', <DoctorLabResultsPage />),
  },
  {
    code: 'D6a',
    ticket: 'SE-80', // SE-80 (D6a – Giao diện; hỗ trợ query ?q= từ thanh tìm kiếm trên cùng)
    path: '/bac-si/benh-nhan',
    title: 'Danh sách bệnh nhân',
    isPublic: false,
    roles: ['DOCTOR'],
    layout: 'doctor',
    element: preview(
      'DoctorPatientsPage',
      <PlaceholderPage code="D6a" title="Danh sách bệnh nhân" />,
    ),
  },
  {
    code: 'D6',
    ticket: 'SE-70', // SE-70 (D6 – Giao diện)
    path: '/bac-si/benh-nhan/:patientId',
    title: 'Hồ sơ bệnh nhân',
    isPublic: false,
    roles: ['DOCTOR'],
    layout: 'doctor',
    element: preview('DoctorPatientRecordPage', <DoctorPatientRecordPage />),
  },

  // Quản trị (cần đăng nhập, vai trò ADMIN). Tiêu đề hiện ở thanh trên cùng của AdminLayout.
  ...(UI_PREVIEW
    ? [
        {
          code: 'MR-preview',
          ticket: '',
          path: '/bac-si/hieu-chinh',
          title: 'Yêu cầu hiệu chỉnh (UI preview)',
          isPublic: false,
          roles: ['DOCTOR'] as Role[],
          layout: 'doctor' as const,
          element: preview('DoctorAmendmentsPage', null),
        },
      ]
    : []),
  {
    code: 'A1',
    ticket: 'SE-100', // SE-100 (A1 – Giao diện)
    path: '/admin',
    title: 'Tổng quan',
    isPublic: false,
    roles: ['ADMIN'],
    layout: 'admin',
    element: preview('AdminOverviewPage', <AdminDashboardPage />),
  },
  {
    code: 'A2',
    ticket: 'SE-102', // SE-102 (A2 – Giao diện)
    path: '/admin/lich-dat-kham',
    title: 'Lịch đặt khám',
    isPublic: false,
    roles: ['ADMIN'],
    layout: 'admin',
    element: preview('AdminAppointmentsPage', <AdminAppointmentsPage />),
  },
  {
    code: 'A3',
    ticket: 'SE-104', // SE-104 (A3 – Giao diện)
    path: '/admin/benh-nhan',
    title: 'Bệnh nhân',
    isPublic: false,
    roles: ['ADMIN'],
    layout: 'admin',
    element: preview('AdminPatientsPage', <AdminPatientsPage />),
  },
  {
    code: 'A4',
    ticket: 'SE-106', // SE-106 (A4 – Giao diện)
    path: '/admin/chuyen-khoa',
    title: 'Chuyên khoa',
    isPublic: false,
    roles: ['ADMIN'],
    layout: 'admin',
    element: preview('AdminSpecialtiesPage', <AdminSpecialtiesPage />),
  },
  {
    code: 'A5',
    ticket: 'SE-108', // SE-108 (A5 – Giao diện)
    path: '/admin/bac-si',
    title: 'Bác sĩ',
    isPublic: false,
    roles: ['ADMIN'],
    layout: 'admin',
    element: preview('AdminDoctorsPage', <AdminDoctorsPage />),
  },
  {
    code: 'A6',
    ticket: 'SE-110', // SE-110 (A6 – Giao diện)
    path: '/admin/thanh-toan',
    title: 'Thanh toán',
    isPublic: false,
    roles: ['ADMIN'],
    layout: 'admin',
    element: preview('AdminPaymentsPage', <AdminPaymentsPage />),
  },
  {
    code: 'A7',
    ticket: 'SE-112', // SE-112 (A7 – Giao diện)
    path: '/admin/nhat-ky',
    title: 'Nhật ký hoạt động',
    isPublic: false,
    roles: ['ADMIN'],
    layout: 'admin',
    element: preview('AdminAuditLogsPage', <AdminAuditLogsPage />),
  },

  ...(UI_PREVIEW
    ? [
        {
          code: 'MR11',
          ticket: '',
          path: '/admin/bai-viet',
          title: 'Quản lý bài viết',
          isPublic: false,
          roles: ['ADMIN'] as Role[],
          layout: 'admin' as const,
          element: preview('AdminArticlesPage', null),
        },
      ]
    : []),
];

export function RouteGuard({
  isPublic,
  roles,
  children,
}: {
  isPublic: boolean;
  roles?: Role[];
  children: ReactNode;
}) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isPublic) {
    return <>{children}</>;
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[240px] items-center justify-center text-body-14 text-ink-secondary">
        Đang tải...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/dang-nhap" state={{ from: location }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to={homePathFor(user.role)} replace />;
  }

  return <>{children}</>;
}
