import {
  appointmentInclude,
  toAppointmentDto,
  type Appointment,
} from '../../lib/dto/appointment.js';
import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import type { AuthUser } from '../../middlewares/auth.js';

type TicketActor = Pick<AuthUser, 'role' | 'patientId' | 'doctorId'>;

export async function getAppointmentTicket(
  user: TicketActor,
  appointmentId: number,
): Promise<Appointment> {
  const row = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    include: appointmentInclude,
  });

  if (!row) {
    throw new AppError('NOT_FOUND');
  }

  const isOwningPatient = user.role === 'PATIENT' && user.patientId === row.patientId;
  const isAssignedDoctor = user.role === 'DOCTOR' && user.doctorId === row.doctorId;

  if (!isOwningPatient && !isAssignedDoctor) {
    throw new AppError('FORBIDDEN');
  }

  return toAppointmentDto(row);
}
