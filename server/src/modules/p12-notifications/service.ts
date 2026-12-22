import type { NotificationTargetType, NotificationType } from '@prisma/client';
import { NOTIFICATION_PAGE_LIMIT, type TimeSlot } from '../../config/rules.js';
import {
  appointmentInclude,
  toAppointmentDto,
  type Appointment,
} from '../../lib/dto/appointment.js';
import { prisma } from '../../lib/prisma.js';
import { fromDbDate, isSlotEnded, toDbDate, todayVN } from '../../lib/time.js';

export interface NotificationItemDto {
  id: number;
  type: NotificationType;
  title: string;
  body: string;
  createdAt: string;
  isRead: boolean;
  target: {
    type: NotificationTargetType;
    id: number;
  };
}

export interface NotificationsResponseDto {
  unreadCount: number;
  upcoming: Appointment | null;
  items: NotificationItemDto[];
}

export interface UnreadCountResponseDto {
  count: number;
}

export async function listMyNotifications(
  patientId: number | null,
): Promise<NotificationsResponseDto> {
  if (patientId === null) {
    return {
      unreadCount: 0,
      upcoming: null,
      items: [],
    };
  }

  const todayDbDate = toDbDate(todayVN());

  const [unreadCount, notifications, paidCandidates] = await Promise.all([
    prisma.notification.count({
      where: {
        patientId,
        readAt: null,
      },
    }),
    // Mục 5.15: Trang Thông báo hiện 20 thông báo mới nhất.
    prisma.notification.findMany({
      where: { patientId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: NOTIFICATION_PAGE_LIMIT,
      select: {
        id: true,
        type: true,
        title: true,
        body: true,
        targetType: true,
        targetId: true,
        readAt: true,
        createdAt: true,
      },
    }),
    // Lấy các phiếu đã thanh toán từ hôm nay trở đi để chọn phiếu sắp tới gần nhất chưa qua khung giờ.
    prisma.appointment.findMany({
      where: {
        patientId,
        status: 'PAID',
        date: { gte: todayDbDate },
      },
      orderBy: [{ date: 'asc' }, { timeSlot: 'asc' }, { id: 'asc' }],
      take: 10,
      include: appointmentInclude,
    }),
  ]);

  const upcomingRow =
    paidCandidates.find((row) => !isSlotEnded(fromDbDate(row.date), row.timeSlot as TimeSlot)) ??
    null;

  return {
    unreadCount,
    upcoming: upcomingRow ? toAppointmentDto(upcomingRow) : null,
    items: notifications.map((row) => ({
      id: row.id,
      type: row.type,
      title: row.title,
      body: row.body,
      createdAt: row.createdAt.toISOString(),
      isRead: row.readAt !== null,
      target: {
        type: row.targetType,
        id: row.targetId ?? 0,
      },
    })),
  };
}

export async function getUnreadNotificationCount(
  patientId: number | null,
): Promise<UnreadCountResponseDto> {
  if (patientId === null) {
    return { count: 0 };
  }

  const count = await prisma.notification.count({
    where: {
      patientId,
      readAt: null,
    },
  });

  return { count };
}

export async function markAllNotificationsRead(patientId: number | null): Promise<void> {
  if (patientId === null) {
    return;
  }

  await prisma.notification.updateMany({
    where: {
      patientId,
      readAt: null,
    },
    data: {
      readAt: new Date(),
    },
  });
}
