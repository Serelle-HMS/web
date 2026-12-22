import { describe, expect, it } from 'vitest';
import { prisma } from '../../lib/prisma.js';
import { api, apiAs, expectApiError } from '../../test/api.js';
import {
  createDoctor,
  createPatient,
  createUserWithoutProfile,
  TEST_PASSWORD,
} from '../../test/factories.js';
import { freezeTime } from '../../test/time.js';

const LIST = '/api/admin/patients';
const lockUrl = (userId: number | string) => `/api/admin/users/${userId}/lock`;

const createAdmin = async () => (await createUserWithoutProfile({ role: 'ADMIN' })).user;

const setUser = (id: number, data: { createdAt?: Date; isActive?: boolean }) =>
  prisma.user.update({ where: { id }, data });

const audit = () =>
  prisma.auditLog.findMany({
    orderBy: { id: 'asc' },
    select: { actorUserId: true, action: true, targetLabel: true },
  });

const emails = (body: { items: { email: string }[] }) => body.items.map((item) => item.email);

/** Bốn tài khoản bệnh nhân: hai đã khai hồ sơ, một bị khóa, một chưa khai hồ sơ. */
async function seedAccounts() {
  const hoa = await createPatient({
    email: 'hoa@serelle.test',
    fullName: 'Nguyễn Thị Hoa',
    patientCode: 'BN000001',
    dateOfBirth: '1995-04-12',
    phone: '0901234567',
  });
  const bao = await createPatient({
    email: 'bao.pham@serelle.test',
    fullName: 'Phạm Quốc Bảo',
    patientCode: 'BN000002',
  });
  const huy = await createPatient({
    email: 'huy@serelle.test',
    fullName: 'Hoàng Gia Huy',
    patientCode: 'BN000003',
  });
  const ngoc = await createUserWithoutProfile({ email: 'ngoc.tran@serelle.test' });

  await setUser(hoa.user.id, { createdAt: new Date('2026-01-05T03:00:00.000Z') });
  await setUser(bao.user.id, {
    createdAt: new Date('2026-01-06T03:00:00.000Z'),
    isActive: false,
  });
  await setUser(huy.user.id, { createdAt: new Date('2026-01-07T03:00:00.000Z') });
  await setUser(ngoc.user.id, { createdAt: new Date('2026-12-20T03:00:00.000Z') });

  return { hoa, bao, huy, ngoc };
}

describe('a3-patients · quyền truy cập (mục 5.37)', () => {
  it.each([
    ['get', LIST],
    ['patch', lockUrl(1)],
  ] as const)('%s %s: khách nhận UNAUTHENTICATED', async (method, url) => {
    const res = await api()[method](url);

    expectApiError(res, 401, 'UNAUTHENTICATED');
  });

  it.each([
    ['get', LIST],
    ['patch', lockUrl(1)],
  ] as const)('%s %s: bệnh nhân và bác sĩ nhận FORBIDDEN', async (method, url) => {
    const { user: patient } = await createPatient();
    const { user: doctor } = await createDoctor();

    for (const account of [patient, doctor]) {
      expectApiError(await apiAs(account)[method](url), 403, 'FORBIDDEN');
    }
    expect(await audit()).toEqual([]);
  });
});

