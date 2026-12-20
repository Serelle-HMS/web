import { describe, expect, it } from 'vitest';
import { runMedicationReminders } from '../../jobs/medicationReminderJob.js';
import { prisma } from '../../lib/prisma.js';
import { api, apiAs, expectApiError } from '../../test/api.js';
import { createAppointment, createDoctor, createPatient } from '../../test/factories.js';
import { outbox } from '../../test/mail.js';
import { freezeTime } from '../../test/time.js';

describe('p15-reminders — nhắc uống thuốc và cron chạy mỗi phút', () => {
  it('kiểm tra phân quyền 401/403 trên các API nhắc uống thuốc', async () => {
    const { user: doctorUser } = await createDoctor();

    expectApiError(await api().get('/api/me/medication-reminders'), 401, 'UNAUTHENTICATED');
    expectApiError(
      await api().post('/api/me/medication-reminders').send({}),
      401,
      'UNAUTHENTICATED',
    );
    expectApiError(
      await api().post('/api/me/medication-reminders/send-test'),
      401,
      'UNAUTHENTICATED',
    );
    expectApiError(await apiAs(doctorUser).get('/api/me/medication-reminders'), 403, 'FORBIDDEN');
    expectApiError(
      await apiAs(doctorUser).post('/api/me/medication-reminders/send-test'),
      403,
      'FORBIDDEN',
    );
  });

  it('thêm, xem (kèm latestPrescription có kê thuốc), giữ nguyên bản chụp khi bác sĩ sửa đơn, bật/tắt, xóa và gửi thử', async () => {
    freezeTime('2026-12-07T08:00:00+07:00');
    const { doctor } = await createDoctor();
    const { user: p1User, patient: p1 } = await createPatient();
    const { user: p2User, patient: p2 } = await createPatient();

    // Lượt khám 1 có kê thuốc
    const appt1 = await createAppointment({
      patient: p1,
      doctor,
      date: '2026-12-04',
      status: 'PAID',
      visitStatus: 'COMPLETED',
    });
    const exam1 = await prisma.examResult.create({
      data: {
        appointmentId: appt1.id,
        resultText: 'Viêm dạ dày nhẹ.',
        prescriptionItems: {
          create: [
            {
              name: 'Esomeprazole 20mg',
              dosage: '1 viên/ngày',
              instructions: 'Uống trước ăn sáng 30 phút',
              sortOrder: 0,
            },
            {
              name: 'Phosphalugel',
              dosage: '1 gói khi đau',
              instructions: 'Uống sau ăn 1 giờ',
              sortOrder: 1,
            },
          ],
        },
      },
      include: { prescriptionItems: true },
    });

    // Lượt khám 2 gần hơn nhưng KHÔNG kê thuốc -> latestPrescription vẫn phải trả lượt khám 1 (mục 5.7)
    const appt2 = await createAppointment({
      patient: p1,
      doctor,
      date: '2026-12-07',
      status: 'PAID',
      visitStatus: 'COMPLETED',
    });
    await prisma.examResult.create({
      data: {
        appointmentId: appt2.id,
        resultText: 'Khám kiểm tra, không cần dùng thuốc.',
      },
    });

    // Đơn thuốc của bệnh nhân khác -> không được chọn (400 VALIDATION_ERROR)
    const otherAppt = await createAppointment({
      patient: p2,
      doctor,
      date: '2026-12-04',
      status: 'PAID',
      visitStatus: 'COMPLETED',
    });
    const otherExam = await prisma.examResult.create({
      data: {
        appointmentId: otherAppt.id,
        resultText: 'Đơn người khác.',
        prescriptionItems: {
          create: [{ name: 'Paracetamol 500mg', dosage: '1 viên', instructions: 'Khi sốt' }],
        },
      },
      include: { prescriptionItems: true },
    });

    expectApiError(
      await apiAs(p1User)
        .post('/api/me/medication-reminders')
        .send({
          appointmentId: otherAppt.id,
          time: '08:00',
          prescriptionItemIds: [otherExam.prescriptionItems[0].id],
        }),
      400,
      'VALIDATION_ERROR',
      ['prescriptionItemIds'],
    );

    // Chưa có lịch nhắc nào đang bật -> send-test trả 404
    expectApiError(
      await apiAs(p1User).post('/api/me/medication-reminders/send-test'),
      404,
      'NOT_FOUND',
    );

    // Tạo lịch nhắc 08:00 với 1 thuốc của mình
    const med1 = exam1.prescriptionItems[0];
    const createRes = await apiAs(p1User)
      .post('/api/me/medication-reminders')
      .send({
        appointmentId: appt1.id,
        time: '08:00',
        prescriptionItemIds: [med1.id],
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body).toEqual({
      id: expect.any(Number),
      time: '08:00',
      enabled: true,
      appointmentId: appt1.id,
      medications: [
        {
          name: 'Esomeprazole 20mg',
          dosage: '1 viên/ngày',
          instructions: 'Uống trước ăn sáng 30 phút',
        },
      ],
    });
    const reminderId = createRes.body.id as number;

    // Bác sĩ sửa đơn thuốc gốc -> bản chụp trong lịch nhắc KHÔNG bị đổi
    await prisma.prescriptionItem.update({
      where: { id: med1.id },
      data: { name: 'Omeprazole 40mg' },
    });

    const listRes = await apiAs(p1User).get('/api/me/medication-reminders');
    expect(listRes.status).toBe(200);
    expect(listRes.body.latestPrescription).toMatchObject({
      appointmentId: appt1.id,
      date: '2026-12-04',
    });
    expect(listRes.body.items[0].medications[0].name).toBe('Esomeprazole 20mg');

    // Gửi thử email nhắc thuốc ngay -> 202 và có email trong outbox
    const testRes = await apiAs(p1User).post('/api/me/medication-reminders/send-test');
    expect(testRes.status).toBe(202);
    expect(outbox).toHaveLength(1);
    expect(outbox[0].to).toBe(p1User.email);
    expect(outbox[0].html).toContain('Esomeprazole 20mg');

    // Người khác không được bật/tắt hoặc xóa lịch của p1
    expectApiError(
      await apiAs(p2User)
        .patch(`/api/me/medication-reminders/${reminderId}`)
        .send({ enabled: false }),
      403,
      'FORBIDDEN',
    );
    expectApiError(
      await apiAs(p2User).delete(`/api/me/medication-reminders/${reminderId}`),
      403,
      'FORBIDDEN',
    );

    // Tắt lịch nhắc -> 200 enabled: false
    const disableRes = await apiAs(p1User)
      .patch(`/api/me/medication-reminders/${reminderId}`)
      .send({ enabled: false });
    expect(disableRes.status).toBe(200);
    expect(disableRes.body.enabled).toBe(false);

    // Xóa lịch nhắc -> 204, gọi lại 404
    const delRes = await apiAs(p1User).delete(`/api/me/medication-reminders/${reminderId}`);
    expect(delRes.status).toBe(204);

    expectApiError(
      await apiAs(p1User).delete(`/api/me/medication-reminders/${reminderId}`),
      404,
      'NOT_FOUND',
    );
  });

  it('cron runMedicationReminders gửi đúng giờ VN, tạo thông báo MEDICATION_REMINDER, không gửi trùng trong ngày và bỏ qua lịch tắt', async () => {
    const { doctor } = await createDoctor();
    const { user, patient } = await createPatient();
    const appt = await createAppointment({
      patient,
      doctor,
      date: '2026-12-04',
      status: 'PAID',
      visitStatus: 'COMPLETED',
    });

    const activeReminder = await prisma.medicationReminder.create({
      data: {
        patientId: patient.id,
        appointmentId: appt.id,
        time: '08:00',
        enabled: true,
        medications: [
          { name: 'Esomeprazole 20mg', dosage: '1 viên/ngày', instructions: 'Trước ăn 30 phút' },
        ],
      },
    });
    await prisma.medicationReminder.create({
      data: {
        patientId: patient.id,
        appointmentId: appt.id,
        time: '08:00',
        enabled: false,
        medications: [{ name: 'Thuốc đã tắt', dosage: '1 viên', instructions: '' }],
      },
    });

    // Đúng 08:00 giờ VN lần 1 -> gửi 1 email và tạo 1 thông báo
    const run1 = await runMedicationReminders('2026-12-07T08:00:00+07:00');
    expect(run1).toEqual({ sent: 1, skipped: 0 });
    expect(outbox).toHaveLength(1);
    expect(outbox[0].to).toBe(user.email);
    expect(outbox[0].html).toContain('Esomeprazole 20mg');

    const notifications = await prisma.notification.findMany({ where: { patientId: patient.id } });
    expect(notifications).toHaveLength(1);
    expect(notifications[0]).toMatchObject({
      type: 'MEDICATION_REMINDER',
      targetType: 'REMINDER',
      targetId: activeReminder.id,
    });

    // Chạy lại cùng ngày 08:00 -> bị dedupe (skipped: 1, không gửi thêm email hay notification)
    const run2 = await runMedicationReminders('2026-12-07T08:00:30+07:00');
    expect(run2).toEqual({ sent: 0, skipped: 1 });
    expect(outbox).toHaveLength(1);
  });
});
