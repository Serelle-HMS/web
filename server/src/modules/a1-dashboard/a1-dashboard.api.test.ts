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

const STATS = '/api/admin/stats';
// Thứ Tư: tuần này là 21–27/12, tháng này là 01–31/12.
const NOW = '2026-12-23T10:00:00+07:00';

const ENDPOINTS = [
  'capacity',
  'patients',
  'return-rate',
  'visits-by-month',
  'visits-by-specialty',
  'upcoming',
  'patients-by-week',
  'age-groups',
];

const createAdmin = async () => (await createUserWithoutProfile({ role: 'ADMIN' })).user;

type Extra = Partial<Omit<CreateAppointmentOverrides, 'patient' | 'doctor' | 'date'>>;

/** Một phiếu đã thanh toán, đã khám xong nếu không nói khác. */
const visit = (patient: Patient, doctor: Doctor, date: string, extra: Extra = {}) =>
  createAppointment({
    patient,
    doctor,
    date,
    status: 'PAID',
    visitStatus: 'COMPLETED',
    ...extra,
  });
const cancelled: Extra = { status: 'CANCELLED', paid: true, visitStatus: null };
const waiting: Extra = { visitStatus: 'WAITING' };

async function get(path: string) {
  const res = await apiAs(await createAdmin()).get(`${STATS}/${path}`);
  expect(res.status).toBe(200);
  return res.body;
}

/** Hai khoa, mỗi khoa một bác sĩ đang nhận khám; thêm một người tạm ngưng và một người bị khóa. */
async function clinic() {
  const heart = await createSpecialty({ name: 'Tim mạch' });
  const skin = await createSpecialty({ name: 'Da liễu' });
  const { doctor: d1 } = await createDoctor({
    specialty: heart,
    fullName: 'Trần Văn An',
    title: 'TS. BS.',
  });
  const { doctor: d2 } = await createDoctor({ specialty: skin, fullName: 'Lê Thị Bình' });
  const { doctor: paused } = await createDoctor({ specialty: heart });
  await prisma.doctor.update({ where: { id: paused.id }, data: { isAcceptingBookings: false } });
  const { doctor: locked, user } = await createDoctor({ specialty: skin });
  await prisma.user.update({ where: { id: user.id }, data: { isActive: false } });

  const patients = [];
  for (let i = 0; i < 3; i += 1) patients.push((await createPatient()).patient);
  const [p1, p2, p3] = patients as [Patient, Patient, Patient];
  return { heart, skin, d1, d2, paused, locked, p1, p2, p3 };
}

/** Lượt khám cho tỷ lệ tái khám: trong 7 ngày (17–23/12) có 7 lượt, 3 lượt tái khám. */
async function returnVisitData() {
  const data = await clinic();
  const { d1, d2, paused, p1, p2, p3 } = data;
  await visit(p1, d1, '2026-12-01');
  await visit(p2, d1, '2026-12-01', { visitStatus: 'NO_SHOW' });
  // p1: tái khám tim mạch (khác bác sĩ), lượt đầu ở da liễu, rồi một lượt tái khám đã hủy.
  await visit(p1, paused, '2026-12-21');
  await visit(p1, d2, '2026-12-22');
  await visit(p1, d1, '2026-12-23', cancelled);
  // p2: lần trước vắng nên vẫn là mới; hai lượt cùng ngày không tính là tái khám của nhau.
  await visit(p2, d1, '2026-12-22');
  await visit(p2, paused, '2026-12-22', { ...waiting, timeSlot: '09:00' });
  // p3: lượt ngày 21/12 là tái khám của lượt 18/12.
  await visit(p3, d1, '2026-12-18');
  await visit(p3, d1, '2026-12-21');
  // Phiếu chưa thanh toán không phải lượt khám.
  await createAppointment({ patient: p3, doctor: d2, date: '2026-12-22' });
  return data;
}

beforeEach(() => freezeTime(NOW));

