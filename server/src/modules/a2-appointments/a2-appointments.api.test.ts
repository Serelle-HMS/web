import type { Doctor, Patient } from '@prisma/client';
import { beforeEach, describe, expect, it } from 'vitest';
import { api, apiAs, expectApiError } from '../../test/api.js';
import {
  createAppointment,
  createDoctor,
  createPatient,
  createSpecialty,
  createUserWithoutProfile,
  type CreateAppointmentOverrides,
} from '../../test/factories.js';
import { freezeTime } from '../../test/time.js';

const LIST = '/api/admin/appointments';
// Thứ Tư: tuần này là 21–27/12, tháng này là 01–31/12.
const NOW = '2026-12-23T10:00:00+07:00';

const createAdmin = async () => (await createUserWithoutProfile({ role: 'ADMIN' })).user;

type Extra = Partial<Omit<CreateAppointmentOverrides, 'patient' | 'doctor' | 'date'>>;

const book = (patient: Patient, doctor: Doctor, date: string, extra: Extra = {}) =>
  createAppointment({
    patient,
    doctor,
    date,
    status: 'PAID',
    createdAt: new Date('2026-12-01T03:00:00.000Z'),
    ...extra,
  });

const codeOf = (id: number, year = 2026) => `LK-${year}-${String(id).padStart(6, '0')}`;
const ids = (body: { items: { id: number }[] }) => body.items.map((item) => item.id);

async function setup() {
  const admin = await createAdmin();
  const specialty = await createSpecialty({ name: 'Khoa Tim' });
  const { doctor } = await createDoctor({ specialty, fullName: 'Trần Văn An', title: 'TS. BS.' });
  const { patient } = await createPatient({
    patientCode: 'BN777701',
    fullName: 'Nguyễn Thị Hoa',
    allergyStatus: 'HAS',
    allergyNote: 'Penicillin',
  });
  return { admin, specialty, doctor, patient };
}

/** Mỗi trạng thái một phiếu trong tuần này, thêm hai phiếu chưa từng thanh toán. */
async function seedStatuses(patient: Patient, doctor: Doctor) {
  await book(patient, doctor, '2026-12-21', { visitStatus: 'WAITING' });
  await book(patient, doctor, '2026-12-22', { visitStatus: 'ARRIVED' });
  await book(patient, doctor, '2026-12-23', { visitStatus: 'IN_PROGRESS' });
  await book(patient, doctor, '2026-12-23', { timeSlot: '09:00', visitStatus: 'COMPLETED' });
  await book(patient, doctor, '2026-12-23', { timeSlot: '13:00', visitStatus: 'NO_SHOW' });
  await book(patient, doctor, '2026-12-24', { status: 'CANCELLED', paid: true });
  await book(patient, doctor, '2026-12-24', { status: 'CANCELLED', paid: false });
  await book(patient, doctor, '2026-12-25', { status: 'PENDING_PAYMENT' });
}

beforeEach(() => freezeTime(NOW));

describe('a2-appointments · quyền truy cập (mục 5.37)', () => {
  it('khách nhận UNAUTHENTICATED', async () => {
    expectApiError(await api().get(LIST), 401, 'UNAUTHENTICATED');
  });

  it('bệnh nhân và bác sĩ nhận FORBIDDEN', async () => {
    const { user: patient } = await createPatient();
    const { user: doctor } = await createDoctor();

    for (const account of [patient, doctor]) {
      expectApiError(await apiAs(account).get(LIST), 403, 'FORBIDDEN');
    }
  });
});

