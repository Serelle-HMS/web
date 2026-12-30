import { Prisma } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CLINIC_INFO } from '../../config/clinic.js';
import { initCronJobs, stopCronJobs } from '../../jobs/index.js';
import { buildDailyCronExpression, runDailyReminders } from '../../jobs/reminderJob.js';
import {
  buildAppointmentReminderEmail,
  buildBookingConfirmedEmail,
  buildCancelledEmail,
  buildFollowUpNoticeEmail,
  buildFollowUpReminderEmail,
  buildMedicationReminderEmail,
  EMAIL_TEMPLATES,
  sendEmail,
} from '../../lib/email.js';
import { toDbDate } from '../../lib/time.js';
import { sendReminderParamsSchema } from './schema.js';
import { sendAppointmentReminderDemo } from './service.js';

const { prisma, sendMailMock } = vi.hoisted(() => ({
  prisma: {
    $transaction: vi.fn(),
    $queryRaw: vi.fn(),
    appointment: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
    },
    examResult: {
      findMany: vi.fn(),
    },
    emailLog: {
      findFirst: vi.fn(),
      create: vi.fn(),
    },
  },
  sendMailMock: vi.fn(),
}));

vi.mock('../../lib/prisma.js', () => ({ prisma }));
vi.mock('../../lib/mailer.js', () => ({
  mailer: {},
  sendMail: sendMailMock,
}));

beforeEach(() => {
  vi.resetAllMocks();
  stopCronJobs();
  prisma.$transaction.mockImplementation((work) => work(prisma));
  prisma.$queryRaw.mockResolvedValue([{ acquired: true }]);
  sendMailMock.mockResolvedValue({ messageId: 'mock-msg-1' });
  prisma.emailLog.create.mockResolvedValue({ id: 1 });
});

describe('sendReminderParamsSchema', () => {
  it('chấp nhận ID số nguyên dương', () => {
    expect(sendReminderParamsSchema.parse({ id: '15' })).toEqual({ id: 15 });
  });

  it.each(['0', '-2', '1.5', 'abc'])('từ chối ID không hợp lệ %s', (id) => {
    expect(sendReminderParamsSchema.safeParse({ id }).success).toBe(false);
  });
});

