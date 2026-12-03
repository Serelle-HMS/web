import type { ScheduledTask } from 'node-cron';

const scheduledTasks: ScheduledTask[] = [];

export function registerCronJob(task: ScheduledTask): void {
  scheduledTasks.push(task);
}

export function initCronJobs(): void {
  // Các tác vụ nền (nhắc lịch khám, nhắc tái khám, nhắc uống thuốc) sẽ được đăng ký ở P12 và P15.
}

export function stopCronJobs(): void {
  for (const task of scheduledTasks) {
    task.stop();
  }
  scheduledTasks.length = 0;
}
