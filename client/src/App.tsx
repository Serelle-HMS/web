import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import {
  BrowserRouter,
  Link,
  matchPath,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { setOnAccountLocked, setOnUnauthorized } from './api/client';
import { ToastProvider, useToast } from './components';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { AdminLayout, DoctorLayout, PublicOrPatientLayout } from './pages/Layouts';
import { APP_ROUTES, RouteGuard } from './routes';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

const siteRoutes = APP_ROUTES.filter(
  (route) => route.layout !== 'doctor' && route.layout !== 'admin',
);
const doctorRoutes = APP_ROUTES.filter((r) => r.layout === 'doctor');
const adminRoutes = APP_ROUTES.filter((r) => r.layout === 'admin');

function UnauthorizedSessionBridge() {
  const { user, clearSession, setAccountLocked } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const locationRef = useRef(location);
  useEffect(() => {
    locationRef.current = location;
  }, [location]);
  const userRef = useRef(user);
  const handlingRef = useRef(false);

  useEffect(() => {
    userRef.current = user;
    if (user) {
      handlingRef.current = false;
    }
  }, [user]);

  useEffect(() => {
    setOnUnauthorized(() => {
      if (handlingRef.current) return;
      handlingRef.current = true;
      const hadSession = Boolean(userRef.current);
      clearSession();
      if (hadSession) {
        showToast({
          tone: 'info',
          title: 'Phiên đăng nhập đã hết hạn',
          description: 'Vui lòng đăng nhập lại để tiếp tục.',
        });
      }
      navigate('/dang-nhap', { replace: true, state: { from: locationRef.current } });
    });

    return () => setOnUnauthorized(null);
  }, [clearSession, navigate, showToast]);

  useEffect(() => {
    setOnAccountLocked(() => {
      // Máy chủ xóa cookie khi phát hiện khóa, nên các request còn lại có thể trả 401:
      // đánh dấu đã xử lý để không hiện thêm thông báo hết phiên.
      handlingRef.current = true;
      setAccountLocked(true);
      clearSession();
      navigate('/dang-nhap', { replace: true });
    });

    return () => setOnAccountLocked(null);
  }, [clearSession, navigate, setAccountLocked]);

  return null;
}

function PageNavigation() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    const route = APP_ROUTES.find((item) => matchPath(item.path, pathname));
    document.title = (route?.title ?? 'Không tìm thấy trang') + ' · SERELLE';
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

function SiteLayout() {
  const { pathname } = useLocation();
  const auth = siteRoutes.some(
    (route) => route.layout === 'auth' && matchPath(route.path, pathname),
  );
  return <PublicOrPatientLayout auth={auth} />;
}

function NotFoundPage() {
  return (
    <section className="max-w-prose">
      <h1 className="site-title">Không tìm thấy trang</h1>
      <p className="my-5">Kiểm tra lại đường dẫn hoặc về trang chủ để tìm thông tin bạn cần.</p>
      <Link className="booking-button" to="/">
        Về trang chủ
      </Link>
    </section>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <UnauthorizedSessionBridge />
            <PageNavigation />
            <Routes>
              <Route element={<SiteLayout />}>
                {siteRoutes.map((route) => (
                  <Route
                    key={route.path}
                    path={route.path}
                    element={
                      <RouteGuard isPublic={route.isPublic} roles={route.roles}>
                        {route.element}
                      </RouteGuard>
                    }
                  />
                ))}
                <Route path="*" element={<NotFoundPage />} />
              </Route>

              <Route element={<DoctorLayout />}>
                {doctorRoutes.map((route) => (
                  <Route
                    key={`${route.code}-${route.path}`}
                    path={route.path}
                    element={
                      <RouteGuard isPublic={route.isPublic} roles={route.roles}>
                        {route.element}
                      </RouteGuard>
                    }
                  />
                ))}
              </Route>

              {/* Chặn vai trò ngay ở khung để người không phải quản trị không thấy thanh bên. */}
              <Route
                element={
                  <RouteGuard isPublic={false} roles={['ADMIN']}>
                    <AdminLayout />
                  </RouteGuard>
                }
              >
                {adminRoutes.map((route) => (
                  <Route
                    key={`${route.code}-${route.path}`}
                    path={route.path}
                    element={
                      <RouteGuard isPublic={route.isPublic} roles={route.roles}>
                        {route.element}
                      </RouteGuard>
                    }
                  />
                ))}
              </Route>
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
