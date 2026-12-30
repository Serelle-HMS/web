import { dispatchAppointmentReminder } from '../lib/appointment-reminder.js';
import { schedule, type ScheduledTask } from 'node-cron';
import { REMINDER_SEND_HOUR } from '../config/rules.js';
import {
  buildAppointmentReminderEmail,
  buildFollowUpReminderEmail,
  sendEmail,
} from '../lib/email.js';
import { prisma } from '../lib/prisma.js';
import { addDays, todayVN, toDbDate, VN_TIMEZONE, type dayjs } from '../lib/time.js';

export interface ReminderBatchCount {
  sent: number;
  skipped: number;
}

export interface DailyRemindersResult {
  appointmentRemindersSent: number;
  appointmentRemindersSkipped: number;
  followUpRemindersSent: number;
  followUpRemindersSkipped: number;
}

export function buildDailyCronExpression(hourMinute: string = REMINDER_SEND_HOUR): string {
  const match = /^(\d{2}):(\d{2})$/.exec(hourMinute.trim());
  if (!match) {
    throw new RangeError(`Giờ chạy cron không hợp lệ (cần HH:mm): ${hourMinute}`);
  }
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    throw new RangeError(`Giờ chạy cron vượt quá giới hạn: ${hourMinute}`);
  }
  return `${minute} ${hour} * * *`;
}

export async function sendTomorrowAppointmentReminders(
  now?: dayjs.ConfigType,
): Promise<ReminderBatchCount> {
  const tomorrow = addDays(todayVN(now), 1);
  const tomorrowDbDate = toDbDate(tomorrow);

  const appointments = await prisma.appointment.findMany({
    where: {
      date: tomorrowDbDate,
      status: 'PAID',
    },
    include: {
      patient: {
        include: {
          user: { select: { email: true } },
        },
      },
      doctor: {
        include: { specialty: true },
      },
    },
    orderBy: { id: 'asc' },
  });

  let sent = 0;
  let skipped = 0;

  for (const appt of appointments) {
    const emailContent = buildAppointmentReminderEmail({
      patientName: appt.patient.fullName,
      ticketNumber: appt.ticketNumber,
      date: tomorrow,
      timeSlot: appt.timeSlot,
      specialtyName: appt.doctor.specialty.name,
      doctorTitle: appt.doctor.title,
      doctorName: appt.doctor.fullName,
      room: appt.doctor.room,
      floor: appt.doctor.floor,
    });

    const status = await dispatchAppointmentReminder({
      to: appt.patient.user.email,
      appointmentId: appt.id,
      refDate: toDbDate(tomorrow),
      subject: emailContent.subject,
      html: emailContent.html,
    });

    if (status === 'sent') {
      sent += 1;
    } else if (status === 'already_sent' || status === 'sending') {
      skipped += 1;
    }
  }

  return { sent, skipped };
}

export async function sendTomorrowFollowUpReminders(
  now?: dayjs.ConfigType,
): Promise<ReminderBatchCount> {
  const tomorrow = addDays(todayVN(now), 1);
  const tomorrowDbDate = toDbDate(tomorrow);

  const examResults = await prisma.examResult.findMany({
    where: {
      followUpDate: tomorrowDbDate,
      appointment: { status: 'PAID' },
    },
    include: {
      appointment: {
        include: {
          patient: {
            include: {
              user: { select: { email: true } },
            },
          },
          doctor: {
            include: { specialty: true },
          },
        },
      },
    },
    orderBy: { id: 'asc' },
  });

  let sent = 0;
  let skipped = 0;

  for (const row of examResults) {
    const emailContent = buildFollowUpReminderEmail({
      patientName: row.appointment.patient.fullName,
      followUpDate: tomorrow,
      specialtyName: row.appointment.doctor.specialty.name,
    });

    const result = await sendEmail({
      kind: 'FOLLOW_UP_REMINDER',
      to: row.appointment.patient.user.email,
      appointmentId: row.appointmentId,
      refDate: tomorrow,
      subject: emailContent.subject,
      html: emailContent.html,
    });

    if (result.sent) {
      sent += 1;
    } else if (result.skipped) {
      skipped += 1;
    }
  }

  return { sent, skipped };
}

export async function runDailyReminders(now?: dayjs.ConfigType): Promise<DailyRemindersResult> {
  const appointmentBatch = await sendTomorrowAppointmentReminders(now);
  const followUpBatch = await sendTomorrowFollowUpReminders(now);

  return {
    appointmentRemindersSent: appointmentBatch.sent,
    appointmentRemindersSkipped: appointmentBatch.skipped,
    followUpRemindersSent: followUpBatch.sent,
    followUpRemindersSkipped: followUpBatch.skipped,
  };
}

export function createDailyReminderCronJob(): ScheduledTask {
  return schedule(
    buildDailyCronExpression(REMINDER_SEND_HOUR),
    () => {
      void runDailyReminders().catch((err) => {
        console.error('[jobs] Lỗi chạy cron nhắc lịch hằng ngày:', err);
      });
    },
    {
      timezone: VN_TIMEZONE,
      name: 'daily-reminders',
    },
  );
}