describe('EMAIL_TEMPLATES và các builder tiếng Việt', () => {
  it('có đủ 6 mẫu EmailKind bằng tiếng Việt có dấu và thông tin phòng khám', () => {
    const kinds = [
      'BOOKING_CONFIRMED',
      'CANCELLED',
      'APPOINTMENT_REMINDER',
      'FOLLOW_UP_NOTICE',
      'FOLLOW_UP_REMINDER',
      'MEDICATION_REMINDER',
    ] as const;

    for (const kind of kinds) {
      expect(EMAIL_TEMPLATES[kind].subject).toContain('SERELLE');
      expect(EMAIL_TEMPLATES[kind].html).toContain(CLINIC_INFO.name);
      expect(EMAIL_TEMPLATES[kind].html).toContain(CLINIC_INFO.address);
    }
  });

  it('thoát ký tự HTML nguy hiểm và định dạng ngày/giờ/tiền chuẩn Việt Nam', () => {
    const booking = buildBookingConfirmedEmail({
      patientName: 'Nguyễn <script>alert(1)</script> An',
      ticketNumber: 3,
      date: '2026-12-16',
      timeSlot: '07:00',
      specialtyName: 'Thần kinh',
      doctorTitle: 'ThS. BS.',
      doctorName: 'Trịnh Minh Khôi',
      room: 'P.205',
      floor: 'Tầng 2',
      price: 300_000,
      invoiceNumber: 'HD-2026-000003',
    });

    expect(booking.subject).toBe('SERELLE · Xác nhận đặt lịch khám ngày 16/12/2026');
    expect(booking.html).not.toContain('<script>');
    expect(booking.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(booking.html).toContain('07:00 – 09:00');
    expect(booking.html).toContain('#3');
    expect(booking.html).toContain('300.000 đ');
    expect(booking.html).toContain('HD-2026-000003');

    const cancelled = buildCancelledEmail({
      patientName: 'Trần Bình',
      date: toDbDate('2026-12-16'),
      timeSlot: '09:00',
      specialtyName: 'Nội tổng quát',
      doctorName: 'Lê Minh',
      refundAmount: 150_000,
    });
    expect(cancelled.subject).toContain('16/12/2026');
    expect(cancelled.html).toContain('09:00 – 11:00');
    expect(cancelled.html).toContain('150.000 đ');

    const reminder = buildAppointmentReminderEmail({
      patientName: 'Trần Bình',
      ticketNumber: 5,
      date: '2026-12-16',
      timeSlot: '13:00',
      specialtyName: 'Tim mạch',
      doctorTitle: 'BS.',
      doctorName: 'Nguyễn An',
      room: 'P.102',
    });
    expect(reminder.subject).toContain('16/12/2026');
    expect(reminder.html).toContain('13:00 – 15:00');
    expect(reminder.html).toContain('#5');

    const medReminder = buildMedicationReminderEmail({
      patientName: 'Trần Bình',
      time: '08:00',
      medications: [{ name: 'Paracetamol 500mg', dosage: '1 viên', instructions: 'Uống sau ăn' }],
    });
    expect(medReminder.subject).toBe('SERELLE · Nhắc uống thuốc lúc 08:00');
    expect(medReminder.html).toContain('Paracetamol 500mg');
    expect(medReminder.html).toContain('Uống sau ăn');
  });

  it('email thông báo và nhắc tái khám chỉ nêu ngày và chuyên khoa', () => {
    const notice = buildFollowUpNoticeEmail({
      patientName: 'Lê Thị Mai',
      followUpDate: '2026-12-23',
      specialtyName: 'Da liễu',
    });
    expect(notice.subject).toContain('23/12/2026');
    expect(notice.html).toContain('23/12/2026');
    expect(notice.html).toContain('Da liễu');
    expect(notice.html).not.toContain('chẩn đoán');

    const reminder = buildFollowUpReminderEmail({
      patientName: 'Lê Thị Mai',
      followUpDate: toDbDate('2026-12-23'),
      specialtyName: 'Da liễu',
    });
    expect(reminder.subject).toContain('23/12/2026');
    expect(reminder.html).toContain('23/12/2026');
    expect(reminder.html).toContain('Da liễu');
    expect(reminder.html).not.toContain('chẩn đoán');
  });
});

describe('sendEmail', () => {
  it('chặn gửi trùng khi skipDedupe=false và vẫn gửi khi skipDedupe=true', async () => {
    prisma.emailLog.findFirst.mockResolvedValue({ id: 99 });

    const skippedRes = await sendEmail({
      kind: 'APPOINTMENT_REMINDER',
      to: 'bn@serelle.test',
      appointmentId: 10,
      refDate: '2026-12-16',
      subject: 'Test',
      html: '<p>Test</p>',
    });

    expect(skippedRes).toEqual({ sent: false, skipped: true });
    expect(sendMailMock).not.toHaveBeenCalled();

    const p2002 = new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
      code: 'P2002',
      clientVersion: '6.6.0',
    });
    prisma.emailLog.create.mockRejectedValueOnce(p2002);

    const demoRes = await sendEmail({
      kind: 'APPOINTMENT_REMINDER',
      to: 'bn@serelle.test',
      appointmentId: 10,
      refDate: '2026-12-16',
      subject: 'Test',
      html: '<p>Test</p>',
      skipDedupe: true,
    });

    expect(demoRes).toEqual({ sent: true, skipped: false });
    expect(sendMailMock).toHaveBeenCalledTimes(1);
  });

  it('bắt lỗi P2002 khi skipDedupe=false và lỗi SMTP mà không ném ngoại lệ', async () => {
    prisma.emailLog.findFirst.mockResolvedValue(null);
    const p2002 = new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
      code: 'P2002',
      clientVersion: '6.6.0',
    });
    prisma.emailLog.create.mockRejectedValueOnce(p2002);

    const raceRes = await sendEmail({
      kind: 'APPOINTMENT_REMINDER',
      to: 'bn@serelle.test',
      appointmentId: 10,
      refDate: '2026-12-16',
      subject: 'Test',
      html: '<p>Test</p>',
    });
    expect(raceRes).toEqual({ sent: false, skipped: true });

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    sendMailMock.mockRejectedValueOnce(new Error('SMTP connection refused'));

    const errRes = await sendEmail({
      kind: 'APPOINTMENT_REMINDER',
      to: 'bn@serelle.test',
      appointmentId: 10,
      refDate: '2026-12-16',
      subject: 'Test',
      html: '<p>Test</p>',
    });
    expect(errRes).toEqual({ sent: false, skipped: false });
    consoleSpy.mockRestore();
  });

  it('thư bị bỏ qua vì địa chỉ mẫu thì không báo đã gửi và không ghi EmailLog', async () => {
    prisma.emailLog.findFirst.mockResolvedValue(null);
    sendMailMock.mockResolvedValue(null);

    const res = await sendEmail({
      kind: 'APPOINTMENT_REMINDER',
      to: 'bn@serelle.test',
      appointmentId: 10,
      refDate: '2026-12-16',
      subject: 'Test',
      html: '<p>Test</p>',
    });

    expect(res).toEqual({ sent: false, skipped: true });
    expect(prisma.emailLog.create).not.toHaveBeenCalled();
  });
});

