import { vi } from 'vitest';

// Ví dụ: freezeTime('2026-12-07T08:30:00+07:00'). Chỉ giả lập Date, không giả lập setTimeout.
// setup-api.ts tự trả lại thời gian thật sau mỗi test.
export function freezeTime(isoWithOffset: string): void {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(isoWithOffset));
}
