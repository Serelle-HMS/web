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

const login = (email: string, password = TEST_PASSWORD) =>
  api().post('/api/auth/login').send({ email, password });

const audit = () => prisma.auditLog.findMany({ orderBy: { id: 'asc' } });

const lock = (userId: number) =>
  prisma.user.update({ where: { id: userId }, data: { isActive: false } });

const createAdmin = () => createUserWithoutProfile({ role: 'ADMIN' });

describe('p1-auth · quản trị viên (mục 5.37)', () => {
  it('đăng nhập trả đúng vai trò, tên "Quản trị viên" và hasProfile = true', async () => {
    const { user } = await createAdmin();
    const expected = {
      user: {
        id: user.id,
        email: user.email,
        role: 'ADMIN',
        fullName: 'Quản trị viên',
        avatarUrl: null,
        hasProfile: true,
      },
    };

    const res = await login(user.email);
    expect(res.status).toBe(200);
    expect(res.body).toEqual(expected);

    const me = await apiAs(user).get('/api/auth/me');
    expect(me.body).toEqual(expected);
  });

  it.each([
    ['get', '/api/me/profile'],
    ['get', '/api/appointments'],
    ['post', '/api/appointments'],
    ['get', '/api/doctor/appointments'],
    ['get', '/api/doctors/1/slots?date=2026-12-08'],
  ] as const)('gọi API của bệnh nhân hoặc bác sĩ (%s %s) nhận FORBIDDEN', async (method, url) => {
    const { user } = await createAdmin();

    const res = await apiAs(user)[method](url);

    expectApiError(res, 403, 'FORBIDDEN');
  });
});

describe('p1-auth · khóa tài khoản (mục 5.38)', () => {
  it('đăng nhập đúng mật khẩu vào tài khoản bị khóa trả ACCOUNT_LOCKED, không đặt cookie', async () => {
    const { user } = await createPatient();
    await lock(user.id);

    const res = await login(user.email);

    expectApiError(res, 403, 'ACCOUNT_LOCKED');
    expect(res.body.error.message).toBe('Tài khoản đã bị khóa. Liên hệ phòng khám để được hỗ trợ.');
    expect(res.headers['set-cookie']).toBeUndefined();
    expect(await audit()).toEqual([]);
  });

  it('sai mật khẩu vẫn trả INVALID_CREDENTIALS dù tài khoản bị khóa', async () => {
    const { user } = await createPatient();
    await lock(user.id);

    const res = await login(user.email, 'sai-mat-khau');

    expectApiError(res, 401, 'INVALID_CREDENTIALS');
  });

  it('phiên đang mở bị chặn ở lần gọi kế tiếp và cookie bị xóa', async () => {
    const { user } = await createPatient();
    expect((await apiAs(user).get('/api/me/profile')).status).toBe(200);
    await lock(user.id);

    for (const url of ['/api/auth/me', '/api/me/profile']) {
      const res = await apiAs(user).get(url);

      expectApiError(res, 403, 'ACCOUNT_LOCKED');
      expect(String(res.headers['set-cookie'])).toContain(`${AUTH_COOKIE_NAME}=;`);
    }
  });

  it('mở khóa rồi thì đăng nhập lại được', async () => {
    const { user } = await createPatient();
    await lock(user.id);
    await prisma.user.update({ where: { id: user.id }, data: { isActive: true } });

    expect((await login(user.email)).status).toBe(200);
  });
});

describe('p1-auth · nhật ký đăng nhập (mục 5.45)', () => {
  it.each([
    ['bệnh nhân', async () => (await createPatient()).user],
    ['bác sĩ', async () => (await createDoctor()).user],
    ['quản trị viên', async () => (await createAdmin()).user],
  ])('%s đăng nhập thành công ghi đúng một dòng LOGIN', async (_name, create) => {
    const user = await create();

    await login(user.email);

    expect(await audit()).toMatchObject([
      { actorUserId: user.id, action: 'LOGIN', targetLabel: `Tài khoản ${user.email}` },
    ]);
  });

  it('đăng nhập thất bại không ghi nhật ký', async () => {
    const { user } = await createPatient();

    await login(user.email, 'sai-mat-khau');

    expect(await audit()).toEqual([]);
  });
});
