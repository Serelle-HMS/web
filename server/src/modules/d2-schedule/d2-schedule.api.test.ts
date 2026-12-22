import type { Doctor } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { api, apiAs, expectApiError } from '../../test/api.js';
import {
  createAppointment,
  createDoctor,
  createPatient,
  createUserWithoutProfile,
} from '../../test/factories.js';
import { freezeTime } from '../../test/time.js';
import type { TimeSlot } from '../../lib/time.js';

const URL = '/api/doctor/schedule';

interface ScheduleBody {
  weekStart: string;
  days: {
    date: string;
    total: number;
    slots: { timeSlot: string; booked: number; capacity: number; state: string }[];
  }[];
}

async function book(
  doctor: Doctor,
  date: string,
  timeSlot: TimeSlot,
  count = 1,
  status: 'PENDING_PAYMENT' | 'PAID' | 'CANCELLED' = 'PAID',
) {
  for (let i = 0; i < count; i++) {
    const { patient } = await createPatient();
    await createAppointment({
      patient,
      doctor,
      date,
      timeSlot,
      status,
      paid: status !== 'PENDING_PAYMENT',
    });
  }
}

/** Số đã đặt của từng ô, mỗi dòng là một ngày (Thứ 2 → Thứ 6), mỗi cột là một khung giờ. */
function bookedGrid(body: ScheduleBody) {
  return body.days.map((day) => day.slots.map((slot) => slot.booked));
}

describe('d2-schedule — lịch làm việc theo tuần của bác sĩ', () => {
  describe('GET /api/doctor/schedule', () => {
    it('chặn 401 khi chưa đăng nhập, 403 với bệnh nhân và bác sĩ chưa có hồ sơ', async () => {
      const { user: patientUser } = await createPatient();
      const { user: doctorWithoutProfile } = await createUserWithoutProfile({ role: 'DOCTOR' });

      expectApiError(await api().get(URL), 401, 'UNAUTHENTICATED');
      expectApiError(await apiAs(patientUser).get(URL), 403, 'FORBIDDEN');
      expectApiError(await apiAs(doctorWithoutProfile).get(URL), 403, 'FORBIDDEN');
    });

    it.each(['2026-12-08', '2026-12-13', '07-12-2026', '2026-02-30', 'abc'])(
      'trả 400 VALIDATION_ERROR khi weekStart=%s không phải một ngày Thứ 2 hợp lệ',
      async (weekStart) => {
        const { user } = await createDoctor();

        expectApiError(
          await apiAs(user).get(`${URL}?weekStart=${weekStart}`),
          400,
          'VALIDATION_ERROR',
          ['weekStart'],
        );
      },
    );

    it('tuần chưa có phiếu vẫn trả đủ Thứ 2 – Thứ 6, mỗi ngày 4 khung giờ, đúng tên trường', async () => {
      freezeTime('2026-12-01T08:00:00+07:00');
      const { user } = await createDoctor();

      const res = await apiAs(user).get(`${URL}?weekStart=2026-12-07`);

      const emptySlots = ['07:00', '09:00', '13:00', '15:00'].map((timeSlot) => ({
        timeSlot,
        booked: 0,
        capacity: 15,
        state: 'AVAILABLE',
      }));
      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        weekStart: '2026-12-07',
        days: ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11'].map(
          (date) => ({
            date,
            total: 0,
            slots: emptySlots,
          }),
        ),
      });
    });

    it.each([
      ['giữa tuần', '2026-12-09T10:00:00+07:00', '2026-12-07'],
      ['tối Chủ nhật', '2026-12-13T23:30:00+07:00', '2026-12-07'],
      ['rạng sáng Thứ 2 theo giờ Việt Nam', '2026-12-14T00:30:00+07:00', '2026-12-14'],
    ])('thiếu weekStart (%s) thì lấy Thứ 2 của tuần hiện tại', async (_label, now, monday) => {
      freezeTime(now);
      const { user } = await createDoctor();

      for (const url of [URL, `${URL}?weekStart=`]) {
        const res = await apiAs(user).get(url);

        expect(res.status).toBe(200);
        expect((res.body as ScheduleBody).weekStart).toBe(monday);
        expect((res.body as ScheduleBody).days[0]?.date).toBe(monday);
      }
    });

    it('chỉ đếm phiếu đã thanh toán của chính bác sĩ, trong đúng tuần được hỏi', async () => {
      freezeTime('2026-12-01T08:00:00+07:00');
      const { user, doctor } = await createDoctor();
      const { doctor: otherDoctor } = await createDoctor();

      await book(doctor, '2026-12-07', '07:00', 2);
      await book(doctor, '2026-12-07', '13:00', 1);
      await book(doctor, '2026-12-11', '15:00', 3);
      // Không được đếm: chờ thanh toán, đã hủy, bác sĩ khác, ngoài tuần.
      await book(doctor, '2026-12-07', '07:00', 1, 'PENDING_PAYMENT');
      await book(doctor, '2026-12-07', '07:00', 1, 'CANCELLED');
      await book(otherDoctor, '2026-12-07', '09:00', 2);
      await book(doctor, '2026-12-04', '07:00', 1);
      await book(doctor, '2026-12-14', '07:00', 1);

      const res = await apiAs(user).get(`${URL}?weekStart=2026-12-07`);
      const body = res.body as ScheduleBody;

      expect(res.status).toBe(200);
      expect(bookedGrid(body)).toEqual([
        [2, 0, 1, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 3],
      ]);
      expect(body.days.map((day) => day.total)).toEqual([3, 0, 0, 0, 3]);
    });

    it('đánh dấu FULL khi đủ 15, ALMOST_FULL khi còn từ 3 chỗ trở xuống', async () => {
      freezeTime('2026-12-01T08:00:00+07:00');
      const { user, doctor } = await createDoctor();
      await book(doctor, '2026-12-08', '07:00', 15);
      await book(doctor, '2026-12-08', '09:00', 12);
      await book(doctor, '2026-12-08', '13:00', 11);

      const res = await apiAs(user).get(`${URL}?weekStart=2026-12-07`);
      const tuesday = (res.body as ScheduleBody).days[1];

      expect(tuesday?.total).toBe(38);
      expect(tuesday?.slots.map((slot) => slot.state)).toEqual([
        'FULL',
        'ALMOST_FULL',
        'AVAILABLE',
        'AVAILABLE',
      ]);
    });

    it('khung giờ đã kết thúc trả PASSED, kể cả khi đã đủ chỗ', async () => {
      freezeTime('2026-12-09T11:00:00+07:00');
      const { user, doctor } = await createDoctor();
      await book(doctor, '2026-12-07', '07:00', 15);

      const res = await apiAs(user).get(`${URL}?weekStart=2026-12-07`);
      const states = (res.body as ScheduleBody).days.map((day) => day.slots.map((s) => s.state));

      const allPassed = ['PASSED', 'PASSED', 'PASSED', 'PASSED'];
      const allOpen = ['AVAILABLE', 'AVAILABLE', 'AVAILABLE', 'AVAILABLE'];
      expect(states).toEqual([
        allPassed,
        allPassed,
        ['PASSED', 'PASSED', 'AVAILABLE', 'AVAILABLE'],
        allOpen,
        allOpen,
      ]);
    });
  });
});