describe('a3-patients · GET /api/admin/patients', () => {
  it('trả tài khoản bệnh nhân mới đăng ký ở trên, không kèm dữ liệu lâm sàng', async () => {
    const admin = await createAdmin();
    await createDoctor();
    const { hoa, ngoc } = await seedAccounts();

    const res = await apiAs(admin).get(LIST);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ page: 1, pageSize: 8, total: 4 });
    expect(emails(res.body)).toEqual([
      'ngoc.tran@serelle.test',
      'huy@serelle.test',
      'bao.pham@serelle.test',
      'hoa@serelle.test',
    ]);
    expect(res.body.items[0]).toEqual({
      userId: ngoc.user.id,
      email: 'ngoc.tran@serelle.test',
      fullName: null,
      patientCode: null,
      dateOfBirth: null,
      phone: null,
      registeredAt: '2026-12-20T03:00:00.000Z',
      isActive: true,
    });
    expect(res.body.items[3]).toEqual({
      userId: hoa.user.id,
      email: 'hoa@serelle.test',
      fullName: 'Nguyễn Thị Hoa',
      patientCode: 'BN000001',
      dateOfBirth: '1995-04-12',
      phone: '0901234567',
      registeredAt: '2026-01-05T03:00:00.000Z',
      isActive: true,
    });
  });

  it('số đếm tính trên mọi tài khoản bệnh nhân, không theo bộ lọc', async () => {
    freezeTime('2026-12-22T10:00:00+07:00');
    const admin = await createAdmin();
    await createDoctor();
    await seedAccounts();

    const res = await apiAs(admin).get(`${LIST}?status=LOCKED&q=bao`);

    // 3 tài khoản đã có từ 30 ngày trước, nay là 4.
    expect(res.body.summary).toEqual({
      total: 4,
      totalChange: 33.3,
      active: 3,
      locked: 1,
      undeclared: 1,
    });
    expect(res.body.total).toBe(1);
  });

  it('thay đổi so với hết ngày cách đây 30 ngày, tính theo giờ Việt Nam', async () => {
    freezeTime('2026-12-22T00:30:00+07:00');
    const admin = await createAdmin();
    const before = await createPatient();
    const after = await createPatient();
    // 30 ngày trước là 22/11: 23:59 ngày đó còn tính, 00:00 ngày 23/11 thì không.
    await setUser(before.user.id, { createdAt: new Date('2026-11-22T23:59:00+07:00') });
    await setUser(after.user.id, { createdAt: new Date('2026-11-23T00:00:00+07:00') });

    const res = await apiAs(admin).get(LIST);

    expect(res.body.summary.totalChange).toBe(100);
  });

  it('30 ngày trước chưa có tài khoản nào thì totalChange là null', async () => {
    const admin = await createAdmin();
    await createPatient();

    const res = await apiAs(admin).get(LIST);

    expect(res.body.summary.totalChange).toBeNull();
  });

  it.each([
    ['status=ACTIVE', ['ngoc.tran', 'huy', 'hoa']],
    ['status=LOCKED', ['bao.pham']],
    ['status=ALL&profile=DECLARED', ['huy', 'bao.pham', 'hoa']],
    ['profile=UNDECLARED', ['ngoc.tran']],
    ['status=LOCKED&profile=UNDECLARED', []],
    ['q=NGUYỄN', ['hoa']],
    ['q=%20%20quốc%20bảo%20', ['bao.pham']],
    ['q=bn000003', ['huy']],
    ['q=ngoc.tran', ['ngoc.tran']],
    ['q=serelle.test&status=ACTIVE&profile=DECLARED', ['huy', 'hoa']],
    ['q=%25', []],
    ['q=_', []],
  ])('lọc và tìm với %s', async (query, names) => {
    const admin = await createAdmin();
    await seedAccounts();

    const res = await apiAs(admin).get(`${LIST}?${encodeURI(decodeURIComponent(query))}`);

    expect(res.status).toBe(200);
    expect(emails(res.body)).toEqual(names.map((name) => `${name}@serelle.test`));
    expect(res.body.total).toBe(names.length);
  });

  it('tìm được tên gõ bằng Unicode tổ hợp (NFD)', async () => {
    const admin = await createAdmin();
    await seedAccounts();

    const res = await apiAs(admin)
      .get(LIST)
      .query({ q: 'Nguyễn'.normalize('NFD') });

    expect(emails(res.body)).toEqual(['hoa@serelle.test']);
  });

  it('mỗi trang 8 dòng', async () => {
    const admin = await createAdmin();
    for (let i = 0; i < 10; i += 1) await createPatient();

    const first = await apiAs(admin).get(LIST);
    const second = await apiAs(admin).get(`${LIST}?page=2`);

    expect(first.body).toMatchObject({ page: 1, pageSize: 8, total: 10 });
    expect(first.body.items).toHaveLength(8);
    expect(second.body).toMatchObject({ page: 2, total: 10 });
    expect(second.body.items).toHaveLength(2);
    expect(new Set([...emails(first.body), ...emails(second.body)]).size).toBe(10);
  });

  it.each([
    ['status=XYZ', 'status'],
    ['profile=XYZ', 'profile'],
    ['page=0', 'page'],
    ['page=abc', 'page'],
    ['page=1e12', 'page'],
    [`q=${'a'.repeat(101)}`, 'q'],
  ])('tham số sai (%s) trả VALIDATION_ERROR', async (query, field) => {
    const admin = await createAdmin();

    const res = await apiAs(admin).get(`${LIST}?${query}`);

    expectApiError(res, 400, 'VALIDATION_ERROR', [field]);
  });
});

