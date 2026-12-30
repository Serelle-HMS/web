import type { Prisma } from '@prisma/client';
import { BANK_ACCOUNT } from '../../config/clinic.js';
import type { TimeSlot } from '../../config/rules.js';
import {
  appointmentInclude,
  assignTicketNumber,
  toAppointmentDto,
  type Appointment,
} from '../../lib/dto/appointment.js';
import { EMAIL_TEMPLATES, sendEmail } from '../../lib/email.js';
import {
  lockAppointment,
  lockBookingSlot,
  lockPatientBookings,
  pendingHold,
} from '../../lib/appointment-state.js';
import { AppError } from '../../lib/errors.js';
import { createNotification, NOTIFICATION_TEMPLATES } from '../../lib/notify.js';
import { prisma } from '../../lib/prisma.js';
import { fromDbDate, isSlotEnded, todayVN } from '../../lib/time.js';
import type { PayAppointmentBody } from './schema.js';

export interface PaymentInfoDto {
  amount: number;
  bankName: string;
  accountNumber: string;
  accountName: string;
  transferContent: string;
}

/**
 * Mục 5.16: Nội dung chuyển khoản dạng `SERELLE BN000001 04122026` (mã người bệnh + ngày khám DDMMYYYY).
 */
export function buildTransferContent(patientCode: string, dateYmd: string): string {
  const [year, month, day] = dateYmd.split('-');
  return `SERELLE ${patientCode} ${day}${month}${year}`;
}

/**
 * Mục 5.24: Kiểm tra phiếu chờ thanh toán còn hạn thanh toán theo giờ Việt Nam.
 * - Ngày khám đã qua -> 400 DATE_NOT_ALLOWED
 * - Khung giờ hôm nay đã kết thúc -> 400 SLOT_PASSED
 */
export function assertPayableSchedule(
  dateYmd: string,
  timeSlot: TimeSlot,
  now?: Date | string,
): void {
  const today = todayVN(now);
  if (dateYmd < today) {
    throw new AppError('DATE_NOT_ALLOWED', 'Ngày khám đã qua, không thể thanh toán.');
  }
  if (isSlotEnded(dateYmd, timeSlot, now)) {
    throw new AppError('SLOT_PASSED');
  }
}

export function formatInvoiceNumber(year: string, seq: number): string {
  return `HD-${year}-${String(seq).padStart(6, '0')}`;
}

