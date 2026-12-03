import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, type ReactNode, useCallback, useContext } from 'react';
import { ApiError, authApi, type AuthUser } from '../api/client';

// Hằng số khóa cache đặt cùng AuthProvider để tránh phụ thuộc vòng giữa các module xác thực.
// eslint-disable-next-line react-refresh/only-export-components
export const AUTH_QUERY_KEY = ['auth', 'me'] as const;

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  setUser: (user: AuthUser | null) => void;
  clearSession: () => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  const { data: user = null, isLoading } = useQuery<AuthUser | null>({
    queryKey: AUTH_QUERY_KEY,
    queryFn: async () => {
      try {
        const res = await authApi.me();
        return res.user;
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          return null;
        }
        throw err;
      }
    },
    retry: false,
    staleTime: 60_000,
  });

  const setUser = useCallback(
    (nextUser: AuthUser | null) => {
      queryClient.setQueryData(AUTH_QUERY_KEY, nextUser);
    },
    [queryClient],
  );

  const clearSession = useCallback(() => {
    queryClient.setQueryData(AUTH_QUERY_KEY, null);
    queryClient.removeQueries({
      predicate: (query) => query.queryKey[0] !== 'auth',
    });
  }, [queryClient]);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      // Đặt lại cache sau khi API đăng xuất hoàn tất để tránh ngắt request (ERR_ABORTED)
      // và không xóa khóa ['auth', 'me'] khiến useQuery gọi lại /api/auth/me ngay lập tức.
      clearSession();
    }
  }, [clearSession]);

  return (
    <AuthContext.Provider value={{ user, isLoading, setUser, clearSession, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// Hook useAuth đặt cùng AuthProvider vì chia sẻ cùng AuthContext nội bộ.
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth phải được gọi bên trong AuthProvider');
  }
  return ctx;
}
