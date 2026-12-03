import {
  appointmentInclude,
  toAppointmentDto,
  type Appointment,
} from '../../lib/dto/appointment.js';
import { AppError } from '../../lib/errors.js';
import {
  getPaginationSkipTake,
  paginate,
  parsePage,
  type PaginatedResult,
} from '../../lib/pagination.js';
import { prisma } from '../../lib/prisma.js';
import type { ExampleBody, ExampleQuery } from './schema.js';

export async function listExampleAppointments(
  patientId: number | null,
  query: ExampleQuery,
): Promise<PaginatedResult<Appointment>> {
  if (!patientId) {
    throw new AppError('PROFILE_REQUIRED');
  }

  const page = parsePage(query.page);
  const { skip, take } = getPaginationSkipTake(page);

  const where = {
    patientId,
    ...(query.q
      ? {
          doctor: {
            fullName: { contains: query.q, mode: 'insensitive' as const },
          },
        }
      : {}),
  };

  const [rows, total] = await prisma.$transaction([
    prisma.appointment.findMany({
      where,
      include: appointmentInclude,
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      skip,
      take,
    }),
    prisma.appointment.count({ where }),
  ]);

  return paginate(rows.map(toAppointmentDto), page, total);
}

export async function getExampleAppointment(
  patientId: number | null,
  appointmentId: number,
): Promise<Appointment> {
  if (!patientId) {
    throw new AppError('PROFILE_REQUIRED');
  }

  const row = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    include: appointmentInclude,
  });

  if (!row) {
    throw new AppError('NOT_FOUND');
  }

  if (row.patientId !== patientId) {
    throw new AppError('FORBIDDEN');
  }

  return toAppointmentDto(row);
}

export async function createExampleAction(
  patientId: number | null,
  input: ExampleBody,
): Promise<{ accepted: boolean; note: string }> {
  if (!patientId) {
    throw new AppError('PROFILE_REQUIRED');
  }

  return {
    accepted: true,
    note: input.note,
  };
}
