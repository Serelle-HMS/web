import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { setOnAccountLocked, setOnUnauthorized } from './api/client';
import { ToastProvider, useToast } from './components';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { AdminLayout } from './pages/AdminLayout';
import { AuthLayout } from './pages/AuthLayout';
import { DoctorLayout, PublicOrPatientLayout } from './pages/Layouts';
import { APP_ROUTES, RouteGuard } from './routes';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

const publicFullRoutes = APP_ROUTES.filter((r) => r.layout === 'public-full');
const authRoutes = APP_ROUTES.filter((r) => r.layout === 'auth');
const patientRoutes = APP_ROUTES.filter((r) => r.layout === 'patient');
const doctorRoutes = APP_ROUTES.filter((r) => r.layout === 'doctor');
const adminRoutes = APP_ROUTES.filter((r) => r.layout === 'admin');

function UnauthorizedSessionBridge() {
  const { user, clearSession, setAccountLocked } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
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
      navigate('/dang-nhap', { replace: true });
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

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <UnauthorizedSessionBridge />
            <Routes>
              <Route element={<PublicOrPatientLayout fullBleed showFooter />}>
                {publicFullRoutes.map((route) => (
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

              <Route element={<AuthLayout />}>
                {authRoutes.map((route) => (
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

              <Route element={<PublicOrPatientLayout fullBleed={false} showFooter={false} />}>
                {patientRoutes.map((route) => (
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
                    element={route.element}
                  />
                ))}
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
