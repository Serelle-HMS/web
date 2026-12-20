import { describe, expect, it } from 'vitest';
import {
  createReminderBodySchema,
  reminderParamsSchema,
  toggleReminderBodySchema,
} from './schema.js';
import { parseMedicationSnapshots } from './service.js';

describe('p15-reminders — unit tests', () => {
  it('createReminderBodySchema kiểm tra appointmentId, định dạng HH:mm và ít nhất 1 thuốc', () => {
    expect(
      createReminderBodySchema.safeParse({
        appointmentId: 10,
        time: '08:00',
        prescriptionItemIds: [1, 2],
      }).success,
    ).toBe(true);

    expect(
      createReminderBodySchema.safeParse({
        appointmentId: 10,
        time: '23:59',
        prescriptionItemIds: [1],
      }).success,
    ).toBe(true);

    expect(
      createReminderBodySchema.safeParse({
        appointmentId: 10,
        time: '24:00',
        prescriptionItemIds: [1],
      }).success,
    ).toBe(false);

    expect(
      createReminderBodySchema.safeParse({
        appointmentId: 10,
        time: '8:00',
        prescriptionItemIds: [1],
      }).success,
    ).toBe(false);

    expect(
      createReminderBodySchema.safeParse({
        appointmentId: 10,
        time: '08:00',
        prescriptionItemIds: [],
      }).success,
    ).toBe(false);
  });

  it('reminderParamsSchema và toggleReminderBodySchema kiểm tra đúng kiểu dữ liệu', () => {
    expect(reminderParamsSchema.safeParse({ id: '3' }).success).toBe(true);
    expect(reminderParamsSchema.safeParse({ id: '0' }).success).toBe(false);

    expect(toggleReminderBodySchema.safeParse({ enabled: true }).success).toBe(true);
    expect(toggleReminderBodySchema.safeParse({ enabled: false }).success).toBe(true);
    expect(toggleReminderBodySchema.safeParse({ enabled: 'true' }).success).toBe(false);
  });

  it('parseMedicationSnapshots đọc đúng bản chụp thuốc từ JSON', () => {
    expect(
      parseMedicationSnapshots([
        { name: 'Esomeprazole 20mg', dosage: '1 viên/ngày', instructions: 'Trước ăn 30 phút' },
        { name: '', dosage: 'invalid' },
        null,
      ]),
    ).toEqual([
      { name: 'Esomeprazole 20mg', dosage: '1 viên/ngày', instructions: 'Trước ăn 30 phút' },
    ]);
    expect(parseMedicationSnapshots(null)).toEqual([]);
  });
});
