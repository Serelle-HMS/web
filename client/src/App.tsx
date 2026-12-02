import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './components';
import { AuthProvider } from './contexts/AuthContext';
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

const publicAndPatientRoutes = APP_ROUTES.filter((r) => r.layout === 'public-or-patient');
const doctorRoutes = APP_ROUTES.filter((r) => r.layout === 'doctor');

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<PublicOrPatientLayout />}>
                {publicAndPatientRoutes.map((route) => (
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

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