describe('API Tổng quan: quyền và tham số', () => {
  it('chỉ quản trị viên được gọi', async () => {
    const { user: patient } = await createPatient();
    const { user: doctor } = await createDoctor();

    for (const endpoint of ENDPOINTS) {
      expectApiError(await api().get(`${STATS}/${endpoint}`), 401, 'UNAUTHENTICATED');
      expectApiError(await apiAs(patient).get(`${STATS}/${endpoint}`), 403, 'FORBIDDEN');
      expectApiError(await apiAs(doctor).get(`${STATS}/${endpoint}`), 403, 'FORBIDDEN');
    }
  });

  it.each([
    ['capacity?period=LAST_7_DAYS', 'period'],
    ['patients?period=WEEK', 'period'],
    ['return-rate?period=abc', 'period'],
    ['visits-by-month?year=abc', 'year'],
    ['visits-by-month?year=1999', 'year'],
    ['visits-by-specialty?period=MONTH', 'period'],
    ['upcoming?period=MONTH', 'period'],
    ['patients-by-week?weeks=7', 'weeks'],
  ])('tham số sai: %s', async (path, field) => {
    const res = await apiAs(await createAdmin()).get(`${STATS}/${path}`);

    expectApiError(res, 400, 'VALIDATION_ERROR', [field]);
  });
});

describe('GET /api/admin/stats/capacity', () => {
  it('tuần này: chỉ tính bác sĩ đang nhận khám và phiếu đã thanh toán', async () => {
    const { d1, d2, p1, p2 } = await clinic();
    await visit(p1, d1, '2026-12-21');
    await visit(p2, d2, '2026-12-24', waiting);
    await visit(p1, d2, '2026-12-25', cancelled);
    await createAppointment({ patient: p2, doctor: d1, date: '2026-12-25' });
    await createAppointment({ patient: p2, doctor: d1, date: '2026-12-22', status: 'CANCELLED' });
    await visit(p1, d1, '2026-12-14');
    await visit(p2, d1, '2026-12-15');

    expect(await get('capacity')).toEqual({
      from: '2026-12-21',
      to: '2026-12-27',
      booked: 3,
      // 2 bác sĩ × 4 khung × 5 ngày × 15 chỗ.
      capacity: 600,
      rate: 0.5,
      bookedChange: 50,
      capacityChange: 0,
      acceptingDoctors: 2,
    });
  });

  it('loại phiếu hết hạn khỏi lượt đã đặt và bỏ sức chứa của chuyên khoa đã ngừng', async () => {
    const { d1, d2, p1 } = await clinic();
    await prisma.specialty.update({ where: { id: d2.specialtyId }, data: { isActive: false } });
    await createAppointment({ patient: p1, doctor: d1, date: '2026-12-24', status: 'EXPIRED' });
    await visit(p1, d2, '2026-12-25', cancelled);
    expect(await get('capacity')).toMatchObject({ booked: 1, capacity: 300, acceptingDoctors: 1 });
  });

  it('tháng này: đếm ngày làm việc và so với kỳ liền trước cùng độ dài', async () => {
    const { d1, p1 } = await clinic();
    await visit(p1, d1, '2026-12-14');

    expect(await get('capacity?period=MONTH')).toMatchObject({
      from: '2026-12-01',
      to: '2026-12-31',
      booked: 1,
      // Tháng 12 có 23 ngày làm việc; 31 ngày liền trước có 21 ngày.
      capacity: 2 * 4 * 23 * 15,
      capacityChange: 9.5,
      bookedChange: null,
    });
  });

  it('không có bác sĩ nhận khám: sức chứa và tỷ lệ bằng 0', async () => {
    expect(await get('capacity')).toMatchObject({
      booked: 0,
      capacity: 0,
      rate: 0,
      bookedChange: null,
      capacityChange: null,
      acceptingDoctors: 0,
    });
  });
});

describe('GET /api/admin/stats/patients', () => {
  it('tổng hồ sơ và hồ sơ mới theo ngày giờ Việt Nam', async () => {
    const createdAt = [
      '2026-12-16T17:00:00.000Z', // 00:00 ngày 17/12: trong 7 ngày
      '2026-12-16T16:59:59.000Z', // 23:59 ngày 16/12: chỉ trong 30 ngày
      '2026-11-23T17:00:00.000Z', // 00:00 ngày 24/11: ngày đầu của 30 ngày
      '2026-11-23T16:59:59.000Z',
    ];
    for (const value of createdAt) {
      const { patient } = await createPatient();
      await prisma.patient.update({
        where: { id: patient.id },
        data: { createdAt: new Date(value) },
      });
    }
    await createUserWithoutProfile();

    expect(await get('patients')).toEqual({ totalProfiles: 4, newProfiles: 1 });
    expect(await get('patients?period=LAST_30_DAYS')).toEqual({
      totalProfiles: 4,
      newProfiles: 3,
    });
  });
});

