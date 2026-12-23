import type { Doctor, Patient } from '@prisma/client';
import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../lib/prisma.js';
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

const LIST = '/api/admin/payments';
// Thứ Tư: tuần này là 21–27/12, tuần trước là 14–20/12, tháng này là 01–31/12.
const NOW = '2026-12-23T10:00:00+07:00';

const createAdmin = async () => (await createUserWithoutProfile({ role: 'ADMIN' })).user;

type Extra = Partial<Omit<CreateAppointmentOverrides, 'patient' | 'doctor' | 'paidAt'>>;

/** Một phiếu đã thanh toán lúc `paidAt` (giờ Việt Nam). Trả về id giao dịch và phiếu. */
async function pay(patient: Patient, doctor: Doctor, paidAt: string, extra: Extra = {}) {
  const appointment = await createAppointment({
    patient,
    doctor,
    date: '2026-12-28',
    status: 'PAID',
    createdAt: new Date('2026-12-01T03:00:00.000Z'),
    ...extra,
    paidAt: new Date(`${paidAt}+07:00`),
  });
  return { id: appointment.payment!.id, appointmentId: appointment.id };
}

/** Phiếu đã hủy sau khi thanh toán: giao dịch "Đã hoàn tiền". */
const refund = (patient: Patient, doctor: Doctor, paidAt: string, extra: Extra = {}) =>
  pay(patient, doctor, paidAt, { status: 'CANCELLED', paid: true, ...extra });

const txnCode = (id: number, year = 2026) => `GD-${year}-${String(id).padStart(6, '0')}`;
const ticketCode = (id: number, year = 2026) => `LK-${year}-${String(id).padStart(6, '0')}`;
const ids = (body: { items: { id: number }[] }) => body.items.map((item) => item.id);

async function setup() {
  const admin = await createAdmin();
  const specialty = await createSpecialty({ name: 'Khoa Tim', price: 300_000 });
  const { doctor } = await createDoctor({ specialty });
  const { patient } = await createPatient({
    patientCode: 'BN777701',
    fullName: 'Nguyễn Thị Hoa',
    allergyStatus: 'HAS',
    allergyNote: 'Penicillin',
  });
  return { admin, specialty, doctor, patient };
}

beforeEach(() => freezeTime(NOW));

