import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../lib/prisma.js';
import { api, apiAs, expectApiError } from '../../test/api.js';
import {
  createAppointment,
  createDoctor,
  createPatient,
  createSpecialty,
  createUserWithoutProfile,
} from '../../test/factories.js';
import { freezeTime } from '../../test/time.js';

const URL = '/api/admin/specialties';
const itemUrl = (id: number | string) => `${URL}/${id}`;

// Thứ Hai 07/12/2026; đặt khám cho Thứ Ba 08/12/2026.
const NOW = '2026-12-07T08:00:00+07:00';
const DATE = '2026-12-08';

const createAdmin = async () => (await createUserWithoutProfile({ role: 'ADMIN' })).user;

const audit = () =>
  prisma.auditLog.findMany({
    orderBy: { id: 'asc' },
    select: { actorUserId: true, action: true, targetLabel: true },
  });

const names = (body: { items: { name: string }[] }) => body.items.map((item) => item.name);

const stored = (id: number) => prisma.specialty.findUniqueOrThrow({ where: { id } });

/** Ba khoa (một tạm ngưng) và bốn bác sĩ: hai đang nhận khám, một tự tạm ngưng, một bị khóa. */
async function seedSpecialties() {
  const gastro = await createSpecialty({
    name: 'Tiêu hóa',
    price: 150_000,
    shortDescription: 'Khám dạ dày, đại tràng.',
    note: 'Nhịn ăn ít nhất 6 giờ.',
  });
  const skin = await createSpecialty({ name: 'Da liễu', price: 200_000 });
  const neuro = await createSpecialty({ name: 'Thần kinh', price: 300_000, isActive: false });
  await createDoctor({ specialty: gastro });
  const { doctor: paused } = await createDoctor({ specialty: gastro });
  const { doctor: locked } = await createDoctor({ specialty: skin });
  await createDoctor({ specialty: neuro });
  await prisma.doctor.update({
    where: { id: paused.id },
    data: { isAcceptingBookings: false },
  });
  await prisma.user.update({ where: { id: locked.userId }, data: { isActive: false } });
  return { gastro, skin, neuro };
}

