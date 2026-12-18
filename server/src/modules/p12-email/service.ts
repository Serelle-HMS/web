import { buildAppointmentReminderEmail, sendEmail } from '../../lib/email.js';
import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { fromDbDate } from '../../lib/time.js';

export interface SendReminderResult {
  sent: boolean;
  to: string;
  appointmentId: number;
}

export async function sendAppointmentReminderDemo(
  patientId: number | null,
  appointmentId: number,
): Promise<SendReminderResult> {
  const appointment = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    include: {
      patient: {
        include: {
          user: {
            select: { email: true },
          },
        },
      },
      doctor: {
        include: {
          specialty: true,
        },
      },
    },
  });

  if (!appointment) {
    throw new AppError('NOT_FOUND', 'Không tìm thấy phiếu khám.');
  }

  if (patientId === null || appointment.patientId !== patientId) {
    throw new AppError('FORBIDDEN', 'Bạn không có quyền gửi email nhắc cho phiếu khám này.');
  }

  if (appointment.status !== 'PAID') {
    throw new AppError('NOT_FOUND', 'Chỉ gửi được email nhắc cho phiếu đã thanh toán.');
  }

  const to = appointment.patient.user.email;
  const emailContent = buildAppointmentReminderEmail({
    patientName: appointment.patient.fullName,
    ticketNumber: appointment.ticketNumber,
    date: fromDbDate(appointment.date),
    timeSlot: appointment.timeSlot,
    specialtyName: appointment.doctor.specialty.name,
    doctorTitle: appointment.doctor.title,
    doctorName: appointment.doctor.fullName,
    room: appointment.doctor.room,
    floor: appointment.doctor.floor,
  });

  const result = await sendEmail({
    kind: 'APPOINTMENT_REMINDER',
    to,
    appointmentId: appointment.id,
    refDate: appointment.date,
    subject: emailContent.subject,
    html: emailContent.html,
    skipDedupe: true,
  });

  return {
    sent: result.sent,
    to,
    appointmentId: appointment.id,
  };
}