describe('a3-patients · PATCH /api/admin/users/:userId/lock (mục 5.38)', () => {
  it('khóa bệnh nhân: phiên đang mở bị chặn và có một dòng nhật ký', async () => {
    const admin = await createAdmin();
    const { user } = await createPatient();

    const res = await apiAs(admin).patch(lockUrl(user.id)).send({ locked: true });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ userId: user.id, isActive: false });
    expectApiError(await apiAs(user).get('/api/auth/me'), 403, 'ACCOUNT_LOCKED');
    expect(await audit()).toEqual([
      { actorUserId: admin.id, action: 'LOCK_ACCOUNT', targetLabel: `Tài khoản ${user.email}` },
    ]);
  });

  it('mở khóa: đăng nhập lại được và có dòng nhật ký riêng', async () => {
    const admin = await createAdmin();
    const { user } = await createPatient();
    await setUser(user.id, { isActive: false });

    const res = await apiAs(admin).patch(lockUrl(user.id)).send({ locked: false });

    expect(res.body).toEqual({ userId: user.id, isActive: true });
    const login = await api()
      .post('/api/auth/login')
      .send({ email: user.email, password: TEST_PASSWORD });
    expect(login.status).toBe(200);
    expect((await audit()).map((row) => row.action)).toEqual(['UNLOCK_ACCOUNT', 'LOGIN']);
  });

  it('khóa bác sĩ thì tắt nhận khám, mở khóa không tự bật lại, không ghi thêm dòng', async () => {
    const admin = await createAdmin();
    const { user, doctor } = await createDoctor();

    const locked = await apiAs(admin).patch(lockUrl(user.id)).send({ locked: true });
    const unlocked = await apiAs(admin).patch(lockUrl(user.id)).send({ locked: false });

    expect(locked.body).toEqual({ userId: user.id, isActive: false, isAcceptingBookings: false });
    expect(unlocked.body).toEqual({ userId: user.id, isActive: true, isAcceptingBookings: false });
    await expect(prisma.doctor.findUnique({ where: { id: doctor.id } })).resolves.toMatchObject({
      isAcceptingBookings: false,
    });
    expect((await audit()).map((row) => row.action)).toEqual(['LOCK_ACCOUNT', 'UNLOCK_ACCOUNT']);
  });

  it('gửi lại trạng thái đang có thì không ghi thêm nhật ký', async () => {
    const admin = await createAdmin();
    const { user } = await createPatient();

    await apiAs(admin).patch(lockUrl(user.id)).send({ locked: true });
    const again = await apiAs(admin).patch(lockUrl(user.id)).send({ locked: true });

    expect(again.status).toBe(200);
    expect(again.body).toEqual({ userId: user.id, isActive: false });
    expect(await audit()).toHaveLength(1);
  });

  it('không khóa được tài khoản quản trị', async () => {
    const admin = await createAdmin();
    const other = await createUserWithoutProfile({ email: 'admin2@serelle.test', role: 'ADMIN' });

    for (const id of [admin.id, other.user.id]) {
      const res = await apiAs(admin).patch(lockUrl(id)).send({ locked: true });
      expectApiError(res, 400, 'VALIDATION_ERROR');
    }

    expect(await prisma.user.count({ where: { isActive: false } })).toBe(0);
    expect(await audit()).toEqual([]);
  });

  it('tài khoản không tồn tại trả NOT_FOUND', async () => {
    const admin = await createAdmin();

    const res = await apiAs(admin).patch(lockUrl(999999)).send({ locked: true });

    expectApiError(res, 404, 'NOT_FOUND');
  });

  it.each(['abc', '0', '-1', '1.5', '99999999999'])(
    'userId %s trả VALIDATION_ERROR',
    async (id) => {
      const admin = await createAdmin();

      const res = await apiAs(admin).patch(lockUrl(id)).send({ locked: true });

      expectApiError(res, 400, 'VALIDATION_ERROR', ['userId']);
    },
  );

  it.each([{}, { locked: 'true' }, { locked: 1 }])('body %j trả VALIDATION_ERROR', async (body) => {
    const admin = await createAdmin();
    const { user } = await createPatient();

    const res = await apiAs(admin).patch(lockUrl(user.id)).send(body);

    expectApiError(res, 400, 'VALIDATION_ERROR', ['locked']);
  });
});