describe('GET /api/admin/stats/return-rate và visits-by-specialty', () => {
  it('tái khám là đã khám xong cùng chuyên khoa vào ngày trước đó', async () => {
    await returnVisitData();

    expect(await get('return-rate')).toEqual({
      returnVisits: 3,
      totalVisits: 7,
      rate: 42.9,
      updatedAt: '2026-12-23T03:00:00.000Z',
    });
    expect(await get('return-rate?period=LAST_30_DAYS')).toMatchObject({
      returnVisits: 3,
      totalVisits: 9,
      rate: 33.3,
    });
  });

  it('không có lượt khám thì tỷ lệ bằng 0', async () => {
    expect(await get('return-rate')).toMatchObject({ returnVisits: 0, totalVisits: 0, rate: 0 });
  });

  it('đủ mọi chuyên khoa, cùng tổng lượt khám với tỷ lệ tái khám', async () => {
    const { heart, skin } = await returnVisitData();
    const empty = await createSpecialty({ name: 'Nhi' });

    const rows = await get('visits-by-specialty');

    expect(rows).toEqual([
      { specialtyId: heart.id, name: 'Tim mạch', booked: 6, completed: 4 },
      { specialtyId: skin.id, name: 'Da liễu', booked: 1, completed: 1 },
      { specialtyId: empty.id, name: 'Nhi', booked: 0, completed: 0 },
    ]);
    expect((await get('return-rate')).totalVisits).toBe(7);
  });
});

describe('GET /api/admin/stats/visits-by-month', () => {
  async function yearData() {
    const { d1, p1 } = await clinic();
    await visit(p1, d1, '2026-01-15');
    await visit(p1, d1, '2026-12-01');
    await visit(p1, d1, '2026-12-21', cancelled);
    await visit(p1, d1, '2026-12-24', cancelled); // chưa tới ngày khám
    await visit(p1, d1, '2026-12-25', waiting);
    await visit(p1, d1, '2025-01-10');
    await visit(p1, d1, '2025-01-13');
    await visit(p1, d1, '2025-12-23'); // cùng ngày năm trước
    await visit(p1, d1, '2025-12-24'); // ngoài cùng kỳ
  }

  it('năm nay: đủ 12 tháng, so với cùng kỳ năm trước', async () => {
    await yearData();

    const body = await get('visits-by-month');

    expect(body.year).toBe(2026);
    expect(body.months).toHaveLength(12);
    expect(body.months[0]).toEqual({ month: 1, completed: 1, cancelled: 0 });
    expect(body.months[5]).toEqual({ month: 6, completed: 0, cancelled: 0 });
    expect(body.months[11]).toEqual({ month: 12, completed: 1, cancelled: 1 });
    expect(body).toMatchObject({
      totalCompleted: 2,
      totalCancelled: 1,
      completedChange: -33.3,
      cancelledChange: null,
    });
  });

  it('năm trước: tính cả năm', async () => {
    await yearData();

    const body = await get('visits-by-month?year=2025');

    expect(body).toMatchObject({ year: 2025, totalCompleted: 4, completedChange: null });
    expect(body.months[11]).toEqual({ month: 12, completed: 2, cancelled: 0 });
  });

  it('năm chưa tới: toàn số 0, không có thay đổi', async () => {
    await yearData();

    expect(await get('visits-by-month?year=2027')).toMatchObject({
      totalCompleted: 0,
      totalCancelled: 0,
      completedChange: null,
      cancelledChange: null,
    });
  });
});

