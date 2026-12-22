import type { ScheduledTask } from 'node-cron';
import { createMedicationReminderCronJob } from './medicationReminderJob.js';
import { createDailyReminderCronJob } from './reminderJob.js';

const scheduledTasks: ScheduledTask[] = [];

export function registerCronJob(task: ScheduledTask): void {
  scheduledTasks.push(task);
}

export function initCronJobs(): void {
  if (scheduledTasks.length > 0) {
    return;
  }
  registerCronJob(createDailyReminderCronJob());
  registerCronJob(createMedicationReminderCronJob());
}

export function stopCronJobs(): void {
  for (const task of scheduledTasks) {
    task.stop();
  }
  scheduledTasks.length = 0;
}
