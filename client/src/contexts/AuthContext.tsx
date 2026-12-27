import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, type ReactNode, useCallback, useContext, useState } from 'react';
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
  /** Tài khoản vừa bị khóa trong lúc đang dùng: P1 hiện lý do dưới ô mật khẩu. */
  accountLocked: boolean;
  setAccountLocked: (locked: boolean) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  // Giữ ở đây thay vì trong state của router, vì RouteGuard có thể chuyển về P1 cùng lúc
  // và ghi đè state đó.
  const [accountLocked, setAccountLocked] = useState(false);

  const { data: user = null, isLoading } = useQuery<AuthUser | null>({
    queryKey: AUTH_QUERY_KEY,
    queryFn: async () => {
      try {
        const res = await authApi.me();
        return res.user;
      } catch (err) {
        // Tài khoản bị khóa cũng coi như chưa đăng nhập; App chuyển về P1 và hiện lý do.
        if (err instanceof ApiError && (err.status === 401 || err.code === 'ACCOUNT_LOCKED')) {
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
      // Vào được tài khoản (đăng nhập hoặc đăng ký) thì bỏ câu báo khóa của phiên trước.
      if (nextUser) setAccountLocked(false);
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
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        setUser,
        clearSession,
        logout,
        accountLocked,
        setAccountLocked,
      }}
    >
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
