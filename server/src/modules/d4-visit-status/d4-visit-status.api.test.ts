import { describe, expect, it } from 'vitest';
import { api, apiAs, expectApiError } from '../../test/api.js';
import { createAppointment, createDoctor, createPatient } from '../../test/factories.js';
import { prisma } from '../../lib/prisma.js';
import { freezeTime } from '../../test/time.js';

describe('d4-visit-status — PATCH /api/doctor/appointments/:id/visit-status', () => {
  it('chỉ cho phép tiếp nhận rồi bắt đầu khám và không cho hoàn tất qua D4', async () => {
    freezeTime('2026-12-07T09:30:00+07:00');
    const { user: doctorUser, doctor } = await createDoctor();
    const { patient } = await createPatient();
    const appointment = await createAppointment({
      patient,
      doctor,
      date: '2026-12-07',
      timeSlot: '09:00',
      status: 'PAID',
      visitStatus: 'WAITING',
    });

    for (const nextStatus of ['ARRIVED', 'IN_PROGRESS']) {
      const res = await apiAs(doctorUser)
        .patch(`/api/doctor/appointments/${appointment.id}/visit-status`)
        .send({ visitStatus: nextStatus });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        id: appointment.id,
        visitStatus: nextStatus,
      });
    }
    for (const invalid of ['COMPLETED', 'WAITING', 'NO_SHOW']) {
      expectApiError(
        await apiAs(doctorUser)
          .patch(`/api/doctor/appointments/${appointment.id}/visit-status`)
          .send({ visitStatus: invalid }),
        400,
        'VALIDATION_ERROR',
      );
    }
    expect(await prisma.appointment.findUnique({ where: { id: appointment.id } })).toMatchObject({
      visitStatus: 'IN_PROGRESS',
    });
  });

  it('chỉ áp dụng một trong hai thao tác tiếp nhận và vắng mặt đồng thời', async () => {
    freezeTime('2026-12-07T09:30:00+07:00');
    const { user, doctor } = await createDoctor();
    const { patient } = await createPatient();
    const item = await createAppointment({ patient, doctor, date: '2026-12-07', status: 'PAID' });
    const route = `/api/doctor/appointments/${item.id}/visit-status`;
    const responses = await Promise.all([
      apiAs(user).patch(route).send({ visitStatus: 'ARRIVED' }),
      apiAs(user).patch(route).send({ visitStatus: 'NO_SHOW' }),
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([200, 400]);
    expect(await prisma.appointment.findUnique({ where: { id: item.id } })).toMatchObject({
      visitStatus: responses.find((response) => response.status === 200)!.body.visitStatus,
    });
  });

  it('kiểm tra phân quyền 401/403, 404 và lỗi 400 cho giá trị sai, phiếu chưa thanh toán, đã hủy, hoặc khác ngày hôm nay', async () => {
    freezeTime('2026-12-07T09:30:00+07:00');
    const { user: doctorUser, doctor } = await createDoctor();
    const { user: otherDoctorUser } = await createDoctor();
    const { user: patientUser, patient } = await createPatient();

    const todayPaid = await createAppointment({
      patient,
      doctor,
      date: '2026-12-07',
      timeSlot: '09:00',
      status: 'PAID',
    });
    const pending = await createAppointment({
      patient,
      doctor,
      date: '2026-12-07',
      timeSlot: '13:00',
      status: 'PENDING_PAYMENT',
    });
    const cancelled = await createAppointment({
      patient,
      doctor,
      date: '2026-12-07',
      timeSlot: '15:00',
      status: 'CANCELLED',
      paid: true,
    });
    const tomorrowPaid = await createAppointment({
      patient,
      doctor,
      date: '2026-12-08',
      timeSlot: '09:00',
      status: 'PAID',
    });

    expectApiError(
      await api()
        .patch(`/api/doctor/appointments/${todayPaid.id}/visit-status`)
        .send({ visitStatus: 'ARRIVED' }),
      401,
      'UNAUTHENTICATED',
    );
    expectApiError(
      await apiAs(patientUser)
        .patch(`/api/doctor/appointments/${todayPaid.id}/visit-status`)
        .send({ visitStatus: 'ARRIVED' }),
      403,
      'FORBIDDEN',
    );
    expectApiError(
      await apiAs(otherDoctorUser)
        .patch(`/api/doctor/appointments/${todayPaid.id}/visit-status`)
        .send({ visitStatus: 'ARRIVED' }),
      403,
      'FORBIDDEN',
    );
    expectApiError(
      await apiAs(doctorUser)
        .patch('/api/doctor/appointments/999999/visit-status')
        .send({ visitStatus: 'ARRIVED' }),
      404,
      'NOT_FOUND',
    );
    expectApiError(
      await apiAs(doctorUser)
        .patch(`/api/doctor/appointments/${todayPaid.id}/visit-status`)
        .send({ visitStatus: 'INVALID' }),
      400,
      'VALIDATION_ERROR',
      ['visitStatus'],
    );
    expectApiError(
      await apiAs(doctorUser)
        .patch(`/api/doctor/appointments/${pending.id}/visit-status`)
        .send({ visitStatus: 'ARRIVED' }),
      400,
      'VALIDATION_ERROR',
    );
    expectApiError(
      await apiAs(doctorUser)
        .patch(`/api/doctor/appointments/${cancelled.id}/visit-status`)
        .send({ visitStatus: 'ARRIVED' }),
      400,
      'VALIDATION_ERROR',
    );
    expectApiError(
      await apiAs(doctorUser)
        .patch(`/api/doctor/appointments/${tomorrowPaid.id}/visit-status`)
        .send({ visitStatus: 'ARRIVED' }),
      400,
      'VALIDATION_ERROR',
    );
  });
});
