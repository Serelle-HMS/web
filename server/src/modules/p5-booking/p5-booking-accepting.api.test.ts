import { beforeEach, describe, expect, it } from 'vitest';
import type { Doctor, Specialty, User } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import { api, apiAs, expectApiError } from '../../test/api.js';
import {
  createAppointment,
  createDoctor,
  createPatient,
  createSpecialty,
} from '../../test/factories.js';
import { freezeTime } from '../../test/time.js';

// Thứ Hai 07/12/2026; đặt khám cho Thứ Ba 08/12/2026.
const NOW = '2026-12-07T08:00:00+07:00';
const DATE = '2026-12-08';

let patientUser: User;
let specialty: Specialty;
let open: Doctor;
let paused: Doctor;
let locked: Doctor;

beforeEach(async () => {
  freezeTime(NOW);
  ({ user: patientUser } = await createPatient());
  specialty = await createSpecialty();
  ({ doctor: open } = await createDoctor({ specialty }));
  ({ doctor: paused } = await createDoctor({ specialty }));
  ({ doctor: locked } = await createDoctor({ specialty }));
  await prisma.doctor.update({ where: { id: paused.id }, data: { isAcceptingBookings: false } });
  await prisma.user.update({ where: { id: locked.userId }, data: { isActive: false } });
});

const pauseSpecialty = () =>
  prisma.specialty.update({ where: { id: specialty.id }, data: { isActive: false } });

const ids = (items: { id: number }[]) => items.map((item) => item.id);

const slots = (doctorId: number) =>
  apiAs(patientUser).get(`/api/doctors/${doctorId}/slots?date=${DATE}`);

const bookWith = (doctorId: number) =>
  apiAs(patientUser)
    .post('/api/appointments')
    .send({ doctorId, date: DATE, timeSlot: '07:00', hasInsurance: false });

describe('p5-booking · tạm ngưng nhận khám (mục 5.39)', () => {
  it('GET /api/specialties bỏ khoa tạm ngưng và bác sĩ không nhận khám', async () => {
    const other = await createSpecialty();
    await prisma.specialty.update({ where: { id: other.id }, data: { isActive: false } });

    const res = await api().get('/api/specialties');

    expect(res.status).toBe(200);
    expect(ids(res.body)).toEqual([specialty.id]);
    expect(ids(res.body[0].doctors)).toEqual([open.id]);
  });

  it.each(['', `?date=${DATE}`])(
    'GET /api/specialties/:id/doctors%s chỉ trả bác sĩ đang nhận khám có tài khoản hoạt động',
    async (query) => {
      const res = await api().get(`/api/specialties/${specialty.id}/doctors${query}`);

      expect(res.status).toBe(200);
      expect(ids(res.body)).toEqual([open.id]);
    },
  );

  it('GET /api/specialties/:id/doctors của khoa tạm ngưng trả danh sách rỗng', async () => {
    await pauseSpecialty();

    const res = await api().get(`/api/specialties/${specialty.id}/doctors`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('bác sĩ đang nhận khám vẫn xem được khung giờ và đặt được phiếu', async () => {
    expect((await slots(open.id)).status).toBe(200);
    expect((await bookWith(open.id)).status).toBe(201);
  });

  it.each([
    ['bác sĩ tạm ngưng', async () => paused.id],
    ['bác sĩ bị khóa tài khoản', async () => locked.id],
    [
      'khoa tạm ngưng',
      async () => {
        await pauseSpecialty();
        return open.id;
      },
    ],
  ])('%s: xem khung giờ và đặt phiếu đều trả NOT_ACCEPTING', async (_name, arrange) => {
    const doctorId = await arrange();

    for (const res of [await slots(doctorId), await bookWith(doctorId)]) {
      expectApiError(res, 409, 'NOT_ACCEPTING');
      expect(res.body.error.message).toBe('Bác sĩ hoặc chuyên khoa này đang tạm ngưng nhận khám.');
    }
    expect(await prisma.appointment.count()).toBe(0);
  });

  it('mã bác sĩ không tồn tại vẫn trả NOT_FOUND', async () => {
    expectApiError(await slots(999_999), 404, 'NOT_FOUND');
    expectApiError(await bookWith(999_999), 404, 'NOT_FOUND');
  });

  it('phiếu đã đặt trước đó không bị ảnh hưởng', async () => {
    const patient = await prisma.patient.findUniqueOrThrow({ where: { userId: patientUser.id } });
    const old = await createAppointment({ patient, doctor: paused, date: DATE, status: 'PAID' });

    const res = await apiAs(patientUser).get(`/api/appointments/${old.id}`);

    expect(res.status).toBe(200);
  });
});
