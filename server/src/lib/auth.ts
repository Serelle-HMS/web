import type { Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import type { Response } from 'express';
import jwt from 'jsonwebtoken';

export const AUTH_COOKIE_NAME = 'serelle_token';
export const AUTH_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const BCRYPT_ROUNDS = 10;

export interface JwtPayload {
  userId: number;
  role: Role;
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is required');
  }
  return secret;
}

const ADMIN_DISPLAY_NAME = 'Quản trị viên';

/** Tên, ảnh và hasProfile trả về cho giao diện, dùng chung cho đăng nhập và /api/auth/me. */
export function userIdentity(user: {
  role: Role;
  patient?: { fullName: string } | null;
  doctor?: { fullName: string; avatarUrl: string | null } | null;
}): { fullName: string | null; avatarUrl: string | null; hasProfile: boolean } {
  // Mục 5.37: quản trị viên không có hồ sơ riêng.
  if (user.role === 'ADMIN') {
    return { fullName: ADMIN_DISPLAY_NAME, avatarUrl: null, hasProfile: true };
  }
  if (user.role === 'DOCTOR') {
    return {
      fullName: user.doctor?.fullName ?? null,
      avatarUrl: user.doctor?.avatarUrl ?? null,
      hasProfile: true,
    };
  }
  return { fullName: user.patient?.fullName ?? null, avatarUrl: null, hasProfile: !!user.patient };
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export async function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}

export function signAuthToken(payload: JwtPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '7d' });
}

export function verifyAuthToken(token: string): JwtPayload {
  return jwt.verify(token, getJwtSecret()) as JwtPayload;
}

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: AUTH_COOKIE_MAX_AGE_MS,
    path: '/',
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  });
}
