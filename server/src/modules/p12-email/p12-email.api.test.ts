import { describe, expect, it } from 'vitest';
import { runDailyReminders } from '../../jobs/reminderJob.js';
import { prisma } from '../../lib/prisma.js';
import { toDbDate } from '../../lib/time.js';
import { api, apiAs, expectApiError } from '../../test/api.js';
import {
  createAppointment,
  createDoctor,
  createPatient,
  createSpecialty,
  createUserWithoutProfile,
} from '../../test/factories.js';
import { outbox } from '../../test/mail.js';
import { freezeTime } from '../../test/time.js';

describe('p12-email — gửi thử email nhắc lịch và cron nhắc lịch hằng ngày', () => {
  describe('POST /api/appointments/:id/send-reminder', () => {
    it('kiểm tra phân quyền 401/403 (bác sĩ, BN khác, BN chưa có hồ sơ) và lỗi 400/404', async () => {
      const { user: ownerUser, patient } = await createPatient();
      const { user: otherPatientUser } = await createPatient();
      const { user: noProfileUser } = await createUserWithoutProfile();
      const { user: doctorUser, doctor } = await createDoctor();

      const paidAppt = await createAppointment({
        patient,
        doctor,
        date: '2026-12-16',
        timeSlot: '07:00',
        status: 'PAID',
      });
      const pendingAppt = await createAppointment({
        patient,
        doctor,
        date: '2026-12-17',
        timeSlot: '09:00',
        status: 'PENDING_PAYMENT',
      });
      const cancelledAppt = await createAppointment({
        patient,
        doctor,
        date: '2026-12-18',
        timeSlot: '13:00',
        status: 'CANCELLED',
        paid: true,
      });

      expectApiError(
        await api().post(`/api/appointments/${paidAppt.id}/send-reminder`),
        401,
        'UNAUTHENTICATED',
      );
      expectApiError(
        await apiAs(doctorUser).post(`/api/appointments/${paidAppt.id}/send-reminder`),
        403,
        'FORBIDDEN',
      );
      expectApiError(
        await apiAs(otherPatientUser).post(`/api/appointments/${paidAppt.id}/send-reminder`),
        403,
        'FORBIDDEN',
      );
      expectApiError(
        await apiAs(noProfileUser).post(`/api/appointments/${paidAppt.id}/send-reminder`),
        403,
        'FORBIDDEN',
      );

      expectApiError(
        await apiAs(ownerUser).post('/api/appointments/abc/send-reminder'),
        400,
        'VALIDATION_ERROR',
        ['id'],
      );
      expectApiError(
        await apiAs(ownerUser).post('/api/appointments/0/send-reminder'),
        400,
        'VALIDATION_ERROR',
        ['id'],
      );

      expectApiError(
        await apiAs(ownerUser).post('/api/appointments/999999/send-reminder'),
        404,
        'NOT_FOUND',
      );
      expectApiError(
        await apiAs(ownerUser).post(`/api/appointments/${pendingAppt.id}/send-reminder`),
        404,
        'NOT_FOUND',
      );
      expectApiError(
        await apiAs(ownerUser).post(`/api/appointments/${cancelledAppt.id}/send-reminder`),
        404,
        'NOT_FOUND',
      );
    });

    it('trả 202, gửi ngay email tiếng Việt có dấu và bấm lại nhiều lần không bị chặn trùng (skipDedupe)', async () => {
      const specialty = await createSpecialty({ name: 'Thần kinh', price: 300_000 });
      const { doctor } = await createDoctor({
        specialty,
        title: 'ThS. BS.',
        fullName: 'Trịnh Minh Khôi',
        room: 'P.205',
        floor: 'Tầng 2',
      });
      const { user: patientUser, patient } = await createPatient({
        email: 'hoathi@serelle.test',
        fullName: 'Nguyễn Thị Hoa',
      });
      const appt = await createAppointment({
        patient,
        doctor,
        date: '2026-12-16',
        timeSlot: '09:00',
        status: 'PAID',
        ticketNumber: 7,
      });

      const firstRes = await apiAs(patientUser).post(`/api/appointments/${appt.id}/send-reminder`);
      expect(firstRes.status).toBe(202);
      expect(firstRes.body).toEqual({
        sent: true,
        to: 'hoathi@serelle.test',
        appointmentId: appt.id,
      });
      expect(outbox).toHaveLength(1);
      expect(outbox[0]).toMatchObject({
        to: 'hoathi@serelle.test',
        subject: 'SERELLE · Nhắc lịch khám ngày 16/12/2026',
      });
      expect(outbox[0].html).toContain('Nguyễn Thị Hoa');
      expect(outbox[0].html).toContain('09:00 – 11:00');
      expect(outbox[0].html).toContain('Thần kinh');
      expect(outbox[0].html).toContain('ThS. BS. Trịnh Minh Khôi');
      expect(outbox[0].html).toContain('#7');

      const logsAfterFirst = await prisma.emailLog.findMany({
        where: { appointmentId: appt.id, kind: 'APPOINTMENT_REMINDER' },
      });
      expect(logsAfterFirst).toHaveLength(1);

      // Bấm nút demo lần thứ 2 -> vẫn trả 202 và gửi thêm email, không lỗi P2002
      const secondRes = await apiAs(patientUser).post(`/api/appointments/${appt.id}/send-reminder`);
      expect(secondRes.status).toBe(202);
      expect(secondRes.body).toEqual({
        sent: true,
        to: 'hoathi@serelle.test',
        appointmentId: appt.id,
      });
      expect(outbox).toHaveLength(2);
    });
  });

  describe('runDailyReminders (cron 08:00 nhắc lịch khám và tái khám trước 1 ngày)', () => {
    it('gửi đúng 1 lần cho ngày mai, bỏ qua trạng thái khác PAID, chỉ nêu ngày và chuyên khoa cho tái khám, và gửi lại khi đổi ngày tái khám', async () => {
      const neurology = await createSpecialty({ name: 'Thần kinh', price: 300_000 });
      const dermatology = await createSpecialty({ name: 'Da liễu', price: 150_000 });
      const { doctor: neuroDoctor } = await createDoctor({
        specialty: neurology,
        fullName: 'BS Thần Kinh',
      });
      const { doctor: dermDoctor } = await createDoctor({
        specialty: dermatology,
        fullName: 'BS Da Liễu',
      });
      const { patient: p1 } = await createPatient({
        email: 'p1@serelle.test',
        fullName: 'Bệnh nhân Một',
      });
      const { patient: p2 } = await createPatient({
        email: 'p2@serelle.test',
        fullName: 'Bệnh nhân Hai',
      });

      // Phiếu khám ngày mai (16/12/2026) -> PHẢI GỬI
      const tomorrowPaid = await createAppointment({
        patient: p1,
        doctor: neuroDoctor,
        date: '2026-12-16',
        timeSlot: '07:00',
        status: 'PAID',
      });

      // Phiếu ngày mai nhưng PENDING_PAYMENT và CANCELLED -> BỎ QUA
      await createAppointment({
        patient: p2,
        doctor: neuroDoctor,
        date: '2026-12-16',
        timeSlot: '09:00',
        status: 'PENDING_PAYMENT',
      });
      await createAppointment({
        patient: p2,
        doctor: neuroDoctor,
        date: '2026-12-16',
        timeSlot: '13:00',
        status: 'CANCELLED',
        paid: true,
      });

      // Phiếu hôm nay (15/12) và ngày kia (17/12) -> BỎ QUA
      await createAppointment({
        patient: p2,
        doctor: neuroDoctor,
        date: '2026-12-15',
        timeSlot: '07:00',
        status: 'PAID',
      });
      await createAppointment({
        patient: p2,
        doctor: neuroDoctor,
        date: '2026-12-17',
        timeSlot: '07:00',
        status: 'PAID',
      });

      // Lượt đã khám xong (10/12) có lịch tái khám vào ngày mai (16/12/2026) -> PHẢI GỬI
      const pastCompletedAppt = await createAppointment({
        patient: p2,
        doctor: dermDoctor,
        date: '2026-12-10',
        timeSlot: '07:00',
        status: 'PAID',
        visitStatus: 'COMPLETED',
      });
      const secretNote = 'GHI_CHU_BI_MAT_KHONG_DUOC_LO';
      await prisma.examResult.create({
        data: {
          appointmentId: pastCompletedAppt.id,
          resultText: secretNote,
          followUpDate: toDbDate('2026-12-16'),
        },
      });

      freezeTime('2026-12-15T08:00:00+07:00');
      const firstRun = await runDailyReminders();

      expect(firstRun).toEqual({
        appointmentRemindersSent: 1,
        appointmentRemindersSkipped: 0,
        followUpRemindersSent: 1,
        followUpRemindersSkipped: 0,
      });
      expect(outbox).toHaveLength(2);

      const apptMail = outbox.find((m) => m.to === 'p1@serelle.test');
      expect(apptMail).toBeDefined();
      expect(apptMail?.subject).toBe('SERELLE · Nhắc lịch khám ngày 16/12/2026');

      const followUpMail = outbox.find((m) => m.to === 'p2@serelle.test');
      expect(followUpMail).toBeDefined();
      expect(followUpMail?.subject).toBe('SERELLE · Nhắc lịch tái khám ngày 16/12/2026');
      expect(followUpMail?.html).toContain('16/12/2026');
      expect(followUpMail?.html).toContain('Da liễu');
      expect(followUpMail?.html).not.toContain(secretNote);

      const apptLogs = await prisma.emailLog.findMany({
        where: { appointmentId: tomorrowPaid.id, kind: 'APPOINTMENT_REMINDER' },
      });
      expect(apptLogs).toHaveLength(1);

      // Chạy lại cùng ngày 15/12 -> phải bỏ qua cả 2 do đã có EmailLog
      const secondRun = await runDailyReminders();
      expect(secondRun).toEqual({
        appointmentRemindersSent: 0,
        appointmentRemindersSkipped: 1,
        followUpRemindersSent: 0,
        followUpRemindersSkipped: 1,
      });
      expect(outbox).toHaveLength(2);

      // Mục 5.28: Bác sĩ đổi ngày tái khám sang 18/12/2026 -> ngày 17/12 nhắc lại theo ngày mới
      await prisma.examResult.update({
        where: { appointmentId: pastCompletedAppt.id },
        data: { followUpDate: toDbDate('2026-12-18') },
      });

      freezeTime('2026-12-17T08:00:00+07:00');
      const thirdRun = await runDailyReminders();
      expect(thirdRun).toEqual({
        appointmentRemindersSent: 0,
        appointmentRemindersSkipped: 0,
        followUpRemindersSent: 1,
        followUpRemindersSkipped: 0,
      });
      expect(outbox).toHaveLength(3);
      expect(outbox[2].subject).toBe('SERELLE · Nhắc lịch tái khám ngày 18/12/2026');
      expect(outbox[2].html).toContain('18/12/2026');
      expect(outbox[2].html).toContain('Da liễu');
      expect(outbox[2].html).not.toContain(secretNote);
    });
  });
});