describe('a2-appointments · GET /api/admin/appointments', () => {
  it('trả đúng các trường của phiếu, không kèm tên người bệnh hay dị ứng', async () => {
    const { admin, specialty, doctor, patient } = await setup();
    const appointment = await book(patient, doctor, '2026-12-23', {
      timeSlot: '09:00',
      price: 150_000,
    });

    const res = await apiAs(admin).get(LIST);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ page: 1, pageSize: 8, total: 1 });
    expect(res.body.items).toEqual([
      {
        id: appointment.id,
        code: codeOf(appointment.id),
        date: '2026-12-23',
        timeSlot: '09:00',
        specialty: { id: specialty.id, name: 'Khoa Tim' },
        doctor: { id: doctor.id, fullName: 'Trần Văn An', title: 'TS. BS.' },
        patientCode: 'BN777701',
        price: 150_000,
        status: 'WAITING',
      },
    ]);
    expect(JSON.stringify(res.body)).not.toMatch(/Nguyễn Thị Hoa|Penicillin/);
  });

  it.each([
    ['ALL', ['ARRIVED', 'CANCELLED', 'COMPLETED', 'IN_PROGRESS', 'NO_SHOW', 'WAITING']],
    ['WAITING', ['ARRIVED', 'IN_PROGRESS', 'WAITING']],
    ['COMPLETED', ['COMPLETED']],
    ['CANCELLED', ['CANCELLED']],
    ['NO_SHOW', ['NO_SHOW']],
  ])('status=%s chỉ gồm phiếu đã thanh toán đúng trạng thái', async (status, expected) => {
    const { admin, doctor, patient } = await setup();
    await seedStatuses(patient, doctor);

    const res = await apiAs(admin).get(`${LIST}?status=${status}`);

    expect(res.status).toBe(200);
    expect(res.body.items.map((item: { status: string }) => item.status).sort()).toEqual(expected);
    expect(res.body.total).toBe(expected.length);
  });

  it('số đếm theo kỳ, không theo trạng thái và từ khóa; ba nhóm cộng lại bằng tổng', async () => {
    const { admin, doctor, patient } = await setup();
    await seedStatuses(patient, doctor);
    await book(patient, doctor, '2026-12-14');
    await book(patient, doctor, '2026-12-20');

    const res = await apiAs(admin).get(`${LIST}?status=COMPLETED&q=khong-co`);

    expect(res.body.summary).toEqual({
      from: '2026-12-21',
      to: '2026-12-27',
      total: 6,
      totalChange: 200,
      waiting: 3,
      completed: 1,
      noShowOrCancelled: 2,
    });
    expect(res.body.total).toBe(0);
    expect(res.body.items).toEqual([]);
  });

  it('lọc theo chuyên khoa và bác sĩ, số đếm đổi theo', async () => {
    const { admin, specialty, doctor, patient } = await setup();
    const { doctor: other, specialty: otherSpecialty } = await createDoctor();
    const mine = await book(patient, doctor, '2026-12-23');
    const theirs = await book(patient, other, '2026-12-23', { timeSlot: '09:00' });
    await book(patient, other, '2026-12-16');

    const bySpecialty = await apiAs(admin).get(`${LIST}?specialtyId=${specialty.id}`);
    const byDoctor = await apiAs(admin).get(`${LIST}?doctorId=${other.id}`);
    const both = await apiAs(admin).get(
      `${LIST}?specialtyId=${otherSpecialty.id}&doctorId=${doctor.id}`,
    );

    expect(ids(bySpecialty.body)).toEqual([mine.id]);
    expect(bySpecialty.body.summary).toMatchObject({ total: 1, totalChange: null });
    expect(ids(byDoctor.body)).toEqual([theirs.id]);
    expect(byDoctor.body.summary).toMatchObject({ total: 1, totalChange: 0 });
    expect(both.body).toMatchObject({ total: 0, summary: { total: 0 } });
  });

  it('mặc định lấy tuần này theo ngày khám, từ thứ Hai đến Chủ nhật', async () => {
    const { admin, doctor, patient } = await setup();
    await book(patient, doctor, '2026-12-20');
    const monday = await book(patient, doctor, '2026-12-21');
    const sunday = await book(patient, doctor, '2026-12-27');
    await book(patient, doctor, '2026-12-28');

    const res = await apiAs(admin).get(LIST);

    expect(ids(res.body)).toEqual([sunday.id, monday.id]);
    expect(res.body.summary).toMatchObject({ from: '2026-12-21', to: '2026-12-27' });
  });

  it('period=MONTH lấy cả tháng này và so với cùng số ngày liền trước', async () => {
    const { admin, doctor, patient } = await setup();
    await book(patient, doctor, '2026-11-30');
    const first = await book(patient, doctor, '2026-12-01');
    const last = await book(patient, doctor, '2026-12-31');
    await book(patient, doctor, '2027-01-01');

    const res = await apiAs(admin).get(`${LIST}?period=MONTH`);

    expect(ids(res.body)).toEqual([last.id, first.id]);
    expect(res.body.summary).toMatchObject({
      from: '2026-12-01',
      to: '2026-12-31',
      totalChange: 100,
    });
  });

  it('period=CUSTOM tính cả ngày đầu và ngày cuối', async () => {
    const { admin, doctor, patient } = await setup();
    await book(patient, doctor, '2026-12-09');
    const start = await book(patient, doctor, '2026-12-10');
    const end = await book(patient, doctor, '2026-12-15');
    await book(patient, doctor, '2026-12-16');

    const res = await apiAs(admin).get(`${LIST}?period=CUSTOM&from=2026-12-10&to=2026-12-15`);

    expect(ids(res.body)).toEqual([end.id, start.id]);
    expect(res.body.summary).toMatchObject({
      from: '2026-12-10',
      to: '2026-12-15',
      totalChange: 100,
    });
  });

  it('khoảng tự chọn dài đúng 366 ngày vẫn được', async () => {
    const admin = await createAdmin();

    const res = await apiAs(admin).get(`${LIST}?period=CUSTOM&from=2025-01-01&to=2026-01-01`);

    expect(res.status).toBe(200);
  });

  it('tìm theo mã phiếu đầy đủ, phần số hoặc mã người bệnh', async () => {
    const { admin, doctor, patient } = await setup();
    const { patient: other } = await createPatient({ patientCode: 'BN888802' });
    const first = await book(patient, doctor, '2026-12-21');
    const second = await book(other, doctor, '2026-12-22');
    const find = async (q: string) => ids((await apiAs(admin).get(LIST).query({ q })).body);

    expect(await find(codeOf(first.id))).toEqual([first.id]);
    expect(await find(` ${codeOf(first.id).toLowerCase()} `)).toEqual([first.id]);
    expect(await find(String(second.id).padStart(6, '0'))).toEqual([second.id]);
    expect(await find('bn888802')).toEqual([second.id]);
    expect(await find('777701')).toEqual([first.id]);
    expect(await find(codeOf(first.id, 2025))).toEqual([]);
    expect(await find('99999999999999')).toEqual([]);
    expect(await find('%')).toEqual([]);
    expect(await find('_')).toEqual([]);
  });

  it('năm trong mã phiếu là năm tạo phiếu theo giờ Việt Nam', async () => {
    const { admin, doctor, patient } = await setup();
    // 00:30 ngày 01/01/2027 giờ Việt Nam.
    const appointment = await book(patient, doctor, '2026-12-23', {
      createdAt: new Date('2026-12-31T17:30:00.000Z'),
    });

    const right = await apiAs(admin).get(`${LIST}?q=${codeOf(appointment.id, 2027)}`);
    const wrong = await apiAs(admin).get(`${LIST}?q=${codeOf(appointment.id, 2026)}`);

    expect(right.body.items[0].code).toBe(codeOf(appointment.id, 2027));
    expect(wrong.body.total).toBe(0);
  });

  it.each([
    ['code', ['a', 'b', 'c']],
    ['date', ['a', 'c', 'b']],
    ['specialty', ['c', 'a', 'b']],
    ['doctor', ['b', 'c', 'a']],
    ['patientCode', ['b', 'c', 'a']],
    ['price', ['c', 'a', 'b']],
    ['status', ['c', 'a', 'b']],
  ])('sắp xếp theo %s hai chiều', async (sort, ascending) => {
    const admin = await createAdmin();
    const row = async (
      specialtyName: string,
      doctorName: string,
      patientCode: string,
      date: string,
      extra: Extra,
    ) => {
      const specialty = await createSpecialty({ name: specialtyName });
      const { doctor } = await createDoctor({ specialty, fullName: doctorName });
      const { patient } = await createPatient({ patientCode });
      return (await book(patient, doctor, date, extra)).id;
    };
    const byKey: Record<string, number> = {
      a: await row('Khoa B', 'Bác sĩ C', 'BN000003', '2026-12-21', {
        price: 200_000,
        visitStatus: 'COMPLETED',
      }),
      b: await row('Khoa C', 'Bác sĩ A', 'BN000001', '2026-12-23', {
        price: 300_000,
        status: 'CANCELLED',
        paid: true,
      }),
      c: await row('Khoa A', 'Bác sĩ B', 'BN000002', '2026-12-22', { price: 100_000 }),
    };
    const expected = ascending.map((key) => byKey[key]);

    const asc = await apiAs(admin).get(`${LIST}?sort=${sort}&order=asc`);
    const desc = await apiAs(admin).get(`${LIST}?sort=${sort}&order=desc`);

    expect(ids(asc.body)).toEqual(expected);
    expect(ids(desc.body)).toEqual([...expected].reverse());
  });

  it('cùng ngày thì xếp theo khung giờ', async () => {
    const { admin, doctor, patient } = await setup();
    const afternoon = await book(patient, doctor, '2026-12-23', { timeSlot: '13:00' });
    const morning = await book(patient, doctor, '2026-12-23', { timeSlot: '07:00' });

    const res = await apiAs(admin).get(`${LIST}?sort=date&order=asc`);

    expect(ids(res.body)).toEqual([morning.id, afternoon.id]);
  });

  it('mỗi trang 8 dòng, mã mới ở trên', async () => {
    const { admin, doctor, patient } = await setup();
    const created: number[] = [];
    for (let i = 0; i < 10; i += 1) {
      created.push((await book(patient, doctor, '2026-12-23')).id);
    }

    const first = await apiAs(admin).get(LIST);
    const second = await apiAs(admin).get(`${LIST}?page=2`);

    expect(first.body).toMatchObject({ page: 1, pageSize: 8, total: 10 });
    expect(second.body).toMatchObject({ page: 2, total: 10 });
    expect([...ids(first.body), ...ids(second.body)]).toEqual([...created].reverse());
  });

  it.each([
    ['status=XYZ', 'status'],
    ['period=YEAR', 'period'],
    ['sort=name', 'sort'],
    ['order=up', 'order'],
    ['page=0', 'page'],
    ['specialtyId=abc', 'specialtyId'],
    ['doctorId=0', 'doctorId'],
    [`q=${'a'.repeat(101)}`, 'q'],
    ['period=CUSTOM&to=2026-12-01', 'from'],
    ['period=CUSTOM&from=2026-12-01', 'to'],
    ['period=CUSTOM&from=2026-02-30&to=2026-03-01', 'from'],
    ['period=CUSTOM&from=2026-12-01&to=01/12/2026', 'to'],
    ['period=CUSTOM&from=2026-12-02&to=2026-12-01', 'to'],
    ['period=CUSTOM&from=2025-01-01&to=2026-01-02', 'to'],
  ])('tham số sai (%s) trả VALIDATION_ERROR', async (query, field) => {
    const admin = await createAdmin();

    const res = await apiAs(admin).get(`${LIST}?${query}`);

    expectApiError(res, 400, 'VALIDATION_ERROR', [field]);
  });
});
