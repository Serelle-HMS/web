import { describe, expect, it } from 'vitest';
import { prisma } from '../../lib/prisma.js';
import { api, apiAs, expectApiError } from '../../test/api.js';
import {
  createDoctor,
  createPatient,
  createSpecialty,
  createUserWithoutProfile,
} from '../../test/factories.js';

const URL = '/api/admin/doctors';
const acceptingUrl = (id: number | string) => `${URL}/${id}/accepting`;

const createAdmin = async () => (await createUserWithoutProfile({ role: 'ADMIN' })).user;

const audit = () =>
  prisma.auditLog.findMany({
    orderBy: { id: 'asc' },
    select: { actorUserId: true, action: true, targetLabel: true },
  });

const names = (body: { items: { fullName: string }[] }) => body.items.map((item) => item.fullName);

/** Ba bác sĩ ở hai khoa: một đang nhận khám, một tạm ngưng, một bị khóa. */
async function seedDoctors() {
  const gastro = await createSpecialty({ name: 'Tiêu hóa' });
  const skin = await createSpecialty({ name: 'Da liễu' });
  const an = await createDoctor({
    specialty: gastro,
    fullName: 'Nguyễn Văn An',
    email: 'bs.tieuhoa1@serelle.test',
    room: 'Phòng 101',
    floor: 'Tầng 1',
    experience: '12 năm',
  });
  const linh = await createDoctor({
    specialty: gastro,
    fullName: 'Bùi Mỹ Linh',
    email: 'bs.tieuhoa2@serelle.test',
    room: 'Phòng 202',
  });
  const lan = await createDoctor({
    specialty: skin,
    fullName: 'Vũ Ngọc Lan',
    email: 'bs.dalieu1@serelle.test',
    room: 'Phòng 106',
  });
  await prisma.doctor.update({
    where: { id: linh.doctor.id },
    data: { isAcceptingBookings: false },
  });
  await prisma.doctor.update({
    where: { id: lan.doctor.id },
    data: { isAcceptingBookings: false, user: { update: { isActive: false } } },
  });
  return { gastro, skin, an, linh, lan };
}

const newDoctor = (specialtyId: number) => ({
  fullName: 'Lý Thảo Nguyên',
  title: 'ThS. BS.',
  email: 'bs.moi@serelle.test',
  tempPassword: 'tam-thoi-123',
  specialtyId,
  room: 'Phòng 206',
  floor: 'Tầng 2',
});

describe('a5-doctors · quyền truy cập (mục 5.37)', () => {
  it.each([
    ['get', URL],
    ['post', URL],
    ['patch', acceptingUrl(1)],
  ] as const)('%s %s chỉ dành cho quản trị viên', async (method, url) => {
    const { user: patient } = await createPatient();
    const { user: doctor } = await createDoctor();

    expectApiError(await api()[method](url), 401, 'UNAUTHENTICATED');
    for (const account of [patient, doctor]) {
      expectApiError(await apiAs(account)[method](url), 403, 'FORBIDDEN');
    }
    expect(await audit()).toEqual([]);
  });
});