describe('GET /api/admin/stats/upcoming', () => {
  async function upcomingData() {
    const data = await clinic();
    const { d1, d2, p1, p2, p3 } = data;
    await visit(p1, d1, '2026-12-22'); // hôm qua
    await visit(p1, d1, '2026-12-23', waiting);
    await visit(p2, d1, '2026-12-23', waiting);
    await visit(p3, d2, '2026-12-23', waiting);
    await visit(p1, d2, '2026-12-23', cancelled);
    await visit(p1, d1, '2026-12-24', waiting);
    await visit(p2, d1, '2026-12-24', waiting);
    await visit(p3, d1, '2026-12-24', waiting);
    await visit(p1, d2, '2026-12-24', waiting);
    await visit(p1, d1, '2026-12-28', waiting);
    return data;
  }

  it('từ hôm nay đến Chủ nhật, ba dòng theo ngày rồi số phiếu', async () => {
    const { d1, d2, heart, skin } = await upcomingData();
    const doctorA = { id: d1.id, fullName: 'Trần Văn An', title: 'TS. BS.' };
    const doctorB = { id: d2.id, fullName: 'Lê Thị Bình', title: d2.title };
    const tim = { id: heart.id, name: 'Tim mạch' };
    const da = { id: skin.id, name: 'Da liễu' };

    expect(await get('upcoming')).toEqual([
      { doctor: doctorA, specialty: tim, date: '2026-12-23', count: 2 },
      { doctor: doctorB, specialty: da, date: '2026-12-23', count: 1 },
      { doctor: doctorA, specialty: tim, date: '2026-12-24', count: 3 },
    ]);
  });

  it('tuần sau', async () => {
    await upcomingData();

    const rows = await get('upcoming?period=NEXT_WEEK');

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ date: '2026-12-28', count: 1 });
  });
});

describe('GET /api/admin/stats/patients-by-week', () => {
  it('sáu tuần tính cả tuần này, tách lượt mới và tái khám', async () => {
    await returnVisitData();

    expect(await get('patients-by-week')).toEqual([
      { weekStart: '2026-11-16', newVisits: 0, returnVisits: 0 },
      { weekStart: '2026-11-23', newVisits: 0, returnVisits: 0 },
      { weekStart: '2026-11-30', newVisits: 2, returnVisits: 0 },
      { weekStart: '2026-12-07', newVisits: 0, returnVisits: 0 },
      { weekStart: '2026-12-14', newVisits: 1, returnVisits: 0 },
      { weekStart: '2026-12-21', newVisits: 3, returnVisits: 3 },
    ]);
  });

  it('mười hai tuần', async () => {
    const rows = await get('patients-by-week?weeks=12');

    expect(rows).toHaveLength(12);
    expect(rows[0]).toEqual({ weekStart: '2026-10-05', newVisits: 0, returnVisits: 0 });
    expect(rows[11].weekStart).toBe('2026-12-21');
  });
});

describe('GET /api/admin/stats/age-groups', () => {
  it('tuổi tròn đến hôm nay, so với số hồ sơ đến cuối tháng trước', async () => {
    const november = new Date('2026-11-30T03:00:00.000Z');
    const december = new Date('2026-11-30T17:00:00.000Z'); // 00:00 ngày 01/12
    const profiles: [string, Date][] = [
      ['1966-12-23', november], // tròn 60
      ['1966-12-24', november], // 59
      ['1981-12-23', december], // tròn 45
      ['1996-12-23', december], // tròn 30
      ['2008-12-23', november], // tròn 18
      ['2008-12-24', december], // 17
    ];
    for (const [dateOfBirth, createdAt] of profiles) {
      const { patient } = await createPatient({ dateOfBirth });
      await prisma.patient.update({ where: { id: patient.id }, data: { createdAt } });
    }

    expect(await get('age-groups')).toEqual([
      { group: 'OVER_60', count: 1, percent: 16.7, change: 0 },
      { group: '45_60', count: 2, percent: 33.3, change: 100 },
      { group: '30_45', count: 1, percent: 16.7, change: null },
      { group: '18_30', count: 1, percent: 16.7, change: 0 },
      { group: 'UNDER_18', count: 1, percent: 16.7, change: null },
    ]);
  });

  it('chưa có hồ sơ nào', async () => {
    const rows = await get('age-groups');

    expect(rows).toHaveLength(5);
    expect(rows[0]).toEqual({ group: 'OVER_60', count: 0, percent: 0, change: null });
  });
});
