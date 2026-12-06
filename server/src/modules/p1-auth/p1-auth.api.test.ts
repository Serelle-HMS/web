import { describe, expect, it } from 'vitest';
import { AUTH_COOKIE_NAME } from '../../lib/auth.js';
import { prisma } from '../../lib/prisma.js';
import { api, apiAs, expectApiError } from '../../test/api.js';
import {
  createDoctor,
  createPatient,
  createUserWithoutProfile,
  TEST_PASSWORD,
} from '../../test/factories.js';

function getSetCookies(res: { headers: Record<string, string | string[] | undefined> }): string[] {
  const header = res.headers['set-cookie'];
  if (!header) return [];
  return Array.isArray(header) ? header : [header];
}

describe('server/src/modules/p1-auth — API xác thực', () => {
  describe('POST /api/auth/register', () => {
    it('đăng ký bệnh nhân thành công, trả 201 và gắn cookie HttpOnly', async () => {
      const res = await api().post('/api/auth/register').send({
        email: 'moi@serelle.test',
        password: TEST_PASSWORD,
      });

      expect(res.status).toBe(201);
      expect(res.body.user).toMatchObject({
        email: 'moi@serelle.test',
        role: 'PATIENT',
        fullName: null,
        avatarUrl: null,
        hasProfile: false,
      });
      expect(res.body.user.id).toEqual(expect.any(Number));
      expect(res.body.user).not.toHaveProperty('passwordHash');

      const cookies = getSetCookies(res);
      const authCookieHeader = cookies.find((c) => c.startsWith(`${AUTH_COOKIE_NAME}=`));
      expect(authCookieHeader).toBeDefined();
      expect(authCookieHeader).toContain('HttpOnly');
    });

    it('chuẩn hóa email chữ hoa và khoảng trắng thừa về chữ thường', async () => {
      const res = await api().post('/api/auth/register').send({
        email: '  BenhNhan@Serelle.Test ',
        password: TEST_PASSWORD,
      });

      expect(res.status).toBe(201);
      expect(res.body.user.email).toBe('benhnhan@serelle.test');

      const saved = await prisma.user.findUnique({ where: { email: 'benhnhan@serelle.test' } });
      expect(saved).not.toBeNull();
    });

    it('trả 409 EMAIL_TAKEN khi email đã tồn tại', async () => {
      await createUserWithoutProfile({ email: 'trung@serelle.test' });

      const res = await api().post('/api/auth/register').send({
        email: 'trung@serelle.test',
        password: TEST_PASSWORD,
      });

      expectApiError(res, 409, 'EMAIL_TAKEN');
    });

    it('trả 400 VALIDATION_ERROR có fields.email khi email sai định dạng', async () => {
      const res = await api().post('/api/auth/register').send({
        email: 'khong-phai-email',
        password: TEST_PASSWORD,
      });

      expectApiError(res, 400, 'VALIDATION_ERROR', ['email']);
    });

    it('trả 400 VALIDATION_ERROR có fields.password khi mật khẩu dưới 6 ký tự', async () => {
      const res = await api().post('/api/auth/register').send({
        email: 'ngan@serelle.test',
        password: '12345',
      });

      expectApiError(res, 400, 'VALIDATION_ERROR', ['password']);
    });
  });

  describe('POST /api/auth/login', () => {
    it('bệnh nhân đăng nhập đúng mật khẩu trả 200, có cookie và thông tin hồ sơ', async () => {
      const { user, patient } = await createPatient({
        email: 'bn.dangnhap@serelle.test',
        fullName: 'Nguyễn Thị Hoa',
      });

      const res = await api().post('/api/auth/login').send({
        email: user.email,
        password: TEST_PASSWORD,
      });

      expect(res.status).toBe(200);
      expect(res.body.user).toEqual({
        id: user.id,
        email: user.email,
        role: 'PATIENT',
        fullName: patient.fullName,
        avatarUrl: null,
        hasProfile: true,
      });

      const cookies = getSetCookies(res);
      expect(cookies.some((c) => c.startsWith(`${AUTH_COOKIE_NAME}=`))).toBe(true);
    });

    it('bác sĩ đăng nhập đúng mật khẩu trả 200, lấy fullName và avatarUrl từ bảng Doctor', async () => {
      const { user, doctor } = await createDoctor({
        email: 'bs.dangnhap@serelle.test',
        fullName: 'Trần Văn Minh',
        avatarUrl: '/images/bs-minh.jpg',
      });

      const res = await api().post('/api/auth/login').send({
        email: user.email,
        password: TEST_PASSWORD,
      });

      expect(res.status).toBe(200);
      expect(res.body.user).toEqual({
        id: user.id,
        email: user.email,
        role: 'DOCTOR',
        fullName: doctor.fullName,
        avatarUrl: '/images/bs-minh.jpg',
        hasProfile: true,
      });
    });

    it('sai mật khẩu và email chưa đăng ký đều trả 401 INVALID_CREDENTIALS với cùng thông báo', async () => {
      const { user } = await createPatient({ email: 'bn.saimk@serelle.test' });

      const wrongPasswordRes = await api().post('/api/auth/login').send({
        email: user.email,
        password: 'sai-mat-khau',
      });
      const unknownEmailRes = await api().post('/api/auth/login').send({
        email: 'khongtontai@serelle.test',
        password: TEST_PASSWORD,
      });

      expectApiError(wrongPasswordRes, 401, 'INVALID_CREDENTIALS');
      expectApiError(unknownEmailRes, 401, 'INVALID_CREDENTIALS');
      expect(wrongPasswordRes.body.error.message).toBe('Email hoặc mật khẩu không đúng.');
      expect(unknownEmailRes.body.error.message).toBe(wrongPasswordRes.body.error.message);
    });
  });

  describe('Phiên đăng nhập (GET /api/auth/me và POST /api/auth/logout)', () => {
    it('GET /api/auth/me không có cookie trả 401 UNAUTHENTICATED', async () => {
      const res = await api().get('/api/auth/me');

      expectApiError(res, 401, 'UNAUTHENTICATED');
    });

    it('GET /api/auth/me với token sai chữ ký trả 401 UNAUTHENTICATED', async () => {
      const res = await api().get('/api/auth/me').set('Cookie', `${AUTH_COOKIE_NAME}=abc`);

      expectApiError(res, 401, 'UNAUTHENTICATED');
    });

    it('GET /api/auth/me với cookie hợp lệ trả 200 đúng 6 trường và không có passwordHash', async () => {
      const { user, patient } = await createPatient({
        email: 'bn.me@serelle.test',
        fullName: 'Lê Minh Anh',
      });

      const res = await apiAs(user).get('/api/auth/me');

      expect(res.status).toBe(200);
      expect(Object.keys(res.body.user).sort()).toEqual([
        'avatarUrl',
        'email',
        'fullName',
        'hasProfile',
        'id',
        'role',
      ]);
      expect(res.body.user).toEqual({
        id: user.id,
        email: user.email,
        role: 'PATIENT',
        fullName: patient.fullName,
        avatarUrl: null,
        hasProfile: true,
      });
      expect(res.body.user).not.toHaveProperty('passwordHash');
    });

    it('POST /api/auth/logout trả 204 và xóa cookie serelle_token với Expires ở quá khứ', async () => {
      const res = await api().post('/api/auth/logout');

      expect(res.status).toBe(204);
      const cookies = getSetCookies(res);
      const clearedCookie = cookies.find((c) => c.startsWith(`${AUTH_COOKIE_NAME}=;`));
      expect(clearedCookie).toBeDefined();

      const expiresMatch = clearedCookie?.match(/Expires=([^;]+)/i);
      expect(expiresMatch).not.toBeNull();
      expect(Date.parse(expiresMatch![1])).toBeLessThan(Date.now());
    });
  });

  describe('POST /api/auth/reset-password', () => {
    it('đặt lại mật khẩu bệnh nhân thành công, đăng nhập được bằng mật khẩu mới và từ chối mật khẩu cũ', async () => {
      const { user } = await createPatient({ email: 'bn.quenmk@serelle.test' });
      const newPassword = 'matkhaumoi123';

      const resetRes = await api().post('/api/auth/reset-password').send({
        email: user.email,
        newPassword,
      });

      expect(resetRes.status).toBe(200);

      const newLoginRes = await api().post('/api/auth/login').send({
        email: user.email,
        password: newPassword,
      });
      expect(newLoginRes.status).toBe(200);

      const oldLoginRes = await api().post('/api/auth/login').send({
        email: user.email,
        password: TEST_PASSWORD,
      });
      expectApiError(oldLoginRes, 401, 'INVALID_CREDENTIALS');
    });

    it('trả 404 NOT_FOUND khi đặt lại mật khẩu cho email của bác sĩ', async () => {
      const { user } = await createDoctor({ email: 'bs.quenmk@serelle.test' });

      const res = await api().post('/api/auth/reset-password').send({
        email: user.email,
        newPassword: 'matkhaumoi123',
      });

      expectApiError(res, 404, 'NOT_FOUND');
      expect(res.body.error.message).toBe('Email này chưa được đăng ký.');
    });

    it('trả 404 NOT_FOUND khi email chưa được đăng ký', async () => {
      const res = await api().post('/api/auth/reset-password').send({
        email: 'chuadangky@serelle.test',
        newPassword: 'matkhaumoi123',
      });

      expectApiError(res, 404, 'NOT_FOUND');
    });
  });
});