describe('a5-doctors · GET /api/admin/doctors', () => {
  it('không gửi page thì trả mọi bác sĩ theo thứ tự tạo, đủ trường', async () => {
    const admin = await createAdmin();
    const { gastro, an } = await seedDoctors();
    await prisma.user.update({
      where: { id: an.user.id },
      data: { createdAt: new Date('2026-01-12T03:00:00.000Z') },
    });

    const res = await apiAs(admin).get(URL);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ page: 1, pageSize: 3, total: 3 });
    expect(names(res.body)).toEqual(['Nguyễn Văn An', 'Bùi Mỹ Linh', 'Vũ Ngọc Lan']);
    expect(res.body.items[0]).toEqual({
      doctorId: an.doctor.id,
      userId: an.user.id,
      fullName: 'Nguyễn Văn An',
      title: 'BS.',
      email: 'bs.tieuhoa1@serelle.test',
      avatarUrl: null,
      specialty: { id: gastro.id, name: 'Tiêu hóa' },
      room: 'Phòng 101',
      floor: 'Tầng 1',
      experience: '12 năm',
      createdAt: '2026-01-12T03:00:00.000Z',
      isActive: true,
      isAcceptingBookings: true,
    });
  });

  it('số đếm tính trên mọi bác sĩ, không theo bộ lọc', async () => {
    const admin = await createAdmin();
    await seedDoctors();

    const res = await apiAs(admin).get(`${URL}?status=LOCKED&page=1`);

    expect(res.body.summary).toEqual({
      total: 3,
      specialtyCount: 2,
      active: 2,
      locked: 1,
      accepting: 1,
      paused: 2,
      pausedLocked: 1,
      weeklyCapacity: 300,
    });
    expect(res.body.total).toBe(1);
  });

  it.each([
    [{ status: 'ACTIVE' }, ['Nguyễn Văn An', 'Bùi Mỹ Linh']],
    [{ status: 'LOCKED' }, ['Vũ Ngọc Lan']],
    [{ accepting: 'ACCEPTING' }, ['Nguyễn Văn An']],
    [{ accepting: 'PAUSED' }, ['Bùi Mỹ Linh', 'Vũ Ngọc Lan']],
    [{ accepting: 'PAUSED', status: 'ACTIVE' }, ['Bùi Mỹ Linh']],
    [{ q: 'NGUYỄN' }, ['Nguyễn Văn An']],
    [{ q: 'dalieu1' }, ['Vũ Ngọc Lan']],
    [{ q: 'phòng 202' }, ['Bùi Mỹ Linh']],
    [{ q: 'Bùi'.normalize('NFD') }, ['Bùi Mỹ Linh']],
    [{ q: '%' }, []],
  ])('lọc và tìm với %o', async (query, expected) => {
    const admin = await createAdmin();
    await seedDoctors();

    const res = await apiAs(admin).get(URL).query(query);

    expect(res.status).toBe(200);
    expect(names(res.body)).toEqual(expected);
  });

  it('lọc theo chuyên khoa', async () => {
    const admin = await createAdmin();
    const { skin } = await seedDoctors();

    const res = await apiAs(admin).get(`${URL}?specialtyId=${skin.id}`);

    expect(names(res.body)).toEqual(['Vũ Ngọc Lan']);
  });

  it('có page thì mỗi trang 8 dòng', async () => {
    const admin = await createAdmin();
    const specialty = await createSpecialty();
    for (let i = 0; i < 10; i += 1) await createDoctor({ specialty });

    const first = await apiAs(admin).get(`${URL}?page=1`);
    const second = await apiAs(admin).get(`${URL}?page=2`);

    expect(first.body).toMatchObject({ page: 1, pageSize: 8, total: 10 });
    expect(first.body.items).toHaveLength(8);
    expect(second.body.items).toHaveLength(2);
    expect(first.body.summary.weeklyCapacity).toBe(3000);
  });

  it.each([
    ['status=XYZ', 'status'],
    ['accepting=XYZ', 'accepting'],
    ['specialtyId=abc', 'specialtyId'],
    ['page=0', 'page'],
    [`q=${'a'.repeat(101)}`, 'q'],
  ])('tham số sai (%s) trả VALIDATION_ERROR', async (query, field) => {
    const admin = await createAdmin();

    const res = await apiAs(admin).get(`${URL}?${query}`);

    expectApiError(res, 400, 'VALIDATION_ERROR', [field]);
  });
});

