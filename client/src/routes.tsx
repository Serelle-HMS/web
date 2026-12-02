import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import type { Role } from './api/client';
import { useAuth } from './contexts/AuthContext';
import { LoginPage } from './pages/LoginPage';
import { PlaceholderPage } from './pages/PlaceholderPage';

export interface AppRouteConfig {
  code: string;
  path: string;
  title: string;
  isPublic: boolean;
  roles?: Role[];
  layout: 'public-or-patient' | 'doctor';
  element: ReactNode;
}

export const APP_ROUTES: AppRouteConfig[] = [
  // Công khai (Khách và Đã đăng nhập)
  {
    code: 'P0',
    path: '/',
    title: 'Trang chủ',
    isPublic: true,
    layout: 'public-or-patient',
    element: <PlaceholderPage code="P0" title="Trang chủ" />,
  },
  {
    code: 'P0b',
    path: '/huong-dan-dat-lich',
    title: 'Hướng dẫn đặt lịch',
    isPublic: true,
    layout: 'public-or-patient',
    element: <PlaceholderPage code="P0b" title="Hướng dẫn đặt lịch" />,
  },
  {
    code: 'P1',
    path: '/dang-nhap',
    title: 'Đăng nhập',
    isPublic: true,
    layout: 'public-or-patient',
    element: <LoginPage />,
  },
  {
    code: 'P1a',
    path: '/dang-ky',
    title: 'Đăng ký tài khoản',
    isPublic: true,
    layout: 'public-or-patient',
    element: <PlaceholderPage code="P1a" title="Đăng ký tài khoản" />,
  },
  {
    code: 'P1b',
    path: '/quen-mat-khau',
    title: 'Quên mật khẩu',
    isPublic: true,
    layout: 'public-or-patient',
    element: <PlaceholderPage code="P1b" title="Quên mật khẩu" />,
  },
  {
    code: 'P18',
    path: '/bai-viet',
    title: 'Bài viết sức khỏe',
    isPublic: true,
    layout: 'public-or-patient',
    element: <PlaceholderPage code="P18" title="Bài viết sức khỏe" />,
  },
  {
    code: 'P18',
    path: '/bai-viet/:slug',
    title: 'Chi tiết bài viết',
    isPublic: true,
    layout: 'public-or-patient',
    element: <PlaceholderPage code="P18" title="Chi tiết bài viết" />,
  },

  // Bệnh nhân (cần đăng nhập, vai trò PATIENT)
  {
    code: 'P2',
    path: '/ho-so',
    title: 'Hồ sơ bệnh nhân',
    isPublic: false,
    roles: ['PATIENT'],
    layout: 'public-or-patient',
    element: <PlaceholderPage code="P2" title="Hồ sơ bệnh nhân" />,
  },
  {
    code: 'P5a',
    path: '/dat-lich/chuyen-khoa',
    title: 'Chọn chuyên khoa',
    isPublic: false,
    roles: ['PATIENT'],
    layout: 'public-or-patient',
    element: <PlaceholderPage code="P5a" title="Chọn chuyên khoa" />,
  },
  {
    code: 'P4/P5b',
    path: '/dat-lich/bac-si',
    title: 'Chọn bác sĩ và giờ khám',
    isPublic: false,
    roles: ['PATIENT'],
    layout: 'public-or-patient',
    element: <PlaceholderPage code="P4/P5b" title="Chọn bác sĩ và giờ khám" />,
  },
  {
    code: 'P6/P7',
    path: '/dat-lich/xac-nhan',
    title: 'Xác nhận đặt khám',
    isPublic: false,
    roles: ['PATIENT'],
    layout: 'public-or-patient',
    element: <PlaceholderPage code="P6/P7" title="Xác nhận đặt khám" />,
  },
  {
    code: 'P8',
    path: '/dat-lich/thanh-toan/:id',
    title: 'Thanh toán tiền khám',
    isPublic: false,
    roles: ['PATIENT'],
    layout: 'public-or-patient',
    element: <PlaceholderPage code="P8" title="Thanh toán tiền khám" />,
  },
  {
    code: 'P9',
    path: '/phieu-kham/:id',
    title: 'Phiếu khám điện tử',
    isPublic: false,
    roles: ['PATIENT'],
    layout: 'public-or-patient',
    element: <PlaceholderPage code="P9" title="Phiếu khám điện tử" />,
  },
  {
    code: 'P10/P11',
    path: '/lich-hen',
    title: 'Lịch hẹn',
    isPublic: false,
    roles: ['PATIENT'],
    layout: 'public-or-patient',
    element: <PlaceholderPage code="P10/P11" title="Lịch hẹn" />,
  },
  {
    code: 'P12/P15',
    path: '/thong-bao',
    title: 'Thông báo và nhắc uống thuốc',
    isPublic: false,
    roles: ['PATIENT'],
    layout: 'public-or-patient',
    element: <PlaceholderPage code="P12/P15" title="Thông báo và nhắc uống thuốc" />,
  },
  {
    code: 'P13',
    path: '/ket-qua-kham',
    title: 'Kết quả khám',
    isPublic: false,
    roles: ['PATIENT'],
    layout: 'public-or-patient',
    element: <PlaceholderPage code="P13" title="Kết quả khám" />,
  },
  {
    code: 'P17',
    path: '/hoa-don/:id',
    title: 'Hóa đơn GTGT',
    isPublic: false,
    roles: ['PATIENT'],
    layout: 'public-or-patient',
    element: <PlaceholderPage code="P17" title="Hóa đơn GTGT" />,
  },

  // Bác sĩ (cần đăng nhập, vai trò DOCTOR)
  {
    code: 'D1',
    path: '/bac-si/ho-so',
    title: 'Hồ sơ bác sĩ',
    isPublic: false,
    roles: ['DOCTOR'],
    layout: 'doctor',
    element: <PlaceholderPage code="D1" title="Hồ sơ bác sĩ" />,
  },
  {
    code: 'D2',
    path: '/bac-si/lich-lam-viec',
    title: 'Lịch làm việc',
    isPublic: false,
    roles: ['DOCTOR'],
    layout: 'doctor',
    element: <PlaceholderPage code="D2" title="Lịch làm việc" />,
  },
  {
    code: 'D3/D4',
    path: '/bac-si/lich-hen',
    title: 'Lịch hẹn hôm nay',
    isPublic: false,
    roles: ['DOCTOR'],
    layout: 'doctor',
    element: <PlaceholderPage code="D3/D4" title="Lịch hẹn hôm nay" />,
  },
  {
    code: 'D5',
    path: '/bac-si/nhap-ket-qua/:id',
    title: 'Nhập kết quả khám',
    isPublic: false,
    roles: ['DOCTOR'],
    layout: 'doctor',
    element: <PlaceholderPage code="D5" title="Nhập kết quả khám" />,
  },
  {
    code: 'D5b',
    path: '/bac-si/don-thuoc',
    title: 'Đơn thuốc đã kê',
    isPublic: false,
    roles: ['DOCTOR'],
    layout: 'doctor',
    element: <PlaceholderPage code="D5b" title="Đơn thuốc đã kê" />,
  },
  {
    code: 'D5c',
    path: '/bac-si/can-lam-sang',
    title: 'Kết quả cận lâm sàng',
    isPublic: false,
    roles: ['DOCTOR'],
    layout: 'doctor',
    element: <PlaceholderPage code="D5c" title="Kết quả cận lâm sàng" />,
  },
  {
    code: 'D6a',
    path: '/bac-si/benh-nhan',
    title: 'Danh sách bệnh nhân',
    isPublic: false,
    roles: ['DOCTOR'],
    layout: 'doctor',
    element: <PlaceholderPage code="D6a" title="Danh sách bệnh nhân" />,
  },
  {
    code: 'D6',
    path: '/bac-si/benh-nhan/:patientId',
    title: 'Hồ sơ bệnh nhân',
    isPublic: false,
    roles: ['DOCTOR'],
    layout: 'doctor',
    element: <PlaceholderPage code="D6" title="Hồ sơ bệnh nhân" />,
  },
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
      <div className="flex min-h-[240px] items-center justify-center text-[14px] text-ink-secondary">
        Đang tải...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/dang-nhap" state={{ from: location }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    const fallback = user.role === 'DOCTOR' ? '/bac-si/lich-hen' : '/dat-lich/chuyen-khoa';
    return <Navigate to={fallback} replace />;
  }

  return <>{children}</>;
}
