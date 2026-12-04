// Người hoàn thiện: Thịnh (SE-57). Các ticket khác chỉ gọi lại, KHÔNG đổi chữ ký hàm.

import { Prisma, type EmailKind } from '@prisma/client';
import { sendMail } from './mailer.js';
import { prisma } from './prisma.js';
import { toDbDate } from './time.js';

export interface EmailTemplate {
  subject: string;
  html: string;
}

// Mẫu email tạm cho 6 loại EmailKind (Thịnh hoàn thiện nội dung và giao diện trong SE-57).
export const EMAIL_TEMPLATES: Record<EmailKind, EmailTemplate> = {
  BOOKING_CONFIRMED: {
    subject: 'SERELLE · Xác nhận đặt lịch khám',
    html: '<p>Lịch khám của bạn tại Phòng khám SERELLE đã được thanh toán và xác nhận.</p>',
  },
  CANCELLED: {
    subject: 'SERELLE · Xác nhận hủy phiếu khám',
    html: '<p>Phiếu khám của bạn tại Phòng khám SERELLE đã được hủy.</p>',
  },
  APPOINTMENT_REMINDER: {
    subject: 'SERELLE · Nhắc lịch khám ngày mai',
    html: '<p>Nhắc bạn có lịch khám vào ngày mai tại Phòng khám SERELLE.</p>',
  },
  FOLLOW_UP_NOTICE: {
    subject: 'SERELLE · Thông báo lịch tái khám',
    html: '<p>Bác sĩ đã hẹn lịch tái khám mới cho bạn. Vui lòng xem chi tiết trên hệ thống SERELLE.</p>',
  },
  FOLLOW_UP_REMINDER: {
    subject: 'SERELLE · Nhắc lịch tái khám ngày mai',
    html: '<p>Nhắc bạn có lịch tái khám vào ngày mai tại Phòng khám SERELLE.</p>',
  },
  MEDICATION_REMINDER: {
    subject: 'SERELLE · Nhắc uống thuốc',
    html: '<p>Đã đến giờ uống thuốc theo lịch nhắc bạn đã cài đặt trên SERELLE.</p>',
  },
};

export interface SendEmailInput {
  kind: EmailKind;
  to: string;
  appointmentId?: number;
  medicationReminderId?: number;
  refDate?: string | Date | null;
  subject: string;
  html: string;
  /**
   * Bỏ qua bước kiểm tra trùng EmailLog (mặc định false).
   * Dùng cho nút gửi thử ở P12 (POST /api/appointments/:id/send-reminder)
   * và P15 (POST /api/me/medication-reminders/send-test).
   */
  skipDedupe?: boolean;
}

export interface SendEmailResult {
  sent: boolean;
  skipped: boolean;
}

function normalizeRefDate(refDate?: string | Date | null): Date | null {
  if (!refDate) return null;
  if (refDate instanceof Date) return refDate;
  return toDbDate(refDate);
}

function htmlToPlainText(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  try {
    const dbRefDate = normalizeRefDate(input.refDate);
    const skipDedupe = input.skipDedupe ?? false;

    // Chặn gửi trùng theo (appointmentId | medicationReminderId, kind, refDate), trừ khi skipDedupe=true.
    if (!skipDedupe) {
      if (input.appointmentId !== undefined) {
        const existing = await prisma.emailLog.findFirst({
          where: {
            kind: input.kind,
            appointmentId: input.appointmentId,
            refDate: dbRefDate,
          },
          select: { id: true },
        });
        if (existing) {
          return { sent: false, skipped: true };
        }
      } else if (input.medicationReminderId !== undefined) {
        const existing = await prisma.emailLog.findFirst({
          where: {
            kind: input.kind,
            medicationReminderId: input.medicationReminderId,
            refDate: dbRefDate,
          },
          select: { id: true },
        });
        if (existing) {
          return { sent: false, skipped: true };
        }
      }
    }

    await sendMail({
      to: input.to,
      subject: input.subject,
      text: htmlToPlainText(input.html),
      html: input.html,
    });

    try {
      await prisma.emailLog.create({
        data: {
          kind: input.kind,
          appointmentId: input.appointmentId ?? null,
          medicationReminderId: input.medicationReminderId ?? null,
          refDate: dbRefDate,
        },
      });
    } catch (logErr) {
      // Khi skipDedupe=true (nút gửi thử P12/P15) mà đã có dòng EmailLog trùng unique constraint
      // (cùng appointmentId/medicationReminderId + kind + refDate != null), email vẫn đã gửi thành công.
      const isUniqueViolation =
        logErr instanceof Prisma.PrismaClientKnownRequestError && logErr.code === 'P2002';
      if (!(skipDedupe && isUniqueViolation)) {
        throw logErr;
      }
    }

    return { sent: true, skipped: false };
  } catch (err) {
    // Lỗi gửi email chỉ ghi log, không làm hỏng API gọi nó.
    console.error(`[email] Gửi email thất bại (kind=${input.kind}, to=${input.to}):`, err);
    return { sent: false, skipped: false };
  }
}
