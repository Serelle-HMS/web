import { Outlet, useLocation } from 'react-router-dom';
import { AdminSidebar } from '../components/PreviewAdminSidebar';
import './DoctorLayout.css';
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

export default function PreviewAdminLayout() {
  const { pathname } = useLocation();
  const topbarTitle = getAdminTopbarTitle(pathname);

  return (
    <div className="doctor-workspace preview-admin">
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
