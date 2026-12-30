import type { AppointmentStatus, VisitStatus } from '@prisma/client';
import {
  appointmentInclude,
  toAppointmentDto,
  type Appointment,
} from '../../lib/dto/appointment.js';
import { buildCancelledEmail, sendEmail } from '../../lib/email.js';
import { lockAppointment } from '../../lib/appointment-state.js';
import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';

export interface CancelAppointmentResponseDto {
  appointment: Appointment;
  refundAmount: number;
}

/**
 * Mục 5.25: Hủy được khi phiếu ở PENDING_PAYMENT, hoặc ở PAID và lượt khám đang WAITING.
 */
export function isAppointmentCancellable(
  status: AppointmentStatus,
  visitStatus: VisitStatus | null,
): boolean {
  if (status === 'PENDING_PAYMENT') return true;
  if (status === 'PAID' && visitStatus === 'WAITING') return true;
  return false;
}

export async function cancelAppointment(
  patientId: number | null,
  appointmentId: number,
): Promise<CancelAppointmentResponseDto> {
  const { updated, refundAmount } = await prisma.$transaction(
    async (tx) => {
      await lockAppointment(tx, appointmentId);

      const appointment = await tx.appointment.findUnique({
        where: { id: appointmentId },
        select: {
          id: true,
          patientId: true,
          status: true,
          visitStatus: true,
          holdExpiresAt: true,
          payment: {
            select: {
              id: true,
              status: true,
              amount: true,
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

      if (!isAppointmentCancellable(appointment.status, appointment.visitStatus)) {
        throw new AppError('NOT_CANCELLABLE');
      }

      const now = new Date();
      if (appointment.status === 'PENDING_PAYMENT' && appointment.holdExpiresAt <= now) {
        throw new AppError('HOLD_EXPIRED');
      }
      let calculatedRefund = 0;

      // Mục 5.14: Hoàn đủ 100% số tiền đã trả khi hủy phiếu đã thanh toán.
      if (appointment.status === 'PAID' && appointment.payment) {
        calculatedRefund = appointment.payment.amount;
        await tx.payment.update({
          where: { id: appointment.payment.id },
          data: {
            status: 'REFUNDED',
            refundedAt: now,
          },
        });
      }

      // Mục 5.33: visitStatus về null, giữ nguyên ticketNumber (không cấp lại số cũ).
      const cancelled = await tx.appointment.updateMany({
        where: { id: appointment.id, status: appointment.status },
        data: {
          status: 'CANCELLED',
          visitStatus: null,
          cancelledAt: now,
        },
      });
      if (cancelled.count === 0) throw new AppError('NOT_CANCELLABLE');
      const cancelledAppointment = await tx.appointment.findUniqueOrThrow({
        where: { id: appointment.id },
        include: appointmentInclude,
      });

      return { updated: cancelledAppointment, refundAmount: calculatedRefund };
    },
    { isolationLevel: 'ReadCommitted' },
  );

  const dto = toAppointmentDto(updated);

  // Mục 5.15: Hủy phiếu chỉ gửi email xác nhận hủy, không tạo thông báo trong ứng dụng.
  const emailContent = buildCancelledEmail({
    patientName: dto.patient.fullName,
    date: dto.date,
    timeSlot: dto.timeSlot,
    specialtyName: dto.specialty.name,
    doctorTitle: dto.doctor.title,
    doctorName: dto.doctor.fullName,
    refundAmount: refundAmount > 0 ? refundAmount : null,
  });

  await sendEmail({
    kind: 'CANCELLED',
    to: dto.patient.email,
    appointmentId: updated.id,
    refDate: dto.date,
    subject: emailContent.subject,
    html: emailContent.html,
  });

  return {
    appointment: dto,
    refundAmount,
  };
}
