export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'DATE_NOT_ALLOWED'
  | 'SLOT_PASSED'
  | 'FILE_INVALID'
  | 'UNAUTHENTICATED'
  | 'INVALID_CREDENTIALS'
  | 'FORBIDDEN'
  | 'PROFILE_REQUIRED'
  | 'NOT_FOUND'
  | 'EMAIL_TAKEN'
  | 'SLOT_FULL'
  | 'DUPLICATE_BOOKING'
  | 'NOT_PENDING_PAYMENT'
  | 'TOO_MANY_PENDING'
  | 'NOT_CANCELLABLE'
  | 'INTERNAL_ERROR';

export interface ApiErrorPayload {
  error: {
    code: ErrorCode;
    message: string;
    fields?: Record<string, string>;
  };
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: ErrorCode;
  public readonly fields?: Record<string, string>;

  constructor(status: number, code: ErrorCode, message: string, fields?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export type Role = 'PATIENT' | 'DOCTOR';

export interface AuthUser {
  id: number;
  email: string;
  role: Role;
  fullName: string | null;
  avatarUrl: string | null;
  hasProfile: boolean;
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, headers, ...rest } = options;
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
    return undefined as T;
  }

  const contentType = response.headers.get('content-type') ?? '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const payload = data as ApiErrorPayload | null;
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

export const authApi = {
  me: () => api.get<{ user: AuthUser }>('/api/auth/me'),
  login: (payload: { email: string; password: string }) =>
    api.post<{ user: AuthUser }>('/api/auth/login', payload),
  register: (payload: { email: string; password: string }) =>
    api.post<{ user: AuthUser }>('/api/auth/register', payload),
  logout: () => api.post<void>('/api/auth/logout'),
  resetPassword: (payload: { email: string; newPassword: string }) =>
    api.post<{ message: string }>('/api/auth/reset-password', payload),
};
