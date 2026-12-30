import type { Prisma } from '@prisma/client';

export const HOLD_DURATION_MS = 15 * 60_000;

export function lockBookingSlot(
  tx: Prisma.TransactionClient,
  doctorId: number,
  date: string,
  timeSlot: string,
) {
  return tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`p5:slot:${doctorId}:${date}:${timeSlot}`}))`;
}

export function lockAppointment(tx: Prisma.TransactionClient, appointmentId: number) {
  return tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`appointment:${appointmentId}`}))`;
}

export const pendingHold = (now: Date) =>
  ({
    status: 'PENDING_PAYMENT',
    holdExpiresAt: { gt: now },
  }) satisfies Prisma.AppointmentWhereInput;

export const activeBooking = (now: Date) =>
  ({ OR: [{ status: 'PAID' }, pendingHold(now)] }) satisfies Prisma.AppointmentWhereInput;

export function lockPatientBookings(tx: Prisma.TransactionClient, patientId: number) {
  return tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`p5:patient:${patientId}`}))`;
}