describe('a6-payments · quyền truy cập (mục 5.37)', () => {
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

describe('a6-payments · GET /api/admin/payments', () => {
  it('trả đúng các trường của giao dịch, không kèm tên người bệnh hay dị ứng', async () => {
    const { admin, specialty, doctor, patient } = await setup();
    const payment = await pay(patient, doctor, '2026-12-23T08:30:00');

    const res = await apiAs(admin).get(LIST);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ page: 1, pageSize: 8, total: 1 });
    expect(res.body.items).toEqual([
      {
        id: payment.id,
        code: txnCode(payment.id),
        paidAt: '2026-12-23T01:30:00.000Z',
        appointmentCode: ticketCode(payment.appointmentId),
        specialty: { id: specialty.id, name: 'Khoa Tim' },
        patientCode: 'BN777701',
        amount: 300_000,
        status: 'PAID',
        isOldPrice: false,
      },
    ]);
    expect(JSON.stringify(res.body)).not.toMatch(/Nguyễn Thị Hoa|Penicillin/);
  });

  it('isOldPrice đúng sau khi đổi giá khoa (mục 5.40)', async () => {
    const { admin, specialty, doctor, patient } = await setup();
    const before = await pay(patient, doctor, '2026-12-22T08:00:00', { price: 300_000 });
    await prisma.specialty.update({ where: { id: specialty.id }, data: { price: 350_000 } });
    const after = await pay(patient, doctor, '2026-12-23T08:00:00', { price: 350_000 });

    const res = await apiAs(admin).get(LIST);

    expect(
      res.body.items.map((item: { id: number; amount: number; isOldPrice: boolean }) => [
        item.id,
        item.amount,
        item.isOldPrice,
      ]),
    ).toEqual([
      [after.id, 350_000, false],
      [before.id, 300_000, true],
    ]);
  });

  it('số đếm và doanh thu thuần đã trừ hoàn tiền, so với kỳ liền trước', async () => {
    const { admin, doctor, patient } = await setup();
    // Tuần này: ba giao dịch còn hiệu lực, một giao dịch đã hoàn.
    await pay(patient, doctor, '2026-12-21T09:00:00', { price: 300_000 });
    await pay(patient, doctor, '2026-12-22T09:00:00', { price: 200_000 });
    await pay(patient, doctor, '2026-12-23T09:00:00', { price: 100_000 });
    await refund(patient, doctor, '2026-12-23T09:30:00', { price: 400_000 });
    // Tuần trước: doanh thu thuần 500.000.
    await pay(patient, doctor, '2026-12-16T09:00:00', { price: 500_000 });
    await refund(patient, doctor, '2026-12-16T09:00:00', { price: 250_000 });

    const res = await apiAs(admin).get(LIST);

    expect(res.body.summary).toEqual({
      netRevenue: 600_000,
      netRevenueChange: 20,
      paidCount: 3,
      paidRate: 75,
      refundedCount: 1,
      refundedRate: 25,
      refundedAmount: 400_000,
    });
    expect(res.body.total).toBe(4);
  });

  it('hoàn tiền một phiếu thì netRevenue giảm và refundedAmount tăng', async () => {
    const { admin, doctor, patient } = await setup();
    await pay(patient, doctor, '2026-12-22T09:00:00', { price: 300_000 });
    const second = await pay(patient, doctor, '2026-12-23T09:00:00', { price: 200_000 });
    const before = (await apiAs(admin).get(LIST)).body.summary;

    await prisma.payment.update({
      where: { id: second.id },
      data: { status: 'REFUNDED', refundedAt: new Date() },
    });
    const after = (await apiAs(admin).get(LIST)).body.summary;

    expect(before).toMatchObject({ netRevenue: 500_000, refundedAmount: 0, refundedCount: 0 });
    expect(after).toMatchObject({ netRevenue: 300_000, refundedAmount: 200_000, refundedCount: 1 });
    expect(after.paidCount + after.refundedCount).toBe(2);
  });

  it('không có giao dịch thì số bằng 0, không có phần trăm thay đổi', async () => {
    const admin = await createAdmin();

    const res = await apiAs(admin).get(LIST);

    expect(res.body).toEqual({
      summary: {
        netRevenue: 0,
        netRevenueChange: null,
        paidCount: 0,
        paidRate: 0,
        refundedCount: 0,
        refundedRate: 0,
        refundedAmount: 0,
      },
      items: [],
      page: 1,
      pageSize: 8,
      total: 0,
    });
  });

  it.each([
    ['ALL', ['PAID', 'REFUNDED']],
    ['PAID', ['PAID']],
    ['REFUNDED', ['REFUNDED']],
  ])('status=%s lọc danh sách, không đổi số đếm', async (status, expected) => {
    const { admin, doctor, patient } = await setup();
    await pay(patient, doctor, '2026-12-22T09:00:00');
    await refund(patient, doctor, '2026-12-23T09:00:00');

    const res = await apiAs(admin).get(`${LIST}?status=${status}`);

    expect(res.body.items.map((item: { status: string }) => item.status).sort()).toEqual(expected);
    expect(res.body.total).toBe(expected.length);
    expect(res.body.summary).toMatchObject({ paidCount: 1, refundedCount: 1 });
  });

  it('lọc theo chuyên khoa thì cả danh sách và số đếm đổi theo', async () => {
    const { admin, specialty, doctor, patient } = await setup();
    const { doctor: other } = await createDoctor();
    const mine = await pay(patient, doctor, '2026-12-23T09:00:00', { price: 300_000 });
    await pay(patient, other, '2026-12-23T09:00:00', { price: 900_000 });

    const res = await apiAs(admin).get(`${LIST}?specialtyId=${specialty.id}`);

    expect(ids(res.body)).toEqual([mine.id]);
    expect(res.body.summary).toMatchObject({ netRevenue: 300_000, paidCount: 1 });
  });

  it('kỳ tính theo thời điểm thanh toán, không theo ngày khám; mặc định là tuần này', async () => {
    const { admin, doctor, patient } = await setup();
    await pay(patient, doctor, '2026-12-20T23:59:59', { date: '2026-12-23' });
    const monday = await pay(patient, doctor, '2026-12-21T00:00:00', { date: '2027-01-04' });
    const sunday = await pay(patient, doctor, '2026-12-27T23:59:59', { date: '2026-12-28' });
    await pay(patient, doctor, '2026-12-28T00:00:00', { date: '2026-12-28' });

    const res = await apiAs(admin).get(LIST);

    expect(ids(res.body)).toEqual([sunday.id, monday.id]);
  });

  it('period=MONTH lấy cả tháng này', async () => {
    const { admin, doctor, patient } = await setup();
    await pay(patient, doctor, '2026-11-30T23:59:59');
    const first = await pay(patient, doctor, '2026-12-01T00:00:00');
    const last = await pay(patient, doctor, '2026-12-31T23:59:59');
    await pay(patient, doctor, '2027-01-01T00:00:00');

    const res = await apiAs(admin).get(`${LIST}?period=MONTH`);

    expect(ids(res.body)).toEqual([last.id, first.id]);
    // Cùng số ngày liền trước (31/10–30/11) có một giao dịch.
    expect(res.body.summary.netRevenueChange).toBe(100);
  });

  it('period=CUSTOM tính cả ngày đầu và ngày cuối', async () => {
    const { admin, doctor, patient } = await setup();
    await pay(patient, doctor, '2026-12-09T23:59:59');
    const start = await pay(patient, doctor, '2026-12-10T00:00:00');
    const end = await pay(patient, doctor, '2026-12-15T23:59:59');
    await pay(patient, doctor, '2026-12-16T00:00:00');

    const res = await apiAs(admin).get(`${LIST}?period=CUSTOM&from=2026-12-10&to=2026-12-15`);

    expect(ids(res.body)).toEqual([end.id, start.id]);
  });

  it('tìm theo mã giao dịch hoặc mã phiếu, đủ mã hoặc chỉ phần số', async () => {
    const { admin, doctor, patient } = await setup();
    // Thêm một phiếu chưa thanh toán để id phiếu lệch id giao dịch.
    await createAppointment({ patient, doctor, date: '2026-12-29' });
    await createAppointment({ patient, doctor, date: '2026-12-30' });
    const first = await pay(patient, doctor, '2026-12-21T09:00:00');
    const second = await pay(patient, doctor, '2026-12-22T09:00:00');
    const find = async (q: string) => ids((await apiAs(admin).get(LIST).query({ q })).body);

    expect(await find(txnCode(first.id))).toEqual([first.id]);
    expect(await find(` ${txnCode(first.id).toLowerCase()} `)).toEqual([first.id]);
    expect(await find(ticketCode(second.appointmentId))).toEqual([second.id]);
    expect(await find(txnCode(first.id, 2025))).toEqual([]);
    expect(await find(ticketCode(second.appointmentId, 2025))).toEqual([]);
    expect(await find(String(second.appointmentId).padStart(6, '0'))).toContain(second.id);
    expect(await find(String(first.id))).toContain(first.id);
    expect(await find('BN777701')).toEqual([]);
    expect(await find('99999999999999')).toEqual([]);
    expect(await find('%')).toEqual([]);
  });

  it('năm trong mã giao dịch là năm thanh toán theo giờ Việt Nam', async () => {
    const { admin, doctor, patient } = await setup();
    // 00:30 ngày 01/01/2027 giờ Việt Nam là 17:30 ngày 31/12/2026 UTC.
    const payment = await pay(patient, doctor, '2027-01-01T00:30:00');
    const query = 'period=CUSTOM&from=2026-12-31&to=2027-01-01';

    const right = await apiAs(admin).get(`${LIST}?${query}&q=${txnCode(payment.id, 2027)}`);
    const wrong = await apiAs(admin).get(`${LIST}?${query}&q=${txnCode(payment.id, 2026)}`);

    expect(right.body.items[0].code).toBe(txnCode(payment.id, 2027));
    expect(wrong.body.total).toBe(0);
  });

  it.each([
    ['code', ['a', 'b', 'c']],
    ['paidAt', ['b', 'c', 'a']],
    ['appointmentCode', ['a', 'b', 'c']],
    ['specialty', ['c', 'a', 'b']],
    ['patientCode', ['b', 'c', 'a']],
    ['amount', ['c', 'a', 'b']],
    ['status', ['a', 'c', 'b']],
  ])('sắp xếp theo %s hai chiều', async (sort, ascending) => {
    const admin = await createAdmin();
    const row = async (
      specialtyName: string,
      patientCode: string,
      paidAt: string,
      price: number,
      make = pay,
    ) => {
      const specialty = await createSpecialty({ name: specialtyName });
      const { doctor } = await createDoctor({ specialty });
      const { patient } = await createPatient({ patientCode });
      return (await make(patient, doctor, paidAt, { price })).id;
    };
    const byKey: Record<string, number> = {
      a: await row('Khoa B', 'BN000003', '2026-12-23T09:00:00', 200_000),
      b: await row('Khoa C', 'BN000001', '2026-12-21T09:00:00', 300_000, refund),
      c: await row('Khoa A', 'BN000002', '2026-12-22T09:00:00', 100_000),
    };
    const expected = ascending.map((key) => byKey[key]);

    const asc = await apiAs(admin).get(`${LIST}?sort=${sort}&order=asc`);
    const desc = await apiAs(admin).get(`${LIST}?sort=${sort}&order=desc`);

    expect(ids(asc.body)).toEqual(expected);
    expect(ids(desc.body)).toEqual([...expected].reverse());
  });

  it('mỗi trang 8 dòng, giao dịch mới ở trên', async () => {
    const { admin, doctor, patient } = await setup();
    const created: number[] = [];
    for (let i = 0; i < 10; i += 1) {
      created.push((await pay(patient, doctor, '2026-12-23T09:00:00')).id);
    }

    const first = await apiAs(admin).get(LIST);
    const second = await apiAs(admin).get(`${LIST}?page=2`);

    expect(first.body).toMatchObject({ page: 1, pageSize: 8, total: 10 });
    expect([...ids(first.body), ...ids(second.body)]).toEqual([...created].reverse());
  });

  it.each([
    ['status=XYZ', 'status'],
    ['period=YEAR', 'period'],
    ['sort=date', 'sort'],
    ['order=up', 'order'],
    ['page=0', 'page'],
    ['specialtyId=abc', 'specialtyId'],
    [`q=${'a'.repeat(101)}`, 'q'],
    ['period=CUSTOM&to=2026-12-01', 'from'],
    ['period=CUSTOM&from=2026-12-01', 'to'],
    ['period=CUSTOM&from=2026-02-30&to=2026-03-01', 'from'],
    ['period=CUSTOM&from=2026-12-05&to=2026-12-01', 'to'],
    ['period=CUSTOM&from=2025-01-01&to=2026-01-02', 'to'],
  ])('%s trả VALIDATION_ERROR ở trường %s', async (query, field) => {
    const admin = await createAdmin();

    const res = await apiAs(admin).get(`${LIST}?${query}`);

    expectApiError(res, 400, 'VALIDATION_ERROR');
    expect(res.body.error.fields).toHaveProperty(field);
  });
});