describe('sendAppointmentReminderDemo', () => {
  const paidRow = {
    id: 12,
    patientId: 3,
    date: toDbDate('2026-12-16'),
    timeSlot: '07:00',
    status: 'PAID',
    ticketNumber: 4,
    patient: {
      fullName: 'Nguyễn Văn A',
      user: { email: 'a@serelle.test' },
    },
    doctor: {
      fullName: 'Trần B',
      title: 'BS.',
      room: 'P.101',
      floor: 'Tầng 1',
      specialty: { name: 'Nội tổng quát' },
    },
  };

  it('ném NOT_FOUND khi không có phiếu hoặc phiếu chưa thanh toán / đã hủy', async () => {
    prisma.appointment.findUnique.mockResolvedValueOnce(null);
    await expect(sendAppointmentReminderDemo(3, 999)).rejects.toMatchObject({
      code: 'NOT_FOUND',
      status: 404,
    });

    prisma.appointment.findUnique.mockResolvedValueOnce({ ...paidRow, status: 'PENDING_PAYMENT' });
    await expect(sendAppointmentReminderDemo(3, 12)).rejects.toMatchObject({
      code: 'NOT_FOUND',
      status: 404,
    });

    prisma.appointment.findUnique.mockResolvedValueOnce({ ...paidRow, status: 'CANCELLED' });
    await expect(sendAppointmentReminderDemo(3, 12)).rejects.toMatchObject({
      code: 'NOT_FOUND',
      status: 404,
    });
  });

  it('ném FORBIDDEN khi bệnh nhân khác hoặc chưa có hồ sơ gọi', async () => {
    prisma.appointment.findUnique.mockResolvedValue(paidRow);

    await expect(sendAppointmentReminderDemo(null, 12)).rejects.toMatchObject({
      code: 'FORBIDDEN',
      status: 403,
    });
    await expect(sendAppointmentReminderDemo(99, 12)).rejects.toMatchObject({
      code: 'FORBIDDEN',
      status: 403,
    });
  });

  it('gửi email nhắc cho chủ phiếu đã thanh toán và ghi nhận kết quả', async () => {
    prisma.appointment.findUnique.mockResolvedValue(paidRow);

    const res = await sendAppointmentReminderDemo(3, 12);
    expect(res).toEqual({
      sent: true,
      status: 'sent',
      appointmentId: 12,
    });
    expect(prisma.emailLog.findFirst).toHaveBeenCalled();
    expect(sendMailMock).toHaveBeenCalledTimes(1);
    expect(sendMailMock).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'a@serelle.test',
        subject: 'SERELLE · Nhắc lịch khám ngày 16/12/2026',
      }),
    );
  });
  it('lỗi SMTP không ghi log gửi thành công, lần thử lại có thể gửi', async () => {
    prisma.appointment.findUnique.mockResolvedValue(paidRow);
    sendMailMock.mockRejectedValueOnce(new Error('SMTP error'));
    await expect(sendAppointmentReminderDemo(3, 12)).resolves.toMatchObject({
      status: 'failed',
      sent: false,
    });
    expect(prisma.emailLog.create).not.toHaveBeenCalled();
    await expect(sendAppointmentReminderDemo(3, 12)).resolves.toMatchObject({
      status: 'sent',
      sent: true,
    });
    expect(prisma.emailLog.create).toHaveBeenCalledTimes(1);
  });
});