describe('a4-specialties · quyền truy cập (mục 5.37)', () => {
  it.each([
    ['get', URL],
    ['patch', itemUrl(1)],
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

describe('a4-specialties · GET /api/admin/specialties', () => {
  it('trả mọi khoa theo thứ tự tạo, đủ trường, kể cả khoa tạm ngưng', async () => {
    const admin = await createAdmin();
    const { gastro } = await seedSpecialties();

    const res = await apiAs(admin).get(URL);

    expect(res.status).toBe(200);
    expect(names(res.body)).toEqual(['Tiêu hóa', 'Da liễu', 'Thần kinh']);
    expect(res.body.items[0]).toEqual({
      id: gastro.id,
      name: 'Tiêu hóa',
      shortDescription: 'Khám dạ dày, đại tràng.',
      note: 'Nhịn ăn ít nhất 6 giờ.',
      price: 150_000,
      doctorCount: 2,
      isActive: true,
    });
  });

  it('đếm mọi bác sĩ của khoa; bác sĩ đang nhận khám tính theo mục 5.44', async () => {
    const admin = await createAdmin();
    await seedSpecialties();

    const res = await apiAs(admin).get(URL);

    expect(res.body.items.map((item: { doctorCount: number }) => item.doctorCount)).toEqual([
      2, 1, 1,
    ]);
    expect(res.body.summary).toEqual({
      activeSpecialties: 2,
      totalSpecialties: 3,
      acceptingDoctors: 2,
      totalDoctors: 4,
      minPrice: 150_000,
      maxPrice: 300_000,
    });
  });

  it.each([
    ['ALL', ['Tiêu hóa', 'Da liễu', 'Thần kinh']],
    ['ACTIVE', ['Tiêu hóa', 'Da liễu']],
    ['PAUSED', ['Thần kinh']],
  ])('lọc accepting=%s, thẻ số vẫn tính trên mọi khoa', async (accepting, expected) => {
    const admin = await createAdmin();
    await seedSpecialties();

    const res = await apiAs(admin).get(`${URL}?accepting=${accepting}`);

    expect(names(res.body)).toEqual(expected);
    expect(res.body.summary.totalSpecialties).toBe(3);
  });

  it('chưa có khoa nào thì giá thấp nhất và cao nhất là 0', async () => {
    const admin = await createAdmin();

    const res = await apiAs(admin).get(URL);

    expect(res.body).toEqual({
      summary: {
        activeSpecialties: 0,
        totalSpecialties: 0,
        acceptingDoctors: 0,
        totalDoctors: 0,
        minPrice: 0,
        maxPrice: 0,
      },
      items: [],
    });
  });

  it('accepting lạ thì báo lỗi theo trường', async () => {
    const admin = await createAdmin();

    expectApiError(await apiAs(admin).get(`${URL}?accepting=abc`), 400, 'VALIDATION_ERROR', [
      'accepting',
    ]);
  });
});

describe('a4-specialties · PATCH /api/admin/specialties/:id', () => {
  it('sửa mọi trường, cắt khoảng trắng, trả item mới và ghi nhật ký theo tên mới', async () => {
    const admin = await createAdmin();
    const { gastro } = await seedSpecialties();

    const res = await apiAs(admin).patch(itemUrl(gastro.id)).send({
      name: '  Tiêu hóa - Gan mật  ',
      shortDescription: ' Khám gan mật. ',
      note: ' Mang kết quả cũ. ',
      price: 180_000,
      isActive: false,
    });

    expect(res.status).toBe(200);
    const changes = {
      name: 'Tiêu hóa - Gan mật',
      shortDescription: 'Khám gan mật.',
      note: 'Mang kết quả cũ.',
      price: 180_000,
      isActive: false,
    };
    expect(res.body).toEqual({ id: gastro.id, doctorCount: 2, ...changes });
    expect(await stored(gastro.id)).toMatchObject(changes);
    expect(await audit()).toEqual([
      {
        actorUserId: admin.id,
        action: 'UPDATE_CATALOG',
        targetLabel: 'Chuyên khoa Tiêu hóa - Gan mật',
      },
    ]);
  });

  it('gửi một phần thì các trường khác giữ nguyên, mỗi lần lưu một dòng nhật ký', async () => {
    const admin = await createAdmin();
    const { gastro } = await seedSpecialties();

    await apiAs(admin).patch(itemUrl(gastro.id)).send({ isActive: false });
    const res = await apiAs(admin).patch(itemUrl(gastro.id)).send({ note: '' });

    expect(res.body).toMatchObject({
      name: 'Tiêu hóa',
      price: 150_000,
      shortDescription: 'Khám dạ dày, đại tràng.',
      note: '',
      isActive: false,
    });
    expect((await audit()).map((row) => row.targetLabel)).toEqual([
      'Chuyên khoa Tiêu hóa',
      'Chuyên khoa Tiêu hóa',
    ]);
  });

  it.each([1_000, 10_000_000])('nhận giá ở biên %i', async (price) => {
    const admin = await createAdmin();
    const { gastro } = await seedSpecialties();

    const res = await apiAs(admin).patch(itemUrl(gastro.id)).send({ price });

    expect(res.status).toBe(200);
    expect(res.body.price).toBe(price);
  });

  it.each([
    [{ name: '' }, 'name'],
    [{ name: '   ' }, 'name'],
    [{ name: 'a'.repeat(101) }, 'name'],
    [{ name: null }, 'name'],
    [{ price: 999 }, 'price'],
    [{ price: 10_000_001 }, 'price'],
    [{ price: 1500.5 }, 'price'],
    [{ price: '200000' }, 'price'],
    [{ shortDescription: 'a'.repeat(501) }, 'shortDescription'],
    [{ note: 'a'.repeat(1001) }, 'note'],
    [{ isActive: 'false' }, 'isActive'],
  ])('từ chối %j và không đổi dữ liệu', async (body, field) => {
    const admin = await createAdmin();
    const { gastro } = await seedSpecialties();

    const res = await apiAs(admin).patch(itemUrl(gastro.id)).send(body);

    expectApiError(res, 400, 'VALIDATION_ERROR', [field]);
    expect(await stored(gastro.id)).toEqual(gastro);
    expect(await audit()).toEqual([]);
  });

  it('không gửi trường nào thì báo lỗi và không ghi nhật ký', async () => {
    const admin = await createAdmin();
    const { gastro } = await seedSpecialties();

    expectApiError(await apiAs(admin).patch(itemUrl(gastro.id)).send({}), 400, 'VALIDATION_ERROR');
    expect(await audit()).toEqual([]);
  });

  it.each(['Da liễu', 'DA LIỄU', '  da liễu  ', 'Da liễu'.normalize('NFD')])(
    'tên %j trùng khoa khác thì báo lỗi ở ô tên',
    async (name) => {
      const admin = await createAdmin();
      const { gastro } = await seedSpecialties();

      const res = await apiAs(admin).patch(itemUrl(gastro.id)).send({ name, price: 200_000 });

      expectApiError(res, 400, 'VALIDATION_ERROR', ['name']);
      expect(await stored(gastro.id)).toEqual(gastro);
    },
  );

  it('giữ nguyên tên hoặc chỉ đổi chữ hoa của chính mình thì được', async () => {
    const admin = await createAdmin();
    const { gastro } = await seedSpecialties();

    const same = await apiAs(admin).patch(itemUrl(gastro.id)).send({ name: 'Tiêu hóa' });
    const upper = await apiAs(admin).patch(itemUrl(gastro.id)).send({ name: 'TIÊU HÓA' });

    expect(same.status).toBe(200);
    expect(upper.body.name).toBe('TIÊU HÓA');
  });

  it('ký tự % và _ trong tên không bị hiểu là ký tự đại diện khi kiểm tra trùng', async () => {
    const admin = await createAdmin();
    const { gastro } = await seedSpecialties();

    const res = await apiAs(admin).patch(itemUrl(gastro.id)).send({ name: 'Da%' });

    expect(res.status).toBe(200);
  });

  it('hai lần đổi cùng một tên gửi đồng thời thì chỉ một lần được', async () => {
    const admin = await createAdmin();
    const { gastro, skin } = await seedSpecialties();

    const responses = await Promise.all(
      [gastro, skin].map(({ id }) => apiAs(admin).patch(itemUrl(id)).send({ name: 'Nội khoa' })),
    );

    expect(responses.map((res) => res.status).sort()).toEqual([200, 400]);
    const rejected = responses.find((res) => res.status === 400)!;
    expectApiError(rejected, 400, 'VALIDATION_ERROR', ['name']);
    expect(await audit()).toHaveLength(1);
  });

  it('không tìm thấy khoa thì NOT_FOUND, mã sai dạng thì VALIDATION_ERROR', async () => {
    const admin = await createAdmin();

    expectApiError(
      await apiAs(admin).patch(itemUrl(999_999)).send({ price: 200_000 }),
      404,
      'NOT_FOUND',
    );
    expectApiError(
      await apiAs(admin).patch(itemUrl('abc')).send({ price: 200_000 }),
      400,
      'VALIDATION_ERROR',
      ['id'],
    );
    expect(await audit()).toEqual([]);
  });
});

describe('a4-specialties · tác động tới đặt khám', () => {
  let patientUser: Awaited<ReturnType<typeof createPatient>>['user'];

  beforeEach(async () => {
    freezeTime(NOW);
    ({ user: patientUser } = await createPatient());
  });

  it('giá mới chỉ áp dụng cho phiếu tạo sau khi lưu (mục 5.40)', async () => {
    const admin = await createAdmin();
    const specialty = await createSpecialty({ price: 150_000 });
    const { doctor } = await createDoctor({ specialty });
    const { patient: other } = await createPatient();
    const before = await createAppointment({
      patient: other,
      doctor,
      date: DATE,
      status: 'PAID',
      price: 150_000,
    });

    await apiAs(admin).patch(itemUrl(specialty.id)).send({ price: 250_000 });
    const booked = await apiAs(patientUser)
      .post('/api/appointments')
      .send({ doctorId: doctor.id, date: DATE, timeSlot: '09:00', hasInsurance: false });

    expect(booked.status).toBe(201);
    expect(booked.body.price).toBe(250_000);
    const old = await prisma.appointment.findUniqueOrThrow({
      where: { id: before.id },
      include: { payment: true },
    });
    expect(old.price).toBe(150_000);
    expect(old.payment?.amount).toBe(150_000);
  });

  it('khoa tạm ngưng không có trong GET /api/specialties, mở lại thì có (mục 5.39)', async () => {
    const admin = await createAdmin();
    const { gastro } = await seedSpecialties();
    const publicNames = async () =>
      (await api().get('/api/specialties')).body.map((item: { name: string }) => item.name);

    await apiAs(admin).patch(itemUrl(gastro.id)).send({ isActive: false });
    expect(await publicNames()).toEqual(['Da liễu']);

    await apiAs(admin).patch(itemUrl(gastro.id)).send({ isActive: true });
    expect(await publicNames()).toEqual(['Tiêu hóa', 'Da liễu']);
  });
});