export function parseInvoiceSequence(invoiceNumber: string, year: string): number {
  const prefix = `HD-${year}-`;
  if (!invoiceNumber.startsWith(prefix)) return 0;
  const parsed = Number.parseInt(invoiceNumber.slice(prefix.length), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

async function generateNextInvoiceNumber(
  tx: Prisma.TransactionClient,
  year: string,
): Promise<string> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`p8:invoice:${year}`}))`;

  const prefix = `HD-${year}-`;
  const latest = await tx.payment.findFirst({
    where: { invoiceNumber: { startsWith: prefix } },
    orderBy: { invoiceNumber: 'desc' },
    select: { invoiceNumber: true },
  });

  const nextSeq = latest ? parseInvoiceSequence(latest.invoiceNumber, year) + 1 : 1;
  return formatInvoiceNumber(year, nextSeq);
}

export async function getPaymentInfo(
  patientId: number | null,
  appointmentId: number,
): Promise<PaymentInfoDto> {
  const appointment = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    select: {
      id: true,
      patientId: true,
      status: true,
      holdExpiresAt: true,
      date: true,
      timeSlot: true,
      price: true,
      patient: {
        select: {
          patientCode: true,
        },
      },
    },
  });

  if (!appointment) {
    throw new AppError('NOT_FOUND');
  }
  if (patientId === null || appointment.patientId !== patientId) {
    throw new AppError('FORBIDDEN');
  }
  if (appointment.status === 'EXPIRED') throw new AppError('HOLD_EXPIRED');
  if (appointment.status !== 'PENDING_PAYMENT') {
    throw new AppError('NOT_PENDING_PAYMENT');
  }

  const dateYmd = fromDbDate(appointment.date);
  assertPayableSchedule(dateYmd, appointment.timeSlot as TimeSlot);
  if (appointment.holdExpiresAt <= new Date()) throw new AppError('HOLD_EXPIRED');

  return {
    amount: appointment.price,
    bankName: BANK_ACCOUNT.bankName,
    accountNumber: BANK_ACCOUNT.accountNumber,
    accountName: BANK_ACCOUNT.accountName,
    transferContent: buildTransferContent(appointment.patient.patientCode, dateYmd),
  };
}

export async function payAppointment(
  patientId: number | null,
  appointmentId: number,
  input: PayAppointmentBody,
): Promise<Appointment> {
  const dto = await prisma.$transaction(
    async (tx) => {
      await lockAppointment(tx, appointmentId);

      const appointment = await tx.appointment.findUnique({
        where: { id: appointmentId },
        select: {
          id: true,
          patientId: true,
          doctorId: true,
          status: true,
          holdExpiresAt: true,
          date: true,
          timeSlot: true,
          price: true,
        },
      });

      if (!appointment) {
        throw new AppError('NOT_FOUND');
      }
      if (patientId === null || appointment.patientId !== patientId) {
        throw new AppError('FORBIDDEN');
      }
      if (appointment.status === 'EXPIRED') throw new AppError('HOLD_EXPIRED');
      if (appointment.status !== 'PENDING_PAYMENT') {
        throw new AppError('NOT_PENDING_PAYMENT');
      }

      const dateYmd = fromDbDate(appointment.date);
      const timeSlot = appointment.timeSlot as TimeSlot;
      await lockBookingSlot(tx, appointment.doctorId, dateYmd, timeSlot);
      await lockPatientBookings(tx, appointment.patientId);
      assertPayableSchedule(dateYmd, timeSlot);
      if (appointment.holdExpiresAt <= new Date()) throw new AppError('HOLD_EXPIRED');

      const ticketNumber = await assignTicketNumber(
        tx,
        appointment.doctorId,
        appointment.date,
        timeSlot,
      );
      const invoiceNumber = await generateNextInvoiceNumber(tx, todayVN().slice(0, 4));

      assertPayableSchedule(dateYmd, timeSlot);
      const claimed = await tx.appointment.updateMany({
        where: { id: appointment.id, ...pendingHold(new Date()) },
        data: { status: 'PAID', visitStatus: 'WAITING', ticketNumber },
      });
      if (claimed.count === 0) throw new AppError('HOLD_EXPIRED');

      await tx.payment.create({
        data: {
          appointmentId: appointment.id,
          method: input.method,
          status: 'PAID',
          amount: appointment.price,
          invoiceNumber,
          paidAt: new Date(),
        },
      });

      const updated = await tx.appointment.findUniqueOrThrow({
        where: { id: appointment.id },
        include: appointmentInclude,
      });
      const dto = toAppointmentDto(updated);
      const template = NOTIFICATION_TEMPLATES.PAYMENT_SUCCESS;
      await createNotification(
        {
          patientId: updated.patientId,
          type: 'PAYMENT_SUCCESS',
          title: template.title,
          body: `Phiếu khám ${dto.specialty.name} ngày ${dto.date} (${dto.timeSlot}) đã được thanh toán. Số thứ tự: ${dto.ticketNumber}.`,
          targetType: template.targetType,
          targetId: updated.id,
        },
        tx,
      );
      return dto;
    },
    { isolationLevel: 'ReadCommitted' },
  );

  await sendEmail({
    kind: 'BOOKING_CONFIRMED',
    to: dto.patient.email,
    appointmentId: dto.id,
    refDate: dto.date,
    subject: EMAIL_TEMPLATES.BOOKING_CONFIRMED.subject,
    html: [
      `<p>Xin chào ${dto.patient.fullName},</p>`,
      `<p>Lịch khám của bạn tại ${dto.clinic.name} đã được thanh toán và xác nhận.</p>`,
      '<ul>',
      `<li>Chuyên khoa: ${dto.specialty.name}</li>`,
      `<li>Bác sĩ: ${dto.doctor.title} ${dto.doctor.fullName} (${dto.doctor.room})</li>`,
      `<li>Ngày khám: ${dto.date} · Khung giờ: ${dto.timeSlot}</li>`,
      `<li>Số thứ tự: ${dto.ticketNumber}</li>`,
      `<li>Số hóa đơn: ${dto.invoiceNumber}</li>`,
      '</ul>',
    ].join(''),
  });

  return dto;
}
