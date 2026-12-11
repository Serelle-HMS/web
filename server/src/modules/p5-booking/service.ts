import type { AppointmentStatus } from '@prisma/client';
import {
  ALMOST_FULL_THRESHOLD,
  MAX_PENDING_PER_PATIENT,
  SLOT_CAPACITY,
  TIME_SLOTS,
} from '../../config/rules.js';
import { appointmentInclude, toAppointmentDto } from '../../lib/dto/appointment.js';
import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { isSlotEnded, isWeekday, isWithinBookingWindow, toDbDate } from '../../lib/time.js';
import type { CreateAppointmentBody } from './schema.js';

const activeStatuses: AppointmentStatus[] = ['PENDING_PAYMENT', 'PAID'];

function assertBookingDate(date: string): void {
  if (!isWeekday(date) || !isWithinBookingWindow(date)) {
    throw new AppError('DATE_NOT_ALLOWED');
  }
}

export function listSpecialties() {
  return prisma.specialty.findMany({
    select: {
      id: true,
      name: true,
      shortDescription: true,
      price: true,
      scope: true,
      note: true,
      doctors: {
        select: { id: true, fullName: true, title: true, room: true },
        orderBy: { id: 'asc' },
      },
    },
    orderBy: { id: 'asc' },
  });
}

export async function listSpecialtyDoctors(id: number, date?: string) {
  if (date !== undefined) {
    assertBookingDate(date);
  }

  const specialty = await prisma.specialty.findUnique({
    where: { id },
    select: {
      price: true,
      doctors: {
        select: {
          id: true,
          fullName: true,
          title: true,
          avatarUrl: true,
          room: true,
          floor: true,
          experience: true,
          scopeText: true,
          tags: true,
        },
        orderBy: { id: 'asc' },
      },
    },
  });
  if (!specialty) throw new AppError('NOT_FOUND');

  if (!date) {
    return specialty.doctors.map((doctor) => ({ ...doctor, price: specialty.price }));
  }

  const selectableSlots = TIME_SLOTS.filter((slot) => !isSlotEnded(date, slot));
  if (selectableSlots.length === 0 || specialty.doctors.length === 0) {
    return [];
  }

  const counts = await prisma.appointment.groupBy({
    by: ['doctorId', 'timeSlot'],
    where: {
      doctorId: { in: specialty.doctors.map((doctor) => doctor.id) },
      date: toDbDate(date),
      timeSlot: { in: selectableSlots },
      status: { in: activeStatuses },
    },
    _count: { _all: true },
  });
  const bookedByDoctorSlot = new Map(
    counts.map(({ doctorId, timeSlot, _count }) => [`${doctorId}:${timeSlot}`, _count._all]),
  );

  return specialty.doctors
    .filter((doctor) =>
      selectableSlots.some(
        (slot) => (bookedByDoctorSlot.get(`${doctor.id}:${slot}`) ?? 0) < SLOT_CAPACITY,
      ),
    )
    .map((doctor) => ({ ...doctor, price: specialty.price }));
}

export async function listDoctorSlots(doctorId: number, date: string) {
  assertBookingDate(date);

  const doctor = await prisma.doctor.findUnique({ where: { id: doctorId }, select: { id: true } });
  if (!doctor) throw new AppError('NOT_FOUND');

  const counts = await prisma.appointment.groupBy({
    by: ['timeSlot'],
    where: { doctorId, date: toDbDate(date), status: { in: activeStatuses } },
    _count: { _all: true },
  });
  const bookedBySlot = new Map(counts.map(({ timeSlot, _count }) => [timeSlot, _count._all]));

  return TIME_SLOTS.map((timeSlot) => {
    const booked = bookedBySlot.get(timeSlot) ?? 0;
    const remaining = Math.max(0, SLOT_CAPACITY - booked);
    let state: 'PASSED' | 'FULL' | 'ALMOST_FULL' | 'AVAILABLE' = 'AVAILABLE';
    if (isSlotEnded(date, timeSlot)) state = 'PASSED';
    else if (remaining === 0) state = 'FULL';
    else if (remaining <= ALMOST_FULL_THRESHOLD) state = 'ALMOST_FULL';

    return { timeSlot, booked, capacity: SLOT_CAPACITY, remaining, state };
  });
}

export async function createAppointment(patientId: number | null, input: CreateAppointmentBody) {
  if (!patientId) throw new AppError('PROFILE_REQUIRED');

  const { doctorId, date, timeSlot, hasInsurance } = input;
  assertBookingDate(date);
  if (isSlotEnded(date, timeSlot)) throw new AppError('SLOT_PASSED');

  const dbDate = toDbDate(date);
  const created = await prisma.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`p5:slot:${doctorId}:${date}:${timeSlot}`}))`;
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`p5:patient:${patientId}`}))`;

      const doctor = await tx.doctor.findUnique({
        where: { id: doctorId },
        select: { id: true, specialty: { select: { id: true, price: true } } },
      });
      if (!doctor) throw new AppError('NOT_FOUND');

      const pending = await tx.appointment.count({
        where: { patientId, status: 'PENDING_PAYMENT' },
      });
      if (pending >= MAX_PENDING_PER_PATIENT) throw new AppError('TOO_MANY_PENDING');

      const activeSlot = { date: dbDate, timeSlot, status: { in: activeStatuses } };
      const duplicate = await tx.appointment.findFirst({
        where: { patientId, ...activeSlot },
        select: { id: true },
      });
      if (duplicate) throw new AppError('DUPLICATE_BOOKING');

      const booked = await tx.appointment.count({ where: { doctorId, ...activeSlot } });
      if (booked >= SLOT_CAPACITY) throw new AppError('SLOT_FULL');

      return tx.appointment.create({
        data: {
          patientId,
          doctorId,
          date: dbDate,
          timeSlot,
          status: 'PENDING_PAYMENT',
          visitStatus: null,
          ticketNumber: null,
          hasInsurance,
          price: doctor.specialty.price,
        },
        include: appointmentInclude,
      });
    },
    { isolationLevel: 'ReadCommitted' },
  );

  return toAppointmentDto(created);
}
