import type { Prisma, VisitStatus } from '@prisma/client';
import { lockAppointment } from '../../lib/appointment-state.js';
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
 * Hoàn tất chỉ qua D5. Trạng thái đã kết thúc không đổi qua D4.
 */
export async function updateDoctorAppointmentVisitStatus(
  doctorId: number | null,
  appointmentId: number,
  visitStatus: VisitStatus,
): Promise<UpdateVisitStatusResponseDto> {
  if (doctorId === null) {
    throw new AppError('FORBIDDEN');
  }

  return prisma.$transaction(async (tx) => {
    await lockAppointment(tx, appointmentId);
    const appointment = await tx.appointment.findUnique({
      where: { id: appointmentId },
      select: { id: true, doctorId: true, status: true, visitStatus: true, date: true },
    });

    if (!appointment) throw new AppError('NOT_FOUND');
    if (appointment.doctorId !== doctorId) throw new AppError('FORBIDDEN');
    if (appointment.status !== 'PAID') {
      throw new AppError('VALIDATION_ERROR', 'Chỉ có thể cập nhật phiếu đã thanh toán.');
    }
    if (fromDbDate(appointment.date) !== todayVN()) {
      throw new AppError(
        'VALIDATION_ERROR',
        'Chỉ có thể đổi trạng thái của lượt khám trong ngày hôm nay.',
      );
    }

    const current = appointment.visitStatus;
    if (current === visitStatus) return { id: appointmentId, visitStatus };
    if (!current || !DOCTOR_TRANSITIONS[current].includes(visitStatus)) {
      throw new AppError('VALIDATION_ERROR', 'Không thể chuyển sang trạng thái này.');
    }
    return setVisitStatus(appointmentId, visitStatus, tx);
  });
}

const DOCTOR_TRANSITIONS: Record<VisitStatus, VisitStatus[]> = {
  WAITING: ['ARRIVED', 'IN_PROGRESS', 'NO_SHOW'],
  ARRIVED: ['IN_PROGRESS'],
  IN_PROGRESS: [],
  COMPLETED: [],
  NO_SHOW: [],
};
