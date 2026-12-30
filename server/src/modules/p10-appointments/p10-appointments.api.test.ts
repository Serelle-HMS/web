import { beforeEach, describe, expect, it } from 'vitest';
import type { Doctor, Patient, User } from '@prisma/client';
import { api, apiAs, expectApiError } from '../../test/api.js';
import {
  createAppointment,
  createDoctor,
  createPatient,
  createUserWithoutProfile,
  type CreateAppointmentOverrides,
} from '../../test/factories.js';
import { prisma } from '../../lib/prisma.js';
import { freezeTime } from '../../test/time.js';

const URL = '/api/appointments';
const EMPTY_COUNTS = { ALL: 0, PENDING_PAYMENT: 0, PAID: 0, CANCELLED: 0, EXPIRED: 0 };

// Thứ Hai 07/12/2026, 10:00 giờ Việt Nam: khung 07:00 đã kết thúc, khung 09:00 đang diễn ra.
const NOW = '2026-12-07T10:00:00+07:00';
const YESTERDAY = '2026-12-06';
const TODAY = '2026-12-07';
const TOMORROW = '2026-12-08';

let user: User;
let patient: Patient;
let doctor: Doctor;

beforeEach(async () => {
  freezeTime(NOW);
  ({ user, patient } = await createPatient());
  ({ doctor } = await createDoctor());
});

function book(overrides: Omit<CreateAppointmentOverrides, 'patient' | 'doctor'>) {
  return createAppointment({ patient, doctor, ...overrides });
}

async function list(query = '') {
  const res = await apiAs(user).get(`${URL}${query}`);
  expect(res.status).toBe(200);
  return res.body;
}

const ids = (items: { id: number }[]) => items.map((item) => item.id);

describe('GET /api/appointments · quyền và tham số', () => {
  it('trả 401 UNAUTHENTICATED khi chưa đăng nhập', async () => {
    const res = await api().get(URL);
    expectApiError(res, 401, 'UNAUTHENTICATED');
  });

  it('trả 403 FORBIDDEN khi tài khoản là bác sĩ', async () => {
    const { user: doctorUser } = await createDoctor();
    const res = await apiAs(doctorUser).get(URL);
    expectApiError(res, 403, 'FORBIDDEN');
  });

  it.each(['?status=DONE', '?status=paid', '?status=PAID&status=CANCELLED'])(
    'trả 400 VALIDATION_ERROR với %s',
    async (query) => {
      const res = await apiAs(user).get(`${URL}${query}`);
      expectApiError(res, 400, 'VALIDATION_ERROR', ['status']);
    },
  );
});

describe('GET /api/appointments · dữ liệu', () => {
  it('trả 3 nhóm rỗng và số đếm 0 khi chưa có phiếu', async () => {
    expect(await list()).toEqual({ counts: EMPTY_COUNTS, today: [], upcoming: [], past: [] });
  });

  it('trả danh sách rỗng khi bệnh nhân chưa có hồ sơ', async () => {
    await book({ date: TOMORROW });
    const { user: noProfile } = await createUserWithoutProfile();

    const res = await apiAs(noProfile).get(URL);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ counts: EMPTY_COUNTS, today: [], upcoming: [], past: [] });
  });

  it('mỗi phiếu có đúng các trường của hàm dữ liệu phiếu dùng chung', async () => {
    const paid = await book({ date: TOMORROW, status: 'PAID' });

    const body = await list();

    expect(Object.keys(body).sort()).toEqual(['counts', 'past', 'today', 'upcoming']);
    const [item] = body.upcoming;
    expect(Object.keys(item).sort()).toEqual([
      'clinic',
      'createdAt',
      'date',
      'doctor',
      'hasInsurance',
      'hasResult',
      'id',
      'invoiceNumber',
      'patient',
      'payment',
      'price',
      'specialty',
      'status',
      'ticketNumber',
      'timeSlot',
      'visitStatus',
    ]);
    expect(item).toMatchObject({
      id: paid.id,
      status: 'PAID',
      visitStatus: 'WAITING',
      ticketNumber: 1,
      date: TOMORROW,
      timeSlot: '07:00',
      doctor: { id: doctor.id, room: 'P.201' },
      hasResult: false,
    });
  });

  it('phiếu chờ thanh toán không có số thứ tự, phiếu có kết quả khám có hasResult', async () => {
    const pending = await book({ date: TOMORROW });
    const examined = await book({ date: YESTERDAY, status: 'PAID', visitStatus: 'COMPLETED' });
    await prisma.examResult.create({
      data: { appointmentId: examined.id, resultText: 'Bình thường' },
    });

    const body = await list();

    expect(body.upcoming[0]).toMatchObject({
      id: pending.id,
      ticketNumber: null,
      payment: null,
      hasResult: false,
    });
    expect(body.past[0]).toMatchObject({ id: examined.id, hasResult: true });
  });

  it('chỉ trả phiếu của chính bệnh nhân đang đăng nhập', async () => {
    const mine = await book({ date: TOMORROW });
    const { patient: other } = await createPatient();
    await createAppointment({ patient: other, doctor, date: TOMORROW });

    const body = await list();

    expect(ids(body.upcoming)).toEqual([mine.id]);
    expect(body.counts).toEqual({ ...EMPTY_COUNTS, ALL: 1, PENDING_PAYMENT: 1 });
  });
});

