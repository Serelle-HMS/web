import { sendEmail, type SendEmailInput } from './email.js';
import { prisma } from './prisma.js';

export type ReminderDeliveryStatus = 'sent' | 'already_sent' | 'failed' | 'sending';

type Reminder = Pick<SendEmailInput, 'to' | 'subject' | 'html'> & {
  appointmentId: number;
  refDate: Date;
};

// Nút gửi và cron dùng chung khóa và EmailLog để một phiếu chỉ gửi một lần.
export function dispatchAppointmentReminder(reminder: Reminder): Promise<ReminderDeliveryStatus> {
  return prisma.$transaction(
    async (tx) => {
      const [lock] = await tx.$queryRaw<{ acquired: boolean }[]>`
        SELECT pg_try_advisory_xact_lock(hashtext(${`appointment-reminder:${reminder.appointmentId}`})) AS acquired`;
      if (!lock?.acquired) return 'sending';

      const kind = 'APPOINTMENT_REMINDER';
      const existing = await tx.emailLog.findFirst({
        where: { kind, appointmentId: reminder.appointmentId, refDate: reminder.refDate },
        select: { id: true },
      });
      if (existing) return 'already_sent';

      const result = await sendEmail({ ...reminder, kind, skipDedupe: true }, tx);
      return result.sent ? 'sent' : 'failed';
    },
    { timeout: 35_000 },
  );
}
