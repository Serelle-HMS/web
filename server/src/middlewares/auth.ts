import type { Role } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import { AUTH_COOKIE_NAME, verifyAuthToken } from '../lib/auth.js';
import { AppError } from '../lib/errors.js';
import { prisma } from '../lib/prisma.js';

export interface AuthUser {
  id: number;
  email: string;
  role: Role;
  fullName: string | null;
  avatarUrl: string | null;
  hasProfile: boolean;
  patientId: number | null;
  doctorId: number | null;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const token = req.cookies?.[AUTH_COOKIE_NAME] as string | undefined;
  if (!token) {
    next(new AppError('UNAUTHENTICATED'));
    return;
  }

  let payload;
  try {
    payload = verifyAuthToken(token);
  } catch {
    next(new AppError('UNAUTHENTICATED'));
    return;
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    include: {
      patient: { select: { id: true, fullName: true } },
      doctor: { select: { id: true, fullName: true, avatarUrl: true } },
    },
  });

  if (!user) {
    next(new AppError('UNAUTHENTICATED'));
    return;
  }

  req.user = {
    id: user.id,
    email: user.email,
    role: user.role,
    fullName:
      user.role === 'DOCTOR' ? (user.doctor?.fullName ?? null) : (user.patient?.fullName ?? null),
    avatarUrl: user.role === 'DOCTOR' ? (user.doctor?.avatarUrl ?? null) : null,
    hasProfile: user.role === 'DOCTOR' ? true : Boolean(user.patient),
    patientId: user.patient?.id ?? null,
    doctorId: user.doctor?.id ?? null,
  };

  next();
}

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError('UNAUTHENTICATED'));
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(new AppError('FORBIDDEN'));
      return;
    }
    next();
  };
}
