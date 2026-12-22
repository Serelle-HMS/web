import { schedule, type ScheduledTask } from 'node-cron';
import { buildMedicationReminderEmail, sendEmail } from '../lib/email.js';
import { createNotification, NOTIFICATION_TEMPLATES } from '../lib/notify.js';
import { prisma } from '../lib/prisma.js';
import { nowVN, todayVN, VN_TIMEZONE, type dayjs } from '../lib/time.js';
import { parseMedicationSnapshots } from '../modules/p15-reminders/service.js';

export interface MedicationReminderRunResult {
  sent: number;
  skipped: number;
}

/**
 * Mục 5.8 & 5.15: Chạy mỗi phút theo giờ Việt Nam, gửi email và tạo thông báo
 * cho mọi lịch nhắc uống thuốc đang bật trùng đúng HH:mm, chống trùng trong cùng ngày qua EmailLog.
 */
export async function runMedicationReminders(
  now?: dayjs.ConfigType,
): Promise<MedicationReminderRunResult> {
  const currentTime = nowVN(now).format('HH:mm');
  const today = todayVN(now);

  const reminders = await prisma.medicationReminder.findMany({
    where: {
      enabled: true,
      time: currentTime,
    },
    include: {
      patient: {
        select: {
          id: true,
          fullName: true,
          user: {
            select: {
              email: true,
            },
          },
        },
      },
    },
    orderBy: { id: 'asc' },
  });

  let sent = 0;
  let skipped = 0;

  for (const reminder of reminders) {
    const medications = parseMedicationSnapshots(reminder.medications);
    if (medications.length === 0) continue;

    const emailContent = buildMedicationReminderEmail({
      patientName: reminder.patient.fullName,
      time: reminder.time,
      medications,
    });

    const result = await sendEmail({
      kind: 'MEDICATION_REMINDER',
      to: reminder.patient.user.email,
      medicationReminderId: reminder.id,
      refDate: today,
      subject: emailContent.subject,
      html: emailContent.html,
    });

    if (result.sent) {
      sent += 1;
      const medNames = medications.map((m) => m.name).join(', ');
      await createNotification({
        patientId: reminder.patientId,
        type: 'MEDICATION_REMINDER',
        title: NOTIFICATION_TEMPLATES.MEDICATION_REMINDER.title,
        body: `Đã đến giờ uống thuốc lúc ${reminder.time}: ${medNames}.`,
        targetType: NOTIFICATION_TEMPLATES.MEDICATION_REMINDER.targetType,
        targetId: reminder.id,
      });
    } else if (result.skipped) {
      skipped += 1;
    }
  }

  return { sent, skipped };
}

export function createMedicationReminderCronJob(): ScheduledTask {
  return schedule(
    '* * * * *',
    () => {
      void runMedicationReminders().catch((err) => {
        console.error('[jobs] Lỗi chạy cron nhắc uống thuốc:', err);
      });
    },
    {
      timezone: VN_TIMEZONE,
      name: 'medication-reminders',
    },
  );
}