describe('GET /api/appointments · chia nhóm và sắp xếp', () => {
  it('Hôm nay xếp theo khung giờ, Sắp tới ngày gần trước, Đã qua ngày mới trước', async () => {
    const todayLate = await book({ date: TODAY, timeSlot: '15:00', status: 'PAID' });
    const todayEarly = await book({ date: TODAY, timeSlot: '07:00', status: 'PAID' });
    const nextWeek = await book({ date: '2026-12-14', status: 'PAID' });
    const tomorrowLate = await book({ date: TOMORROW, timeSlot: '13:00', status: 'PAID' });
    const tomorrowEarly = await book({ date: TOMORROW, timeSlot: '09:00', status: 'PAID' });
    const lastWeek = await book({ date: '2026-11-30', status: 'PAID' });
    const yesterdayEarly = await book({ date: YESTERDAY, timeSlot: '07:00', status: 'PAID' });
    const yesterdayLate = await book({ date: YESTERDAY, timeSlot: '15:00', status: 'PAID' });

    const body = await list();

    expect(ids(body.today)).toEqual([todayEarly.id, todayLate.id]);
    expect(ids(body.upcoming)).toEqual([tomorrowEarly.id, tomorrowLate.id, nextWeek.id]);
    expect(ids(body.past)).toEqual([yesterdayLate.id, yesterdayEarly.id, lastWeek.id]);
  });

  it('phiếu chờ thanh toán đã quá giờ chuyển sang Đã qua, còn hạn thì ở Hôm nay', async () => {
    const expired = await book({ date: TODAY, timeSlot: '07:00' });
    const running = await book({ date: TODAY, timeSlot: '09:00' });

    const body = await list();

    expect(ids(body.today)).toEqual([running.id]);
    expect(ids(body.past)).toEqual([expired.id]);
  });

  it('khung giờ kết thúc đúng lúc hiện tại thì phiếu chờ thanh toán đã quá giờ', async () => {
    freezeTime('2026-12-07T11:00:00+07:00');
    const pending = await book({ date: TODAY, timeSlot: '09:00' });

    const body = await list();

    expect(ids(body.past)).toEqual([pending.id]);
  });

  it('phiếu đã thanh toán hoặc đã hủy xếp nhóm theo ngày khám', async () => {
    const paidDone = await book({ date: TODAY, timeSlot: '07:00', status: 'PAID' });
    const cancelledToday = await book({ date: TODAY, timeSlot: '09:00', status: 'CANCELLED' });
    const cancelledFuture = await book({ date: TOMORROW, status: 'CANCELLED', paid: true });

    const body = await list();

    expect(ids(body.today)).toEqual([paidDone.id, cancelledToday.id]);
    expect(ids(body.upcoming)).toEqual([cancelledFuture.id]);
    expect(body.upcoming[0]).toMatchObject({ visitStatus: null, ticketNumber: 1 });
    expect(body.past).toEqual([]);
  });

  it('chia nhóm theo giờ Việt Nam khi UTC vẫn đang là hôm trước', async () => {
    freezeTime('2026-12-07T00:30:00+07:00'); // 06/12/2026 17:30 UTC
    const onVnToday = await book({ date: TODAY });
    const onUtcToday = await book({ date: YESTERDAY, status: 'PAID' });

    const body = await list();

    expect(ids(body.today)).toEqual([onVnToday.id]);
    expect(ids(body.past)).toEqual([onUtcToday.id]);
  });
});

describe('GET /api/appointments · lọc theo status', () => {
  const COUNTS = { ALL: 4, PENDING_PAYMENT: 1, PAID: 2, CANCELLED: 1, EXPIRED: 0 };
  let seeded: Record<'PENDING_PAYMENT' | 'PAID' | 'CANCELLED', number[]>;

  beforeEach(async () => {
    const pending = await book({ date: TOMORROW, timeSlot: '07:00' });
    const paidToday = await book({ date: TODAY, timeSlot: '13:00', status: 'PAID' });
    const paidPast = await book({ date: YESTERDAY, status: 'PAID' });
    const cancelled = await book({ date: TOMORROW, timeSlot: '09:00', status: 'CANCELLED' });
    seeded = {
      PENDING_PAYMENT: [pending.id],
      PAID: [paidToday.id, paidPast.id],
      CANCELLED: [cancelled.id],
    };
  });

  const allIds = (body: Record<'today' | 'upcoming' | 'past', { id: number }[]>) =>
    ids([...body.today, ...body.upcoming, ...body.past]).sort((a, b) => a - b);

  it.each(['', '?status=ALL', '?status='])('%s trả mọi phiếu', async (query) => {
    const body = await list(query);

    expect(allIds(body)).toEqual(
      Object.values(seeded)
        .flat()
        .sort((a, b) => a - b),
    );
    expect(body.counts).toEqual(COUNTS);
  });

  it.each(['PENDING_PAYMENT', 'PAID', 'CANCELLED'] as const)(
    'status=%s chỉ trả đúng loại, số đếm trên 4 tab giữ nguyên',
    async (status) => {
      const body = await list(`?status=${status}`);

      expect(allIds(body)).toEqual([...seeded[status]].sort((a, b) => a - b));
      expect(body.counts).toEqual(COUNTS);
    },
  );
});
