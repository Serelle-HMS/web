import type { VisitStatus } from '@prisma/client';
import { SLOT_CAPACITY, TIME_SLOTS, type TimeSlot } from '../../config/rules.js';
import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { toSummary } from '../../lib/summary.js';
import { fromDbDate, toDbDate, todayVN } from '../../lib/time.js';
import type { DoctorDayAppointmentsQuery } from './schema.js';

const patientSelect = {
  id: true,
  fullName: true,
  patientCode: true,
  gender: true,
  dateOfBirth: true,
  allergyStatus: true,
  allergyNote: true,
} as const;

export async function getDoctorDayAppointments(
  doctorId: number | null,
  query: DoctorDayAppointmentsQuery,
) {
  if (doctorId === null) throw new AppError('FORBIDDEN');

  const targetDate = query.date ?? todayVN();
  const rows = await prisma.appointment.findMany({
    where: { doctorId, date: toDbDate(targetDate), status: 'PAID' },
    include: { patient: { select: patientSelect } },
    orderBy: [{ ticketNumber: 'asc' }, { id: 'asc' }],
  });

  const counts: Record<VisitStatus, number> = {
    WAITING: 0,
    ARRIVED: 0,
    IN_PROGRESS: 0,
    COMPLETED: 0,
    NO_SHOW: 0,
  };
  const items = rows.map((row) => {
    const visitStatus = row.visitStatus ?? 'WAITING';
    counts[visitStatus]++;

    const { dateOfBirth, ...patient } = row.patient;
    return {
      timeSlot: row.timeSlot,
      appointment: {
        id: row.id,
        ticketNumber: row.ticketNumber,
        patient: { ...patient, birthYear: Number(fromDbDate(dateOfBirth).slice(0, 4)) },
        hasInsurance: row.hasInsurance,
        visitStatus,
      },
    };
  });

  const slots = TIME_SLOTS.map((timeSlot) => {
    const appointments = items
      .filter((item) => item.timeSlot === timeSlot)
      .map((item) => item.appointment);
    return { timeSlot, booked: appointments.length, capacity: SLOT_CAPACITY, appointments };
  });

  return { date: targetDate, counts, slots };
}

export async function getDoctorAppointmentDetail(doctorId: number | null, id: number) {
  if (doctorId === null) throw new AppError('FORBIDDEN');

  const row = await prisma.appointment.findUnique({
    where: { id },
    include: { patient: { select: { ...patientSelect, phone: true } } },
  });

  if (!row) throw new AppError('NOT_FOUND');
  if (row.doctorId !== doctorId) throw new AppError('FORBIDDEN');
  if (row.status !== 'PAID') throw new AppError('NOT_FOUND');

  const prev = await prisma.appointment.findFirst({
    where: { patientId: row.patientId, id: { not: row.id }, examResult: { isNot: null } },
    orderBy: [{ date: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
    select: {
      id: true,
      date: true,
      doctor: {
        select: { fullName: true, title: true, specialty: { select: { id: true, name: true } } },
      },
      examResult: { select: { resultText: true } },
      examImages: { select: { id: true, fileName: true }, orderBy: { id: 'asc' } },
    },
  });

  const previousVisit = prev
    ? {
        appointmentId: prev.id,
        date: fromDbDate(prev.date),
        specialty: prev.doctor.specialty,
        doctorName: `${prev.doctor.title} ${prev.doctor.fullName}`.trim(),
        summary: toSummary(prev.examResult?.resultText),
        images: prev.examImages.map((img) => ({
          id: img.id,
          name: img.fileName.replace(/\.[^.]+$/, ''),
          url: `/api/files/exam-images/${img.id}`,
        })),
      }
    : null;

  return {
    id: row.id,
    ticketNumber: row.ticketNumber,
    date: fromDbDate(row.date),
    timeSlot: row.timeSlot as TimeSlot,
    visitStatus: row.visitStatus ?? 'WAITING',
    hasInsurance: row.hasInsurance,
    reason: row.reason,
    patient: { ...row.patient, dateOfBirth: fromDbDate(row.patient.dateOfBirth) },
    previousVisit,
  };
}
