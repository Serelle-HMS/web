import type { VisitStatus } from '@prisma/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SLOT_CAPACITY, TIME_SLOTS } from '../../config/rules.js';
import { toDbDate, todayVN } from '../../lib/time.js';
import { doctorAppointmentParamsSchema, doctorDayAppointmentsQuerySchema } from './schema.js';
import { getDoctorAppointmentDetail, getDoctorDayAppointments } from './service.js';

const appointment = vi.hoisted(() => ({
  findMany: vi.fn(),
  findUnique: vi.fn(),
  findFirst: vi.fn(),
}));

vi.mock('../../lib/prisma.js', () => ({ prisma: { appointment } }));

const patient = {
  id: 42,
  fullName: 'Nguyễn An',
  patientCode: 'BN0042',
  gender: 'FEMALE',
  dateOfBirth: toDbDate('1991-12-31'),
  allergyStatus: 'HAS',
  allergyNote: 'Penicillin',
};

const currentVisit = {
  id: 20,
  ticketNumber: 3,
  doctorId: 7,
  patientId: patient.id,
  date: toDbDate('2026-12-06'),
  timeSlot: '09:00',
  status: 'PAID',
  visitStatus: null,
  hasInsurance: true,
  patient: { ...patient, phone: '0900000000' },
};

beforeEach(() => vi.resetAllMocks());
afterEach(() => vi.useRealTimers());

describe('doctor appointment schemas', () => {
  it.each([{}, { date: '' }])('defaults the date for %j', (query) => {
    expect(doctorDayAppointmentsQuerySchema.parse(query).date).toBeUndefined();
  });

  it('accepts a valid leap day', () => {
    expect(doctorDayAppointmentsQuerySchema.parse({ date: '2028-02-29' })).toEqual({
      date: '2028-02-29',
    });
  });

  it.each(['2026-02-30', '2026-00-01', '2026-2-01', ' 2026-12-06'])('rejects date %s', (date) => {
    expect(doctorDayAppointmentsQuerySchema.safeParse({ date }).success).toBe(false);
  });

  it('parses a positive integer route parameter', () => {
    expect(doctorAppointmentParamsSchema.parse({ id: '20' })).toEqual({ id: 20 });
  });

  it.each(['0', '-1', '1.5', 'abc', ''])('rejects appointment ID %j', (id) => {
    expect(doctorAppointmentParamsSchema.safeParse({ id }).success).toBe(false);
  });
});

describe('getDoctorDayAppointments', () => {
  it.each([{}, { date: '' }])(
    'uses the Vietnam date and selects paid appointments for %j',
    async (query) => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-12-05T18:00:00.000Z'));
      appointment.findMany.mockResolvedValue([]);

      const result = await getDoctorDayAppointments(
        7,
        doctorDayAppointmentsQuerySchema.parse(query),
      );

      expect(result.date).toBe(todayVN());
      expect(result.date).toBe('2026-12-06');
      expect(appointment.findMany).toHaveBeenCalledExactlyOnceWith({
        where: { doctorId: 7, date: toDbDate('2026-12-06'), status: 'PAID' },
        include: {
          patient: {
            select: {
              id: true,
              fullName: true,
              patientCode: true,
              gender: true,
              dateOfBirth: true,
              allergyStatus: true,
              allergyNote: true,
            },
          },
        },
        orderBy: [{ ticketNumber: 'asc' }, { id: 'asc' }],
      });
      expect(result.counts).toEqual({
        WAITING: 0,
        ARRIVED: 0,
        IN_PROGRESS: 0,
        COMPLETED: 0,
        NO_SHOW: 0,
      });
      expect(result.slots).toEqual(
        TIME_SLOTS.map((timeSlot) => ({
          timeSlot,
          booked: 0,
          capacity: SLOT_CAPACITY,
          appointments: [],
        })),
      );
    },
  );

  it('counts every visit status and groups appointments in ordered slots', async () => {
    const statuses: (VisitStatus | null)[] = [
      null,
      'ARRIVED',
      'IN_PROGRESS',
      'COMPLETED',
      'NO_SHOW',
      'WAITING',
    ];
    appointment.findMany.mockResolvedValue(
      statuses.map((visitStatus, index) => ({
        id: index + 10,
        ticketNumber: index + 1,
        timeSlot: index < 2 ? '09:00' : '07:00',
        patient,
        hasInsurance: index === 0,
        visitStatus,
      })),
    );

    const result = await getDoctorDayAppointments(7, { date: '2026-12-03' });

    expect(result.date).toBe('2026-12-03');
    expect(appointment.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { doctorId: 7, date: toDbDate(result.date), status: 'PAID' },
      }),
    );
    expect(result.counts).toEqual({
      WAITING: 2,
      ARRIVED: 1,
      IN_PROGRESS: 1,
      COMPLETED: 1,
      NO_SHOW: 1,
    });
    expect(result.slots.map(({ timeSlot }) => timeSlot)).toEqual(TIME_SLOTS);
    expect(result.slots.map(({ booked }) => booked)).toEqual([4, 2, 0, 0]);
    expect(result.slots.map(({ capacity }) => capacity)).toEqual(
      TIME_SLOTS.map(() => SLOT_CAPACITY),
    );
    expect(result.slots.map(({ appointments }) => appointments.map(({ id }) => id))).toEqual([
      [12, 13, 14, 15],
      [10, 11],
      [],
      [],
    ]);
    expect(result.slots[1].appointments[0]).toEqual({
      id: 10,
      ticketNumber: 1,
      patient: {
        id: 42,
        fullName: 'Nguyễn An',
        patientCode: 'BN0042',
        gender: 'FEMALE',
        birthYear: 1991,
        allergyStatus: 'HAS',
        allergyNote: 'Penicillin',
      },
      hasInsurance: true,
      visitStatus: 'WAITING',
    });
  });

  it('rejects a user without a doctor ID before querying', async () => {
    await expect(getDoctorDayAppointments(null, {})).rejects.toMatchObject({
      code: 'FORBIDDEN',
      status: 403,
    });
    expect(appointment.findMany).not.toHaveBeenCalled();
  });
});

