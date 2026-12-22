import { describe, expect, it } from 'vitest';
import { SLOT_CAPACITY } from '../../config/rules.js';
import { api, apiAs, expectApiError } from '../../test/api.js';
import {
  createAppointment,
  createDoctor,
  createPatient,
  createSpecialty,
} from '../../test/factories.js';
import { freezeTime } from '../../test/time.js';

describe('d1-profile — GET /api/doctor/me', () => {
  it('trả 200 đúng thông tin bác sĩ và todayCount chỉ đếm phiếu PAID hôm nay của chính bác sĩ', async () => {
    freezeTime('2026-12-07T10:00:00+07:00');
    const specialty = await createSpecialty({ name: 'Thần kinh', price: 300_000 });
    const { user: doctorUser, doctor } = await createDoctor({
      specialty,
      email: 'bs.thankinh1@serelle.test',
      fullName: 'Trịnh Minh Khôi',
      title: 'ThS. BS.',
      avatarUrl: null,
      room: 'Phòng 205',
      floor: 'Tầng 2',
    });
    const { doctor: otherDoctor } = await createDoctor({ specialty });
    const { patient: p1 } = await createPatient();
    const { patient: p2 } = await createPatient();

    // 2 phiếu PAID hôm nay của bác sĩ -> được đếm
    await createAppointment({
      patient: p1,
      doctor,
      date: '2026-12-07',
      timeSlot: '07:00',
      status: 'PAID',
    });
    await createAppointment({
      patient: p2,
      doctor,
      date: '2026-12-07',
      timeSlot: '09:00',
      status: 'PAID',
    });

    // Các phiếu không được đếm: PENDING_PAYMENT hôm nay, CANCELLED hôm nay, PAID ngày mai, PAID bác sĩ khác
    await createAppointment({
      patient: p1,
      doctor,
      date: '2026-12-07',
      timeSlot: '13:00',
      status: 'PENDING_PAYMENT',
    });
    await createAppointment({
      patient: p2,
      doctor,
      date: '2026-12-07',
      timeSlot: '15:00',
      status: 'CANCELLED',
      paid: true,
    });
    await createAppointment({
      patient: p1,
      doctor,
      date: '2026-12-08',
      timeSlot: '07:00',
      status: 'PAID',
    });
    await createAppointment({
      patient: p1,
      doctor: otherDoctor,
      date: '2026-12-07',
      timeSlot: '07:00',
      status: 'PAID',
    });

    const res = await apiAs(doctorUser).get('/api/doctor/me');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      id: doctor.id,
      fullName: 'Trịnh Minh Khôi',
      title: 'ThS. BS.',
      email: 'bs.thankinh1@serelle.test',
      avatarUrl: null,
      specialty: {
        id: specialty.id,
        name: 'Thần kinh',
        price: 300_000,
      },
      room: 'Phòng 205',
      floor: 'Tầng 2',
      capacityPerSlot: SLOT_CAPACITY,
      todayCount: 2,
    });
  });

  it('kiểm tra phân quyền 401 khi chưa đăng nhập, 403 khi bệnh nhân gọi và 404 khi gọi PUT', async () => {
    const { user: patientUser } = await createPatient();
    const { user: doctorUser } = await createDoctor();

    expectApiError(await api().get('/api/doctor/me'), 401, 'UNAUTHENTICATED');
    expectApiError(await apiAs(patientUser).get('/api/doctor/me'), 403, 'FORBIDDEN');
    expectApiError(
      await apiAs(doctorUser).put('/api/doctor/me').send({ fullName: 'Đổi tên' }),
      404,
      'NOT_FOUND',
    );
  });
});
