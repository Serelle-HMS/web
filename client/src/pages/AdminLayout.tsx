import { Suspense, lazy } from 'react';
import { UI_PREVIEW } from '../api/uiPreview';
const PreviewAdminLayout = lazy(() => import('./PreviewAdminLayout'));
import { matchPath, Outlet, useLocation } from 'react-router-dom';
import { AdminSidebar } from '../components/admin/AdminSidebar';
import { APP_ROUTES } from '../routes';

/** Khung chung A1–A7: thanh bên, thanh trên cùng chỉ có tiêu đề trang và vùng nội dung. */
export function AdminLayout() {
  return UI_PREVIEW ? (
    <Suspense fallback={<p>Đang tải bản xem thử…</p>}>
      <PreviewAdminLayout />
    </Suspense>
  ) : (
    <StandardAdminLayout />
  );
}

function StandardAdminLayout() {
  const { pathname } = useLocation();
  const title = APP_ROUTES.find(
    (route) => route.layout === 'admin' && matchPath(route.path, pathname),
  )?.title;

  return (
    <div className="flex min-h-screen bg-admin-bg text-admin-body text-admin-text">
      <AdminSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[68px] shrink-0 items-center border-b border-admin-border-soft bg-admin-surface px-7">
          <h1 className="text-admin-page-title">{title}</h1>
        </header>
        <main className="flex flex-1 flex-col gap-3.5 px-[22px] py-[18px]">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
