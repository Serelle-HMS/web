import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NOTIFICATION_PAGE_LIMIT } from '../../config/rules.js';
import { createNotification, NOTIFICATION_TEMPLATES } from '../../lib/notify.js';
import {
  getUnreadNotificationCount,
  listMyNotifications,
  markAllNotificationsRead,
} from './service.js';

const { prisma } = vi.hoisted(() => ({
  prisma: {
    notification: {
      create: vi.fn(),
      count: vi.fn(),
      findMany: vi.fn(),
      updateMany: vi.fn(),
    },
    appointment: {
      findMany: vi.fn(),
    },
  },
}));

vi.mock('../../lib/prisma.js', () => ({ prisma }));

describe('p12-notifications & createNotification — unit tests', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-07T10:00:00+07:00'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('createNotification dùng fallback template khi title/body rỗng và hỗ trợ tx', async () => {
    const tx = { notification: { create: vi.fn().mockResolvedValue({ id: 1 }) } };

    await createNotification(
      {
        patientId: 5,
        type: 'PAYMENT_SUCCESS',
        title: '   ',
        body: '',
        targetType: 'APPOINTMENT',
        targetId: 99,
      },
      tx as never,
    );

    expect(tx.notification.create).toHaveBeenCalledWith({
      data: {
        patientId: 5,
        type: 'PAYMENT_SUCCESS',
        title: NOTIFICATION_TEMPLATES.PAYMENT_SUCCESS.title,
        body: NOTIFICATION_TEMPLATES.PAYMENT_SUCCESS.body,
        targetType: 'APPOINTMENT',
        targetId: 99,
      },
    });
  });

  it('bệnh nhân chưa có hồ sơ (patientId = null) trả danh sách rỗng và count = 0 không lỗi', async () => {
    await expect(listMyNotifications(null)).resolves.toEqual({
      unreadCount: 0,
      upcoming: null,
      items: [],
    });
    await expect(getUnreadNotificationCount(null)).resolves.toEqual({ count: 0 });
    await expect(markAllNotificationsRead(null)).resolves.toBeUndefined();
    expect(prisma.notification.count).not.toHaveBeenCalled();
  });

  it('listMyNotifications giới hạn đúng NOTIFICATION_PAGE_LIMIT (20) và map isRead + target', async () => {
    const createdAt = new Date('2026-12-07T02:00:00.000Z');
    prisma.notification.count.mockResolvedValue(1);
    prisma.notification.findMany.mockResolvedValue([
      {
        id: 10,
        type: 'RESULT_READY',
        title: 'Đã có kết quả khám',
        body: 'Bác sĩ đã lưu kết quả.',
        targetType: 'RESULT',
        targetId: 42,
        readAt: null,
        createdAt,
      },
    ]);
    prisma.appointment.findMany.mockResolvedValue([]);

    const res = await listMyNotifications(3);

    expect(res).toEqual({
      unreadCount: 1,
      upcoming: null,
      items: [
        {
          id: 10,
          type: 'RESULT_READY',
          title: 'Đã có kết quả khám',
          body: 'Bác sĩ đã lưu kết quả.',
          createdAt: createdAt.toISOString(),
          isRead: false,
          target: { type: 'RESULT', id: 42 },
        },
      ],
    });
    expect(prisma.notification.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        take: NOTIFICATION_PAGE_LIMIT,
      }),
    );
  });
});
