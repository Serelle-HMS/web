import { schedule, type ScheduledTask } from 'node-cron';
import { createMedicationReminderCronJob } from './medicationReminderJob.js';
import { createDailyReminderCronJob } from './reminderJob.js';

import { prisma } from '../lib/prisma.js';

const scheduledTasks: ScheduledTask[] = [];

export function registerCronJob(task: ScheduledTask): void {
  scheduledTasks.push(task);
}

export function initCronJobs(): void {
  if (scheduledTasks.length > 0) {
    return;
  }
  registerCronJob(
    schedule(
      '* * * * *',
      async () => {
        try {
          await prisma.appointment.updateMany({
            where: { status: 'PENDING_PAYMENT', holdExpiresAt: { lte: new Date() } },
            data: { status: 'EXPIRED' },
          });
        } catch {
          console.error('[jobs] Không cập nhật được phiếu đã hết hạn giữ chỗ.');
        }
      },
      { noOverlap: true },
    ),
  );
  registerCronJob(createDailyReminderCronJob());
  registerCronJob(createMedicationReminderCronJob());
}

export function stopCronJobs(): void {
  for (const task of scheduledTasks) {
    task.stop();
  }
  scheduledTasks.length = 0;
}
