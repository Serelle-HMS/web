import type { Prisma } from '@prisma/client';
import {
  ALMOST_FULL_THRESHOLD,
  MAX_PENDING_PER_PATIENT,
  SLOT_CAPACITY,
  TIME_SLOTS,
} from '../../config/rules.js';
import { appointmentInclude, toAppointmentDto } from '../../lib/dto/appointment.js';
import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { isSlotEnded, toDbDate } from '../../lib/time.js';
import { assertBookingDateAllowed, filterAvailableDoctorsByDate } from '../p4-dates/service.js';
import type { CreateAppointmentBody } from './schema.js';

import {
  activeBooking,
  HOLD_DURATION_MS,
  lockBookingSlot,
  lockPatientBookings,
  pendingHold,
} from '../../lib/appointment-state.js';

// Mục 5.39: bác sĩ tạm ngưng hoặc bị khóa tài khoản không nhận thêm lịch.
const acceptingDoctorWhere = {
  isAcceptingBookings: true,
  user: { isActive: true },
} satisfies Prisma.DoctorWhereInput;

const bookingStatusSelect = {
  isAcceptingBookings: true,
  user: { select: { isActive: true } },
} satisfies Prisma.DoctorSelect;

function assertAcceptingBookings(doctor: {
  isAcceptingBookings: boolean;
  user: { isActive: boolean };
  specialty: { isActive: boolean };
}): void {
  if (!doctor.isAcceptingBookings || !doctor.user.isActive || !doctor.specialty.isActive) {
    throw new AppError('NOT_ACCEPTING');
  }
}

export function listSpecialties() {
  return prisma.specialty.findMany({
    where: { isActive: true },
    select: {
      id: true,
      name: true,
      shortDescription: true,
      price: true,
      scope: true,
      note: true,
      doctors: {
        where: acceptingDoctorWhere,
        select: { id: true, fullName: true, title: true, room: true },
        orderBy: { id: 'asc' },
      },
    },
    orderBy: { id: 'asc' },
  });
}

export async function listSpecialtyDoctors(id: number, date?: string) {
  if (date !== undefined) {
    assertBookingDateAllowed(date);
  }

  const specialty = await prisma.specialty.findUnique({
    where: { id },
    select: {
      price: true,
      isActive: true,
      doctors: {
        where: acceptingDoctorWhere,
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
  if (!specialty.isActive) return [];

  if (!date) {
    return specialty.doctors.map((doctor) => ({ ...doctor, price: specialty.price }));
  }

  const availableDoctors = await filterAvailableDoctorsByDate(specialty.doctors, date);
  return availableDoctors.map((doctor) => ({ ...doctor, price: specialty.price }));
}

export async function listDoctorSlots(doctorId: number, date: string) {
  assertBookingDateAllowed(date);

  const doctor = await prisma.doctor.findUnique({
    where: { id: doctorId },
    select: { ...bookingStatusSelect, specialty: { select: { isActive: true } } },
  });
  if (!doctor) throw new AppError('NOT_FOUND');
  assertAcceptingBookings(doctor);

  const counts = await prisma.appointment.groupBy({
    by: ['timeSlot'],
    where: { doctorId, date: toDbDate(date), ...activeBooking(new Date()) },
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

  const { doctorId, date, timeSlot, hasInsurance, reason } = input;
  assertBookingDateAllowed(date);
  if (isSlotEnded(date, timeSlot)) throw new AppError('SLOT_PASSED');

  const dbDate = toDbDate(date);
  const created = await prisma.$transaction(
    async (tx) => {
      await lockBookingSlot(tx, doctorId, date, timeSlot);
      await lockPatientBookings(tx, patientId);

      const doctor = await tx.doctor.findUnique({
        where: { id: doctorId },
        select: {
          ...bookingStatusSelect,
          specialty: { select: { id: true, price: true, isActive: true } },
        },
      });
      if (!doctor) throw new AppError('NOT_FOUND');
      assertAcceptingBookings(doctor);

      const now = new Date();
      const pending = await tx.appointment.count({
        where: { patientId, ...pendingHold(now) },
      });
      if (pending >= MAX_PENDING_PER_PATIENT) throw new AppError('TOO_MANY_PENDING');

      const activeSlot = { date: dbDate, timeSlot, ...activeBooking(now) };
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
          holdExpiresAt: new Date(now.getTime() + HOLD_DURATION_MS),
          visitStatus: null,
          ticketNumber: null,
          hasInsurance,
          reason: reason || null,
          price: doctor.specialty.price,
        },
        include: appointmentInclude,
      });
    },
    { isolationLevel: 'ReadCommitted' },
  );

  return toAppointmentDto(created);
}