describe('getDoctorAppointmentDetail', () => {
  it('rejects a user without a doctor ID before querying', async () => {
    await expect(getDoctorAppointmentDetail(null, 20)).rejects.toMatchObject({
      code: 'FORBIDDEN',
      status: 403,
    });
    expect(appointment.findUnique).not.toHaveBeenCalled();
  });

  it.each([
    null,
    { ...currentVisit, status: 'PENDING_PAYMENT' },
    { ...currentVisit, status: 'CANCELLED' },
  ])('returns NOT_FOUND for a missing or unpaid appointment %#', async (row) => {
    appointment.findUnique.mockResolvedValue(row);
    await expect(getDoctorAppointmentDetail(7, 20)).rejects.toMatchObject({
      code: 'NOT_FOUND',
      status: 404,
    });
    expect(appointment.findFirst).not.toHaveBeenCalled();
  });

  it('denies access to another doctor’s appointment', async () => {
    appointment.findUnique.mockResolvedValue({ ...currentVisit, doctorId: 8 });
    await expect(getDoctorAppointmentDetail(7, 20)).rejects.toMatchObject({
      code: 'FORBIDDEN',
      status: 403,
    });
    expect(appointment.findFirst).not.toHaveBeenCalled();
  });

  it('returns the detail with a null previous visit when there is no result', async () => {
    appointment.findUnique.mockResolvedValue(currentVisit);
    appointment.findFirst.mockResolvedValue(null);

    await expect(getDoctorAppointmentDetail(7, 20)).resolves.toEqual({
      id: 20,
      ticketNumber: 3,
      date: '2026-12-06',
      timeSlot: '09:00',
      visitStatus: 'WAITING',
      hasInsurance: true,
      patient: { ...currentVisit.patient, dateOfBirth: '1991-12-31' },
      previousVisit: null,
    });
    expect(appointment.findUnique).toHaveBeenCalledWith({
      where: { id: 20 },
      include: {
        patient: {
          select: {
            id: true,
            fullName: true,
            patientCode: true,
            gender: true,
            dateOfBirth: true,
            phone: true,
            allergyStatus: true,
            allergyNote: true,
          },
        },
      },
    });
  });

  it('summarizes the latest visit with a result across doctors and maps image links', async () => {
    const firstLine = 'A'.repeat(80);
    appointment.findUnique.mockResolvedValue(currentVisit);
    appointment.findFirst.mockResolvedValue({
      id: 11,
      date: toDbDate('2026-11-03'),
      doctorId: 8,
      doctor: { fullName: 'Trần Bình', title: 'BS.', specialty: { id: 3, name: 'Nội khoa' } },
      examResult: { resultText: `\n  ${firstLine} additional text\nsecond line` },
      examImages: [{ id: 8, fileName: 'anh.kiem-tra.jpg' }],
    });

    const result = await getDoctorAppointmentDetail(7, 20);

    expect(appointment.findFirst).toHaveBeenCalledExactlyOnceWith({
      where: { patientId: 42, id: { not: 20 }, examResult: { isNot: null } },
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
    expect(result.previousVisit).toEqual({
      appointmentId: 11,
      date: '2026-11-03',
      specialty: { id: 3, name: 'Nội khoa' },
      doctorName: 'BS. Trần Bình',
      summary: `${firstLine}…`,
      images: [{ id: 8, name: 'anh.kiem-tra', url: '/api/files/exam-images/8' }],
    });
  });
});
