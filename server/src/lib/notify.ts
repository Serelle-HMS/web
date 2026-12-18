// Người hoàn thiện: Thanh Minh (SE-76). Các ticket khác chỉ gọi lại, KHÔNG đổi chữ ký hàm.

import type { NotificationTargetType, NotificationType, Prisma } from '@prisma/client';
import { prisma } from './prisma.js';

export interface NotificationTemplate {
  targetType: NotificationTargetType;
  title: string;
  body: string;
}

// 4 loại thông báo theo Danh sách API (mục 3 "Loại thông báo" và mục 5.15).
export const NOTIFICATION_TEMPLATES: Record<NotificationType, NotificationTemplate> = {
  PAYMENT_SUCCESS: {
    targetType: 'APPOINTMENT',
    title: 'Thanh toán thành công',
    body: 'Phiếu khám của bạn đã được thanh toán và cấp số thứ tự.',
  },
  RESULT_READY: {
    targetType: 'RESULT',
    title: 'Đã có kết quả khám',
    body: 'Bác sĩ đã lưu kết quả khám cho lượt khám của bạn.',
  },
  FOLLOW_UP: {
    targetType: 'RESULT',
    title: 'Lịch tái khám',
    body: 'Bác sĩ đã hẹn ngày tái khám cho bạn. Vui lòng xem chi tiết trong kết quả khám.',
  },
  MEDICATION_REMINDER: {
    targetType: 'REMINDER',
    title: 'Nhắc uống thuốc',
    body: 'Đã đến giờ uống thuốc theo lịch nhắc bạn đã cài đặt.',
  },
};

export interface CreateNotificationInput {
  patientId: number;
  type: NotificationType;
  title: string;
  body: string;
  targetType: NotificationTargetType;
  targetId: number;
}

export async function createNotification(
  data: CreateNotificationInput,
  tx?: Prisma.TransactionClient,
) {
  const db = tx ?? prisma;
  const fallback = NOTIFICATION_TEMPLATES[data.type];
  const title = data.title.trim() || fallback.title;
  const body = data.body.trim() || fallback.body;
  const targetType = data.targetType ?? fallback.targetType;

  return db.notification.create({
    data: {
      patientId: data.patientId,
      type: data.type,
      title,
      body,
      targetType,
      targetId: data.targetId,
    },
  });
}
