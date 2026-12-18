import type { Prisma, VisitStatus } from '@prisma/client';
import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { fromDbDate, todayVN } from '../../lib/time.js';

export interface UpdateVisitStatusResponseDto {
  id: number;
  visitStatus: VisitStatus;
}

/**
 * Hàm dùng chung cập nhật trạng thái lượt khám (có thể gọi trong transaction, ví dụ từ D5).
 */
export async function setVisitStatus(
  appointmentId: number,
  visitStatus: VisitStatus,
  tx?: Prisma.TransactionClient,
): Promise<UpdateVisitStatusResponseDto> {
  const db = tx ?? prisma;
  const updated = await db.appointment.update({
    where: { id: appointmentId },
    data: { visitStatus },
    select: {
      id: true,
      visitStatus: true,
    },
  });

  return {
    id: updated.id,
    visitStatus: updated.visitStatus ?? visitStatus,
  };
}

/**
 * Mục 5.27 & D4: Bác sĩ đổi trạng thái lượt khám của chính mình trong ngày hôm nay (giờ VN).
 * Đổi tự do giữa 5 trạng thái; phiếu chưa thanh toán, đã hủy hoặc không phải hôm nay trả 400 VALIDATION_ERROR.
 */
export async function updateDoctorAppointmentVisitStatus(
  doctorId: number | null,
  appointmentId: number,
  visitStatus: VisitStatus,
): Promise<UpdateVisitStatusResponseDto> {
  if (doctorId === null) {
    throw new AppError('FORBIDDEN');
  }

  const appointment = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    select: {
      id: true,
      doctorId: true,
      status: true,
      date: true,
    },
  });

  if (!appointment) {
    throw new AppError('NOT_FOUND');
  }

  if (appointment.doctorId !== doctorId) {
    throw new AppError('FORBIDDEN');
  }

  if (appointment.status !== 'PAID') {
    throw new AppError(
      'VALIDATION_ERROR',
      'Chỉ có thể cập nhật trạng thái cho phiếu khám đã thanh toán.',
    );
  }

  const appointmentDateYmd = fromDbDate(appointment.date);
  if (appointmentDateYmd !== todayVN()) {
    throw new AppError(
      'VALIDATION_ERROR',
      'Chỉ có thể đổi trạng thái của lượt khám trong ngày hôm nay.',
    );
  }

  return setVisitStatus(appointment.id, visitStatus);
}
