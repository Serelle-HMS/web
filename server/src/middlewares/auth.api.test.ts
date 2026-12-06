import cookieParser from 'cookie-parser';
import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { prisma } from '../lib/prisma.js';
import { authCookie, expectApiError } from '../test/api.js';
import { createDoctor, createPatient } from '../test/factories.js';
import { requireAuth, requireRole } from './auth.js';
import { errorHandler } from './errorHandler.js';

function createTestApp() {
  const testApp = express();
  testApp.use(cookieParser());
  testApp.get('/chi-bac-si', requireAuth, requireRole('DOCTOR'), (req, res) => {
    res.status(200).json({ userId: req.user!.id });
  });
  testApp.use(errorHandler);
  return testApp;
}

describe('server/src/middlewares/auth.ts — requireAuth và requireRole', () => {
  it('cho phép bác sĩ truy cập route chỉ dành cho DOCTOR (200)', async () => {
    const { user } = await createDoctor();
    const res = await request(createTestApp()).get('/chi-bac-si').set('Cookie', authCookie(user));

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ userId: user.id });
  });

  it('từ chối bệnh nhân với 403 FORBIDDEN', async () => {
    const { user } = await createPatient();
    const res = await request(createTestApp()).get('/chi-bac-si').set('Cookie', authCookie(user));

    expectApiError(res, 403, 'FORBIDDEN');
  });

  it('trả 401 UNAUTHENTICATED khi token thuộc về tài khoản đã bị xóa khỏi database', async () => {
    const { user } = await createDoctor();
    const cookie = authCookie(user);
    await prisma.user.delete({ where: { id: user.id } });

    const res = await request(createTestApp()).get('/chi-bac-si').set('Cookie', cookie);

    expectApiError(res, 401, 'UNAUTHENTICATED');
  });
});
