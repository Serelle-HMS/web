import { describe, expect, it } from 'vitest';
import { SLOT_CAPACITY } from '../../config/rules.js';
import { api, expectApiError } from '../../test/api.js';
import {
  createAppointment,
  createDoctor,
  createPatient,
  createSpecialty,
} from '../../test/factories.js';
import { freezeTime } from '../../test/time.js';

describe('p4-dates — kiểm tra ngày khám và lọc bác sĩ qua GET /api/specialties/:id/doctors?date=', () => {
  it('trả 400 DATE_NOT_ALLOWED cho Thứ 7, Chủ nhật, ngày đã qua và ngày thứ 31; 400 VALIDATION_ERROR; 404 NOT_FOUND', async () => {
    freezeTime('2026-12-07T08:00:00+07:00');
    const specialty = await createSpecialty({ name: 'Tiêu hóa', price: 150_000 });
    await createDoctor({ specialty });

    for (const badDate of ['2026-12-12', '2026-12-13', '2026-12-06', '2027-01-07']) {
      const res = await api().get(`/api/specialties/${specialty.id}/doctors?date=${badDate}`);
      expectApiError(res, 400, 'DATE_NOT_ALLOWED');
    }

    expectApiError(
      await api().get(`/api/specialties/${specialty.id}/doctors?date=2026-02-30`),
      400,
      'VALIDATION_ERROR',
      ['date'],
    );
    expectApiError(
      await api().get('/api/specialties/999999/doctors?date=2026-12-08'),
      404,
      'NOT_FOUND',
    );
  });

  it('hôm nay lúc 16:30 giữ bác sĩ còn chỗ ở khung 15:00 và ẩn bác sĩ đã đầy khung 15:00', async () => {
    freezeTime('2026-12-07T16:30:00+07:00');
    const specialty = await createSpecialty({ name: 'Nội tiết', price: 150_000 });
    const { doctor: fullDoctor } = await createDoctor({ specialty, fullName: 'BS. Đầy Lịch' });
    const { doctor: freeDoctor } = await createDoctor({ specialty, fullName: 'BS. Còn Lịch' });
    const { patient } = await createPatient();

    for (let i = 0; i < SLOT_CAPACITY; i += 1) {
      await createAppointment({
        patient,
        doctor: fullDoctor,
        date: '2026-12-07',
        timeSlot: '15:00',
        status: 'PAID',
      });
    }

    const res = await api().get(`/api/specialties/${specialty.id}/doctors?date=2026-12-07`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].id).toBe(freeDoctor.id);
  });

  it('hôm nay sau 17:00 trả danh sách bác sĩ rỗng (200)', async () => {
    freezeTime('2026-12-07T17:05:00+07:00');
    const specialty = await createSpecialty({ name: 'Da liễu', price: 150_000 });
    await createDoctor({ specialty });

    const res = await api().get(`/api/specialties/${specialty.id}/doctors?date=2026-12-07`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});
