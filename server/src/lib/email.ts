// Người hoàn thiện: Thịnh (SE-57). Các ticket khác chỉ gọi lại, KHÔNG đổi chữ ký hàm.

import { Prisma, type EmailKind } from '@prisma/client';
import { CLINIC_INFO } from '../config/clinic.js';
import { SLOT_END, type TimeSlot } from '../config/rules.js';
import { sendMail } from './mailer.js';
import { prisma } from './prisma.js';
import { fromDbDate, toDbDate } from './time.js';

export interface EmailTemplate {
  subject: string;
  html: string;
}

export interface EmailLayoutParams {
  title: string;
  greeting?: string;
  bodyHtml: string;
  footerNote?: string;
}

export interface BookingConfirmedEmailData {
  patientName: string;
  ticketNumber?: number | null;
  date: string | Date;
  timeSlot: string;
  specialtyName: string;
  doctorTitle?: string;
  doctorName: string;
  room?: string;
  floor?: string;
  price?: number;
  invoiceNumber?: string | null;
}

export interface CancelledEmailData {
  patientName: string;
  date: string | Date;
  timeSlot: string;
  specialtyName: string;
  doctorTitle?: string;
  doctorName: string;
  refundAmount?: number | null;
}

export interface AppointmentReminderEmailData {
  patientName: string;
  ticketNumber?: number | null;
  date: string | Date;
  timeSlot: string;
  specialtyName: string;
  doctorTitle?: string;
  doctorName: string;
  room?: string;
  floor?: string;
}

export interface FollowUpEmailData {
  patientName: string;
  followUpDate: string | Date;
  specialtyName: string;
}

export interface MedicationReminderItemData {
  name: string;
  dosage: string;
  instructions?: string;
}