describe('a5-doctors · POST /api/admin/doctors (mục 5.48)', () => {
  it('tạo tài khoản đăng nhập được, nằm trong danh sách đặt khám và có nhật ký', async () => {
    const admin = await createAdmin();
    const specialty = await createSpecialty();

    const res = await apiAs(admin)
      .post(URL)
      .send({ ...newDoctor(specialty.id), email: '  BS.Moi@Serelle.test ' });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      fullName: 'Lý Thảo Nguyên',
      title: 'ThS. BS.',
      email: 'bs.moi@serelle.test',
      avatarUrl: null,
      experience: '',
      specialty: { id: specialty.id, name: specialty.name },
      room: 'Phòng 206',
      floor: 'Tầng 2',
      isActive: true,
      isAcceptingBookings: true,
    });

    const login = await api()
      .post('/api/auth/login')
      .send({ email: 'bs.moi@serelle.test', password: 'tam-thoi-123' });
    expect(login.status).toBe(200);
    expect(login.body.user.role).toBe('DOCTOR');

    const bookable = await api().get(`/api/specialties/${specialty.id}/doctors`);
    expect(bookable.body.map((d: { id: number }) => d.id)).toEqual([res.body.doctorId]);
    expect((await audit())[0]).toEqual({
      actorUserId: admin.id,
      action: 'CREATE_DOCTOR',
      targetLabel: 'Tài khoản bs.moi@serelle.test',
    });
  });

  it('email đã dùng trả EMAIL_TAKEN và không tạo gì', async () => {
    const admin = await createAdmin();
    const specialty = await createSpecialty();
    await createPatient({ email: 'bs.moi@serelle.test' });

    const res = await apiAs(admin).post(URL).send(newDoctor(specialty.id));

    expectApiError(res, 409, 'EMAIL_TAKEN');
    expect(await prisma.doctor.count()).toBe(0);
    expect(await audit()).toEqual([]);
  });

  it.each([
    ['fullName', 'A'],
    ['fullName', 'a'.repeat(101)],
    ['title', 'GS. BS.'],
    ['email', 'khong-phai-email'],
    ['tempPassword', '12345'],
    ['specialtyId', 999999],
    ['room', '   '],
    ['floor', ''],
  ])('%s sai (%s) trả VALIDATION_ERROR', async (field, value) => {
    const admin = await createAdmin();
    const specialty = await createSpecialty();

    const res = await apiAs(admin)
      .post(URL)
      .send({ ...newDoctor(specialty.id), [field]: value });

    expectApiError(res, 400, 'VALIDATION_ERROR', [field]);
    expect(await prisma.doctor.count()).toBe(0);
  });
});

describe('a5-doctors · PATCH /api/admin/doctors/:id/accepting', () => {
  it('tắt nhận khám: không còn trong danh sách đặt khám, sức chứa giảm 300, có nhật ký', async () => {
    const admin = await createAdmin();
    const { gastro, an } = await seedDoctors();

    const res = await apiAs(admin)
      .patch(acceptingUrl(an.doctor.id))
      .send({ isAcceptingBookings: false });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ doctorId: an.doctor.id, isAcceptingBookings: false });
    const bookable = await api().get(`/api/specialties/${gastro.id}/doctors`);
    expect(bookable.body).toEqual([]);
    const list = await apiAs(admin).get(URL);
    expect(list.body.summary.weeklyCapacity).toBe(0);
    expect(await audit()).toEqual([
      { actorUserId: admin.id, action: 'UPDATE_CATALOG', targetLabel: 'Bác sĩ Nguyễn Văn An' },
    ]);
  });

  it('bật lại được; gửi trạng thái đang có thì không ghi thêm nhật ký', async () => {
    const admin = await createAdmin();
    const { linh } = await seedDoctors();
    const url = acceptingUrl(linh.doctor.id);

    const on = await apiAs(admin).patch(url).send({ isAcceptingBookings: true });
    const again = await apiAs(admin).patch(url).send({ isAcceptingBookings: true });

    expect(on.body.isAcceptingBookings).toBe(true);
    expect(again.status).toBe(200);
    expect(await audit()).toHaveLength(1);
  });

  it('không bật được cho bác sĩ đang bị khóa', async () => {
    const admin = await createAdmin();
    const { lan } = await seedDoctors();

    const res = await apiAs(admin)
      .patch(acceptingUrl(lan.doctor.id))
      .send({ isAcceptingBookings: true });

    expectApiError(res, 400, 'VALIDATION_ERROR');
    await expect(prisma.doctor.findUnique({ where: { id: lan.doctor.id } })).resolves.toMatchObject(
      { isAcceptingBookings: false },
    );
    expect(await audit()).toEqual([]);
  });

  it('bác sĩ không tồn tại trả NOT_FOUND', async () => {
    const admin = await createAdmin();

    const res = await apiAs(admin).patch(acceptingUrl(999999)).send({ isAcceptingBookings: false });

    expectApiError(res, 404, 'NOT_FOUND');
  });

  it.each([
    ['abc', { isAcceptingBookings: true }, 'id'],
    ['1', {}, 'isAcceptingBookings'],
    ['1', { isAcceptingBookings: 'false' }, 'isAcceptingBookings'],
  ])('id %s, body %j trả VALIDATION_ERROR', async (id, body, field) => {
    const admin = await createAdmin();

    const res = await apiAs(admin).patch(acceptingUrl(id)).send(body);

    expectApiError(res, 400, 'VALIDATION_ERROR', [field]);
  });
});
