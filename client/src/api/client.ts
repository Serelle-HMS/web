import { UI_PREVIEW } from './uiPreview';
import { getErrorMessage } from '../lib/errorMessages';
import { isMockApiError, resolveMockResponse, USE_MOCKS } from './mocks';
import type { ErrorCode, Role, User } from './types';

export type { ErrorCode, Role, User };
export type AuthUser = User;

export interface ApiErrorPayload {
  error: {
    code: ErrorCode;
    message?: string;
    fields?: Record<string, string>;
  };
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: ErrorCode;
  public readonly fields?: Record<string, string>;

  constructor(status: number, code: ErrorCode, message?: string, fields?: Record<string, string>) {
    super(getErrorMessage(code, message));
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

type UnauthorizedListener = () => void;
let unauthorizedListener: UnauthorizedListener | null = null;

export function setOnUnauthorized(listener: UnauthorizedListener | null): void {
  unauthorizedListener = listener;
}

type AccountLockedListener = () => void;
let accountLockedListener: AccountLockedListener | null = null;

export function setOnAccountLocked(listener: AccountLockedListener | null): void {
  accountLockedListener = listener;
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  /** Bỏ qua thông báo phiên hết hạn toàn cục (dùng cho các request nền tùy chọn). */
  skipAuthRedirect?: boolean;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, headers, skipAuthRedirect = false, ...rest } = options;
  const method = (rest.method ?? 'GET').toUpperCase();

  // Explicit development-only preview, isolated from all live APIs, including auth and writes.
  if (UI_PREVIEW) {
    const { resolveUiPreviewResponse } = await import('./mocks/uiPreview.mock');
    try {
      return (await resolveUiPreviewResponse<T>(method, path, body)) as T;
    } catch (err) {
      if (isMockApiError(err)) {
        if (err.code === 'ACCOUNT_LOCKED' && path !== '/api/auth/login') accountLockedListener?.();
        throw new ApiError(err.status, err.code, err.message, err.fields);
      }
      throw err;
    }
  }
  if (USE_MOCKS) {
    try {
      const mocked = await resolveMockResponse<T>(method, path, body);
      if (mocked !== undefined) {
        return mocked;
      }
    } catch (err) {
      if (isMockApiError(err)) {
        throw new ApiError(err.status, err.code, err.message, err.fields);
      }
      throw err;
    }
  }

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  const response = await fetch(path, {
    credentials: 'include',
    ...rest,
    headers: {
      ...(!isFormData && body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
  });

  if (response.status === 204) {
    await response.arrayBuffer().catch(() => {});
    return undefined as T;
  }

  const contentType = response.headers.get('content-type') ?? '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const payload = data as ApiErrorPayload | null;
    const isAuthEndpoint = path.startsWith('/api/auth/');
    if (response.status === 401 && !isAuthEndpoint && !skipAuthRedirect && unauthorizedListener) {
      unauthorizedListener();
    }
    // Mục 5.38: tài khoản bị khóa thì mọi API đều trả ACCOUNT_LOCKED. API đăng nhập được bỏ qua
    // vì trang đăng nhập tự hiện lỗi dưới ô mật khẩu.
    if (payload?.error?.code === 'ACCOUNT_LOCKED' && path !== '/api/auth/login') {
      accountLockedListener?.();
    }

    if (payload?.error?.code) {
      throw new ApiError(
        response.status,
        payload.error.code,
        payload.error.message,
        payload.error.fields,
      );
    }
    throw new ApiError(
      response.status,
      'INTERNAL_ERROR',
      'Đã xảy ra lỗi kết nối máy chủ. Vui lòng thử lại.',
    );
  }

  return data as T;
}

export const api = {
  get: <T>(path: string, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: 'GET' }),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: 'POST', body }),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: 'PATCH', body }),
  delete: <T>(path: string, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: 'DELETE' }),
};

export const apiClient = api;

export const authApi = {
  me: () => api.get<{ user: User }>('/api/auth/me'),
  login: (payload: { email: string; password: string }) =>
    api.post<{ user: User }>('/api/auth/login', payload),
  register: (payload: { email: string; password: string }) =>
    api.post<{ user: User }>('/api/auth/register', payload),
  logout: () => api.post<void>('/api/auth/logout'),
  resetPassword: (payload: { email: string; newPassword: string }) =>
    api.post<{ message: string }>('/api/auth/reset-password', payload),
};