export interface MedicationReminderEmailData {
  patientName: string;
  time: string;
  medications: MedicationReminderItemData[];
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatDateVN(date: string | Date): string {
  const ymd = date instanceof Date ? fromDbDate(date) : date;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!match) return ymd;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function formatTimeSlotVN(timeSlot: string): string {
  const end = SLOT_END[timeSlot as TimeSlot];
  return end ? `${timeSlot} – ${end}` : timeSlot;
}

export function formatCurrencyVN(amount: number): string {
  return `${new Intl.NumberFormat('vi-VN').format(amount)} đ`;
}

function formatDoctorDisplay(doctorTitle: string | undefined, doctorName: string): string {
  return doctorTitle ? `${doctorTitle} ${doctorName}` : doctorName;
}

function formatLocationDisplay(room: string | undefined, floor: string | undefined): string | null {
  const parts = [room?.trim(), floor?.trim()].filter((part): part is string => Boolean(part));
  return parts.length > 0 ? parts.join(' · ') : null;
}

function renderInfoRow(label: string, value: string): string {
  return `<tr>
    <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#475569;font-size:14px;width:40%;">${escapeHtml(label)}</td>
    <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:14px;font-weight:600;">${escapeHtml(value)}</td>
  </tr>`;
}

export function renderEmailLayout(params: EmailLayoutParams): string {
  const greetingBlock = params.greeting
    ? `<p style="margin:0 0 14px;font-size:15px;color:#0f172a;">${escapeHtml(params.greeting)}</p>`
    : '';
  const footerNoteBlock = params.footerNote
    ? `<p style="margin:16px 0 0;font-size:13px;color:#475569;">${escapeHtml(params.footerNote)}</p>`
    : '';

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(params.title)}</title>
</head>
<body style="margin:0;padding:24px 12px;background-color:#f1f5f9;font-family:'Segoe UI',Arial,sans-serif;color:#0f172a;">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px;margin:0 auto;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
    <tr>
      <td style="background-color:#0f766e;padding:20px 24px;">
        <div style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#ccfbf1;font-weight:700;">${escapeHtml(CLINIC_INFO.name)}</div>
        <h1 style="margin:6px 0 0;font-size:20px;line-height:1.35;color:#ffffff;font-weight:700;">${escapeHtml(params.title)}</h1>
      </td>
    </tr>
    <tr>
      <td style="padding:24px;">
        ${greetingBlock}
        ${params.bodyHtml}
        ${footerNoteBlock}
      </td>
    </tr>
    <tr>
      <td style="padding:16px 24px;background-color:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;line-height:1.5;color:#64748b;">
        <div><strong>${escapeHtml(CLINIC_INFO.name)}</strong> · ${escapeHtml(CLINIC_INFO.address)}</div>
        <div>Email hỗ trợ: ${escapeHtml(CLINIC_INFO.email)}</div>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildBookingConfirmedEmail(data: BookingConfirmedEmailData): EmailTemplate {
  const formattedDate = formatDateVN(data.date);
  const formattedSlot = formatTimeSlotVN(data.timeSlot);
  const doctorDisplay = formatDoctorDisplay(data.doctorTitle, data.doctorName);
  const locationDisplay = formatLocationDisplay(data.room, data.floor);

  const rows: string[] = [
    ...(data.ticketNumber !== undefined && data.ticketNumber !== null
      ? [renderInfoRow('Số thứ tự khám', `#${data.ticketNumber}`)]
      : []),
    renderInfoRow('Ngày khám', formattedDate),
    renderInfoRow('Khung giờ', formattedSlot),
    renderInfoRow('Chuyên khoa', data.specialtyName),
    renderInfoRow('Bác sĩ', doctorDisplay),
    ...(locationDisplay ? [renderInfoRow('Phòng khám', locationDisplay)] : []),
    ...(data.price !== undefined ? [renderInfoRow('Phí khám', formatCurrencyVN(data.price))] : []),
    ...(data.invoiceNumber ? [renderInfoRow('Mã hóa đơn', data.invoiceNumber)] : []),
  ];

  const bodyHtml = `
    <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">
      Phiếu khám của bạn tại <strong>${escapeHtml(CLINIC_INFO.name)}</strong> đã được thanh toán và xác nhận thành công.
    </p>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border:1px solid #e2e8f0;border-radius:8px;border-collapse:collapse;">
      ${rows.join('')}
    </table>`;

  return {
    subject: `SERELLE · Xác nhận đặt lịch khám ngày ${formattedDate}`,
    html: renderEmailLayout({
      title: 'Xác nhận đặt lịch khám',
      greeting: `Xin chào ${data.patientName},`,
      bodyHtml,
      footerNote: 'Vui lòng đến trước giờ khám 15 phút và mang theo giấy tờ tùy thân cần thiết.',
    }),
  };
}

export function buildCancelledEmail(data: CancelledEmailData): EmailTemplate {
  const formattedDate = formatDateVN(data.date);
  const formattedSlot = formatTimeSlotVN(data.timeSlot);
  const doctorDisplay = formatDoctorDisplay(data.doctorTitle, data.doctorName);

  const rows: string[] = [
    renderInfoRow('Ngày khám', formattedDate),
    renderInfoRow('Khung giờ', formattedSlot),
    renderInfoRow('Chuyên khoa', data.specialtyName),
    renderInfoRow('Bác sĩ', doctorDisplay),
    ...(data.refundAmount !== undefined && data.refundAmount !== null
      ? [renderInfoRow('Số tiền hoàn dự kiến', formatCurrencyVN(data.refundAmount))]
      : []),
  ];

  const bodyHtml = `
    <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">
      Phiếu khám của bạn tại <strong>${escapeHtml(CLINIC_INFO.name)}</strong> đã được hủy theo yêu cầu.
    </p>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border:1px solid #e2e8f0;border-radius:8px;border-collapse:collapse;">
      ${rows.join('')}
    </table>`;

  return {
    subject: `SERELLE · Xác nhận hủy phiếu khám ngày ${formattedDate}`,
    html: renderEmailLayout({
      title: 'Xác nhận hủy phiếu khám',
      greeting: `Xin chào ${data.patientName},`,
      bodyHtml,
      footerNote: 'Nếu cần đặt lịch lại, bạn có thể chọn khung giờ phù hợp trên hệ thống SERELLE.',
    }),
  };
}

export function buildAppointmentReminderEmail(data: AppointmentReminderEmailData): EmailTemplate {
  const formattedDate = formatDateVN(data.date);
  const formattedSlot = formatTimeSlotVN(data.timeSlot);
  const doctorDisplay = formatDoctorDisplay(data.doctorTitle, data.doctorName);
  const locationDisplay = formatLocationDisplay(data.room, data.floor);

  const rows: string[] = [
    ...(data.ticketNumber !== undefined && data.ticketNumber !== null
      ? [renderInfoRow('Số thứ tự khám', `#${data.ticketNumber}`)]
      : []),
    renderInfoRow('Ngày khám', formattedDate),
    renderInfoRow('Khung giờ', formattedSlot),
    renderInfoRow('Chuyên khoa', data.specialtyName),
    renderInfoRow('Bác sĩ', doctorDisplay),
    ...(locationDisplay ? [renderInfoRow('Phòng khám', locationDisplay)] : []),
  ];

  const bodyHtml = `
    <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">
      Nhắc bạn có lịch khám sắp tới tại <strong>${escapeHtml(CLINIC_INFO.name)}</strong>.
    </p>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border:1px solid #e2e8f0;border-radius:8px;border-collapse:collapse;">
      ${rows.join('')}
    </table>`;

  return {
    subject: `SERELLE · Nhắc lịch khám ngày ${formattedDate}`,
    html: renderEmailLayout({
      title: 'Nhắc lịch khám sắp tới',
      greeting: `Xin chào ${data.patientName},`,
      bodyHtml,
      footerNote: 'Vui lòng có mặt đúng khung giờ để được tiếp nhận nhanh chóng.',
    }),
  };
}

export function buildFollowUpNoticeEmail(data: FollowUpEmailData): EmailTemplate {
  const formattedDate = formatDateVN(data.followUpDate);

  const rows: string[] = [
    renderInfoRow('Ngày tái khám', formattedDate),
    renderInfoRow('Chuyên khoa', data.specialtyName),
  ];

  const bodyHtml = `
    <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">
      Bạn có lịch tái khám vào ngày <strong>${escapeHtml(formattedDate)}</strong> thuộc chuyên khoa <strong>${escapeHtml(data.specialtyName)}</strong>.
    </p>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border:1px solid #e2e8f0;border-radius:8px;border-collapse:collapse;">
      ${rows.join('')}
    </table>`;

  return {
    subject: `SERELLE · Thông báo lịch tái khám ngày ${formattedDate}`,
    html: renderEmailLayout({
      title: 'Thông báo lịch tái khám',
      greeting: `Xin chào ${data.patientName},`,
      bodyHtml,
      footerNote: 'Vui lòng đăng nhập SERELLE để đặt lịch cho ngày tái khám phù hợp.',
    }),
  };
}

export function buildFollowUpReminderEmail(data: FollowUpEmailData): EmailTemplate {
  const formattedDate = formatDateVN(data.followUpDate);

  const rows: string[] = [
    renderInfoRow('Ngày tái khám', formattedDate),
    renderInfoRow('Chuyên khoa', data.specialtyName),
  ];

  const bodyHtml = `
    <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">
      Nhắc bạn có lịch tái khám vào ngày <strong>${escapeHtml(formattedDate)}</strong> thuộc chuyên khoa <strong>${escapeHtml(data.specialtyName)}</strong>.
    </p>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border:1px solid #e2e8f0;border-radius:8px;border-collapse:collapse;">
      ${rows.join('')}
    </table>`;

  return {
    subject: `SERELLE · Nhắc lịch tái khám ngày ${formattedDate}`,
    html: renderEmailLayout({
      title: 'Nhắc lịch tái khám ngày mai',
      greeting: `Xin chào ${data.patientName},`,
      bodyHtml,
      footerNote: 'Vui lòng sắp xếp thời gian tái khám đúng ngày hẹn.',
    }),
  };
}

export function buildMedicationReminderEmail(data: MedicationReminderEmailData): EmailTemplate {
  const medItemsHtml = data.medications
    .map((med) => {
      const instructions = med.instructions?.trim()
        ? ` — ${escapeHtml(med.instructions.trim())}`
        : '';
      return `<li style="margin:0 0 8px;color:#0f172a;font-size:14px;line-height:1.5;">
        <strong>${escapeHtml(med.name)}</strong> (${escapeHtml(med.dosage)})${instructions}
      </li>`;
    })
    .join('');

  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#334155;">
      Đã đến giờ uống thuốc lúc <strong>${escapeHtml(data.time)}</strong> theo lịch nhắc bạn đã cài đặt trên SERELLE:
    </p>
    <ul style="margin:0;padding-left:20px;">
      ${medItemsHtml}
    </ul>`;

  return {
    subject: `SERELLE · Nhắc uống thuốc lúc ${data.time}`,
    html: renderEmailLayout({
      title: 'Nhắc uống thuốc',
      greeting: `Xin chào ${data.patientName},`,
      bodyHtml,
      footerNote: 'Vui lòng uống thuốc đúng liều lượng và hướng dẫn.',
    }),
  };
}

// Mẫu email mặc định cho 6 loại EmailKind (giữ nguyên tên biến EMAIL_TEMPLATES cho các module dùng chung).
export const EMAIL_TEMPLATES: Record<EmailKind, EmailTemplate> = {
  BOOKING_CONFIRMED: {
    subject: 'SERELLE · Xác nhận đặt lịch khám',
    html: renderEmailLayout({
      title: 'Xác nhận đặt lịch khám',
      bodyHtml:
        '<p style="margin:0;font-size:15px;line-height:1.6;color:#334155;">Lịch khám của bạn tại Phòng khám SERELLE đã được thanh toán và xác nhận.</p>',
    }),
  },
  CANCELLED: {
    subject: 'SERELLE · Xác nhận hủy phiếu khám',
    html: renderEmailLayout({
      title: 'Xác nhận hủy phiếu khám',
      bodyHtml:
        '<p style="margin:0;font-size:15px;line-height:1.6;color:#334155;">Phiếu khám của bạn tại Phòng khám SERELLE đã được hủy.</p>',
    }),
  },
  APPOINTMENT_REMINDER: {
    subject: 'SERELLE · Nhắc lịch khám ngày mai',
    html: renderEmailLayout({
      title: 'Nhắc lịch khám ngày mai',
      bodyHtml:
        '<p style="margin:0;font-size:15px;line-height:1.6;color:#334155;">Nhắc bạn có lịch khám vào ngày mai tại Phòng khám SERELLE.</p>',
    }),
  },
  FOLLOW_UP_NOTICE: {
    subject: 'SERELLE · Thông báo lịch tái khám',
    html: renderEmailLayout({
      title: 'Thông báo lịch tái khám',
      bodyHtml:
        '<p style="margin:0;font-size:15px;line-height:1.6;color:#334155;">Bạn có lịch tái khám mới tại Phòng khám SERELLE. Vui lòng xem ngày và chuyên khoa trên hệ thống.</p>',
    }),
  },
  FOLLOW_UP_REMINDER: {
    subject: 'SERELLE · Nhắc lịch tái khám ngày mai',
    html: renderEmailLayout({
      title: 'Nhắc lịch tái khám ngày mai',
      bodyHtml:
        '<p style="margin:0;font-size:15px;line-height:1.6;color:#334155;">Nhắc bạn có lịch tái khám vào ngày mai tại Phòng khám SERELLE.</p>',
    }),
  },
  MEDICATION_REMINDER: {
    subject: 'SERELLE · Nhắc uống thuốc',
    html: renderEmailLayout({
      title: 'Nhắc uống thuốc',
      bodyHtml:
        '<p style="margin:0;font-size:15px;line-height:1.6;color:#334155;">Đã đến giờ uống thuốc theo lịch nhắc bạn đã cài đặt trên SERELLE.</p>',
    }),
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
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<title[\s\S]*?<\/title>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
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

    const info = await sendMail({
      to: input.to,
      subject: input.subject,
      text: htmlToPlainText(input.html),
      html: input.html,
    });
    if (info === null) return { sent: false, skipped: true };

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
      if (isUniqueViolation) {
        return skipDedupe ? { sent: true, skipped: false } : { sent: false, skipped: true };
      }
      throw logErr;
    }

    return { sent: true, skipped: false };
  } catch (err) {
    // Lỗi gửi email chỉ ghi log, không làm hỏng API gọi nó.
    console.error(`[email] Gửi email thất bại (kind=${input.kind}, to=${input.to}):`, err);
    return { sent: false, skipped: false };
  }
}