describe('reminderJob và cron lifecycle', () => {
  it('tạo biểu thức cron đúng từ REMINDER_SEND_HOUR và kiểm tra giá trị sai', () => {
    expect(buildDailyCronExpression('08:00')).toBe('0 8 * * *');
    expect(buildDailyCronExpression('07:30')).toBe('30 7 * * *');
    expect(() => buildDailyCronExpression('25:00')).toThrow(RangeError);
    expect(() => buildDailyCronExpression('abc')).toThrow(RangeError);
  });

  it('runDailyReminders truy vấn ngày mai theo giờ VN và đếm sent/skipped chính xác', async () => {
    prisma.appointment.findMany.mockResolvedValue([
      {
        id: 1,
        date: toDbDate('2026-12-16'),
        timeSlot: '07:00',
        ticketNumber: 1,
        patient: { fullName: 'Bệnh nhân 1', user: { email: 'p1@serelle.test' } },
        doctor: {
          fullName: 'BS Một',
          title: 'BS.',
          room: 'P.101',
          floor: 'Tầng 1',
          specialty: { name: 'Nội tổng quát' },
        },
      },
      {
        id: 2,
        date: toDbDate('2026-12-16'),
        timeSlot: '09:00',
        ticketNumber: 2,
        patient: { fullName: 'Bệnh nhân 2', user: { email: 'p2@serelle.test' } },
        doctor: {
          fullName: 'BS Hai',
          title: 'BS.',
          room: 'P.102',
          floor: 'Tầng 1',
          specialty: { name: 'Tim mạch' },
        },
      },
    ]);

    prisma.examResult.findMany.mockResolvedValue([
      {
        id: 50,
        appointmentId: 10,
        followUpDate: toDbDate('2026-12-16'),
        appointment: {
          patient: { fullName: 'Bệnh nhân 3', user: { email: 'p3@serelle.test' } },
          doctor: { specialty: { name: 'Da liễu' } },
        },
      },
    ]);

    // Phiếu 1 chưa gửi, phiếu 2 đã gửi trước đó, tái khám 10 chưa gửi
    prisma.emailLog.findFirst
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: 777 })
      .mockResolvedValueOnce(null);

    const summary = await runDailyReminders('2026-12-15T08:00:00+07:00');
    expect(summary).toEqual({
      appointmentRemindersSent: 1,
      appointmentRemindersSkipped: 1,
      followUpRemindersSent: 1,
      followUpRemindersSkipped: 0,
    });

    expect(prisma.appointment.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { date: toDbDate('2026-12-16'), status: 'PAID' },
      }),
    );
    expect(prisma.examResult.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { followUpDate: toDbDate('2026-12-16'), appointment: { status: 'PAID' } },
      }),
    );
    expect(sendMailMock).toHaveBeenCalledTimes(2);
  });

  it('initCronJobs đăng ký một lần và stopCronJobs dọn sạch tác vụ', () => {
    initCronJobs();
    initCronJobs();
    stopCronJobs();
  });
});
