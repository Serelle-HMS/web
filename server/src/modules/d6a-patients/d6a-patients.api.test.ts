import { describe, expect, it } from 'vitest';
import { PAGE_SIZE } from '../../config/rules.js';
import { prisma } from '../../lib/prisma.js';
import { toDbDate } from '../../lib/time.js';
import { api, apiAs, expectApiError } from '../../test/api.js';
import { createAppointment, createDoctor, createPatient } from '../../test/factories.js';
import { freezeTime } from '../../test/time.js';

describe('d6a-patients — GET /api/doctor/patients', () => {
  it('kiểm tra phân quyền 401/403 và lỗi query 400', async () => {
    const { user: patientUser } = await createPatient();
    const { user: doctorUser } = await createDoctor();

    expectApiError(await api().get('/api/doctor/patients'), 401, 'UNAUTHENTICATED');
    expectApiError(await apiAs(patientUser).get('/api/doctor/patients'), 403, 'FORBIDDEN');
    expectApiError(
      await apiAs(doctorUser).get('/api/doctor/patients?filter=UNKNOWN'),
      400,
      'VALIDATION_ERROR',
      ['filter'],
    );
    expectApiError(
      await apiAs(doctorUser).get('/api/doctor/patients?page=0'),
      400,
      'VALIDATION_ERROR',
      ['page'],
    );
  });

  it('chỉ trả bệnh nhân của bác sĩ (mục 5.34), tính đúng counts, lọc, tìm kiếm và sắp xếp gần nhất trước', async () => {
    // Thứ Hai 2026-12-07 (tuần hiện tại: 2026-12-07 -> 2026-12-13)
    freezeTime('2026-12-07T09:00:00+07:00');
    const { user: doctorUser, doctor } = await createDoctor();
    const { doctor: otherDoctor } = await createDoctor();

    // 1. Bệnh nhân khám tuần này, có dị ứng, có tái khám tương lai
    const { patient: p1 } = await createPatient({
      fullName: 'Nguyễn Thị Hoa',
      patientCode: 'BN000001',
      dateOfBirth: '1995-04-12',
      gender: 'FEMALE',
      allergyStatus: 'HAS',
      allergyNote: 'Dị ứng penicillin',
    });
    const appt1 = await createAppointment({
      patient: p1,
      doctor,
      date: '2026-12-07',
      status: 'PAID',
      visitStatus: 'COMPLETED',
    });
    await prisma.examResult.create({
      data: {
        appointmentId: appt1.id,
        resultText: 'Viêm dạ dày nhẹ.\nĂn uống điều độ.',
        followUpDate: toDbDate('2026-12-21'),
      },
    });

    // 2. Bệnh nhân khám tuần trước, chưa khai dị ứng, ngày tái khám đã qua
    const { patient: p2 } = await createPatient({
      fullName: 'Trần Văn Minh',
      patientCode: 'BN000002',
      dateOfBirth: '1990-12-20',
      gender: 'MALE',
      allergyStatus: 'UNDECLARED',
      allergyNote: null,
    });
    const appt2 = await createAppointment({
      patient: p2,
      doctor,
      date: '2026-12-01',
      status: 'PAID',
      visitStatus: 'COMPLETED',
    });
    await prisma.examResult.create({
      data: {
        appointmentId: appt2.id,
        resultText: 'Trào ngược dạ dày thực quản.',
        followUpDate: toDbDate('2026-12-04'),
      },
    });

    // 3. Bệnh nhân đã thanh toán rồi hủy -> vẫn là bệnh nhân của bác sĩ (mục 5.34)
    const { patient: p3 } = await createPatient({
      fullName: 'Lê Thị Lan',
      patientCode: 'BN000003',
      dateOfBirth: '1988-06-15',
      gender: 'FEMALE',
      allergyStatus: 'NONE',
      allergyNote: null,
    });
    await createAppointment({
      patient: p3,
      doctor,
      date: '2026-12-04',
      status: 'CANCELLED',
      paid: true,
    });

    // 4. Bệnh nhân chỉ mới PENDING_PAYMENT -> KHÔNG thuộc danh sách
    const { patient: pPending } = await createPatient({ fullName: 'Phạm Chờ Thanh Toán' });
    await createAppointment({
      patient: pPending,
      doctor,
      date: '2026-12-08',
      status: 'PENDING_PAYMENT',
    });

    // 5. Bệnh nhân của bác sĩ khác -> KHÔNG thuộc danh sách
    const { patient: pOther } = await createPatient({ fullName: 'Bệnh Nhân Bác Sĩ Khác' });
    await createAppointment({
      patient: pOther,
      doctor: otherDoctor,
      date: '2026-12-07',
      status: 'PAID',
    });

    const allRes = await apiAs(doctorUser).get('/api/doctor/patients');
    expect(allRes.status).toBe(200);
    expect(allRes.body).toEqual({
      counts: {
        all: 3,
        visitedThisWeek: 1,
        followUp: 1,
        allergy: 1,
        undeclared: 1,
      },
      items: [
        {
          id: p1.id,
          fullName: 'Nguyễn Thị Hoa',
          patientCode: 'BN000001',
          gender: 'FEMALE',
          age: 31,
          allergyStatus: 'HAS',
          allergyNote: 'Dị ứng penicillin',
          lastVisitDate: '2026-12-07',
          lastSummary: 'Viêm dạ dày nhẹ.',
          followUpDate: '2026-12-21',
        },
        {
          id: p3.id,
          fullName: 'Lê Thị Lan',
          patientCode: 'BN000003',
          gender: 'FEMALE',
          age: 38,
          allergyStatus: 'NONE',
          allergyNote: null,
          lastVisitDate: '2026-12-04',
          lastSummary: null,
          followUpDate: null,
        },
        {
          id: p2.id,
          fullName: 'Trần Văn Minh',
          patientCode: 'BN000002',
          gender: 'MALE',
          age: 35,
          allergyStatus: 'UNDECLARED',
          allergyNote: null,
          lastVisitDate: '2026-12-01',
          lastSummary: 'Trào ngược dạ dày thực quản.',
          followUpDate: '2026-12-04',
        },
      ],
      page: 1,
      pageSize: PAGE_SIZE,
      total: 3,
    });

    // Lọc FOLLOW_UP
    const followUpRes = await apiAs(doctorUser).get('/api/doctor/patients?filter=FOLLOW_UP');
    expect(followUpRes.status).toBe(200);
    expect(followUpRes.body.items.map((x: { id: number }) => x.id)).toEqual([p1.id]);
    expect(followUpRes.body.total).toBe(1);

    // Lọc ALLERGY
    const allergyRes = await apiAs(doctorUser).get('/api/doctor/patients?filter=ALLERGY');
    expect(allergyRes.body.items.map((x: { id: number }) => x.id)).toEqual([p1.id]);

    // Lọc UNDECLARED
    const undeclaredRes = await apiAs(doctorUser).get('/api/doctor/patients?filter=UNDECLARED');
    expect(undeclaredRes.body.items.map((x: { id: number }) => x.id)).toEqual([p2.id]);

    // Tìm theo tên (không phân biệt hoa thường) & mã người bệnh
    const byNameRes = await apiAs(doctorUser).get('/api/doctor/patients?q=thị hoa');
    expect(byNameRes.body.items.map((x: { id: number }) => x.id)).toEqual([p1.id]);

    const byCodeRes = await apiAs(doctorUser).get('/api/doctor/patients?q=bn000002');
    expect(byCodeRes.body.items.map((x: { id: number }) => x.id)).toEqual([p2.id]);

    // Không tìm thấy trả 200 mảng rỗng
    const emptyRes = await apiAs(doctorUser).get('/api/doctor/patients?q=khongtontai');
    expect(emptyRes.status).toBe(200);
    expect(emptyRes.body.items).toEqual([]);
    expect(emptyRes.body.total).toBe(0);
  });

  it('"Khám gần nhất" chỉ tính lượt đã đến ngày, không tính lịch đặt trước', async () => {
    freezeTime('2026-12-07T09:00:00+07:00');
    const { user: doctorUser, doctor } = await createDoctor();
    const { patient: returning } = await createPatient();
    await createAppointment({
      patient: returning,
      doctor,
      date: '2026-12-01',
      status: 'PAID',
      visitStatus: 'COMPLETED',
    });
    await createAppointment({ patient: returning, doctor, date: '2026-12-10', status: 'PAID' });
    const { patient: booked } = await createPatient();
    await createAppointment({ patient: booked, doctor, date: '2026-12-09', status: 'PAID' });

    const res = await apiAs(doctorUser).get('/api/doctor/patients');

    expect(res.body.items).toMatchObject([
      { id: returning.id, lastVisitDate: '2026-12-01' },
      { id: booked.id, lastVisitDate: null },
    ]);
  });

  it('phân trang đúng 10 người mỗi trang', async () => {
    freezeTime('2026-12-07T09:00:00+07:00');
    const { user: doctorUser, doctor } = await createDoctor();

    for (let i = 1; i <= 12; i += 1) {
      const { patient } = await createPatient({
        fullName: `Bệnh nhân ${String(i).padStart(2, '0')}`,
      });
      await createAppointment({
        patient,
        doctor,
        date: '2026-12-07',
        status: 'PAID',
      });
    }

    const page1 = await apiAs(doctorUser).get('/api/doctor/patients?page=1');
    expect(page1.status).toBe(200);
    expect(page1.body.items).toHaveLength(10);
    expect(page1.body.total).toBe(12);
    expect(page1.body.page).toBe(1);

    const page2 = await apiAs(doctorUser).get('/api/doctor/patients?page=2');
    expect(page2.status).toBe(200);
    expect(page2.body.items).toHaveLength(2);
    expect(page2.body.total).toBe(12);
    expect(page2.body.page).toBe(2);
  });
});
