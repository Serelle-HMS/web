import type { Role } from '@prisma/client';
import request from 'supertest';
import { expect } from 'vitest';
import app from '../app.js';
import { AUTH_COOKIE_NAME, signAuthToken } from '../lib/auth.js';
import type { ErrorCode } from '../lib/errors.js';

export function api() {
  return request(app);
}

export function authCookie(user: { id: number; role: Role }): string {
  const token = signAuthToken({ userId: user.id, role: user.role });
  return `${AUTH_COOKIE_NAME}=${token}`;
}

export function apiAs(user: { id: number; role: Role }) {
  const cookie = authCookie(user);
  return {
    get: (url: string) => request(app).get(url).set('Cookie', cookie),
    post: (url: string) => request(app).post(url).set('Cookie', cookie),
    put: (url: string) => request(app).put(url).set('Cookie', cookie),
    patch: (url: string) => request(app).patch(url).set('Cookie', cookie),
    delete: (url: string) => request(app).delete(url).set('Cookie', cookie),
  };
}

export function expectApiError(
  res: { status: number; body: unknown },
  status: number,
  code: ErrorCode,
  fields?: string[],
): void {
  expect(res.status).toBe(status);
  expect(res.body).toMatchObject({
    error: {
      code,
      message: expect.any(String),
    },
  });

  const body = res.body as {
    error: {
      code: ErrorCode;
      message: string;
      fields?: Record<string, string>;
    };
  };
  expect(body.error.message.length).toBeGreaterThan(0);

  if (fields) {
    expect(body.error.fields).toBeDefined();
    expect(Object.keys(body.error.fields ?? {}).sort()).toEqual([...fields].sort());
    for (const key of fields) {
      expect(body.error.fields?.[key]).toEqual(expect.any(String));
    }
  }
}
