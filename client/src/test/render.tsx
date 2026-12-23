import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import type { User } from '../api/types';
import { ToastProvider } from '../components';
import { AuthProvider } from '../contexts/AuthContext';
import { apiError, mockApi, type MockApiRoutes } from './mockApi';

export interface RenderWithProvidersOptions {
  route?: string;
  path?: string;
  state?: unknown;
  authUser?: User | null;
  api?: MockApiRoutes;
}

function LocationDisplay() {
  const location = useLocation();
  return (
    <>
      <div data-testid="location">{location.pathname}</div>
      <div data-testid="location-search">{location.search}</div>
    </>
  );
}

export function renderWithProviders(ui: ReactElement, options: RenderWithProvidersOptions = {}) {
  const { route = '/', path, state, authUser = null, api = {} } = options;
  const resolvedPath = path ?? route.split('?')[0];

  const fetchMock = mockApi({
    'GET /api/auth/me': authUser
      ? { status: 200, body: { user: authUser } }
      : apiError(401, 'UNAUTHENTICATED'),
    ...api,
  });

  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  const result = render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter
            initialEntries={[
              {
                pathname: route.split('?')[0],
                search: route.includes('?') ? `?${route.split('?').slice(1).join('?')}` : '',
                state,
              },
            ]}
          >
            <Routes>
              <Route path={resolvedPath} element={ui} />
              <Route path="*" element={<LocationDisplay />} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>,
  );

  return {
    ...result,
    user: userEvent.setup(),
    fetchMock,
    queryClient,
  };
}
