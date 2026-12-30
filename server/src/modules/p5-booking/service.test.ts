import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MAX_PENDING_PER_PATIENT, SLOT_CAPACITY } from '../../config/rules.js';
import { appointmentInclude, type AppointmentWithRelations } from '../../lib/dto/appointment.js';
import {
  createAppointmentSchema,
  doctorParamsSchema,
  doctorsQuerySchema,
  slotsQuerySchema,
  specialtyParamsSchema,
} from './schema.js';
import {
  createAppointment,
  listDoctorSlots,
  listSpecialties,
  listSpecialtyDoctors,
} from './service.js';

const { prisma, tx } = vi.hoisted(() => {
  const tx = {
    $executeRaw: vi.fn(),
    doctor: { findUnique: vi.fn() },
    appointment: { count: vi.fn(), findFirst: vi.fn(), create: vi.fn() },
  };
  return {
    tx,
    prisma: {
      specialty: { findMany: vi.fn(), findUnique: vi.fn() },
      doctor: { findUnique: vi.fn() },
      appointment: { groupBy: vi.fn() },
      $transaction: vi.fn(),
    },
  };
});

vi.mock('../../lib/prisma.js', () => ({ prisma }));

const today = '2026-12-07';
const date = '2026-12-08';
const dbDate = new Date(`${date}T00:00:00.000Z`);
const activeStatusFilter = () => ({
  OR: [{ status: 'PAID' }, { status: 'PENDING_PAYMENT', holdExpiresAt: { gt: new Date() } }],
});
// Mục 5.39: bác sĩ đang nhận khám và tài khoản còn hoạt động.
const accepting = { isAcceptingBookings: true, user: { isActive: true } };
const body = { doctorId: 1, date, timeSlot: '07:00' } as const;
const input = { ...body, hasInsurance: true };
const patientId = 2;
const summary = { id: 1, fullName: 'Nguyễn Văn An', title: 'BS.', room: 'Phòng 101' };
const doctorCard = {
  ...summary,
  avatarUrl: null,
  floor: 'Tầng 1',
  experience: 'Hơn 12 năm kinh nghiệm.',
  scopeText: 'Khám bệnh lý tiêu hóa.',
  tags: ['Gan mật'],
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(`${today}T09:00:00+07:00`));
});

afterEach(() => vi.useRealTimers());

describe('booking schemas', () => {
  it.each([undefined, '2026-02-30', '2026-12-00', '2026-2-08', '12/08/2026'])(
    'rejects invalid or missing date %s for slots and appointments',
    (date) => {
      expect(slotsQuerySchema.safeParse({ date }).success).toBe(false);
      expect(createAppointmentSchema.safeParse({ ...body, date }).success).toBe(false);
    },
  );

  it('accepts a leap day and coerces positive integer route IDs', () => {
    expect(slotsQuerySchema.parse({ date: '2028-02-29' })).toEqual({ date: '2028-02-29' });
    expect(specialtyParamsSchema.parse({ id: '2' })).toEqual({ id: 2 });
    expect(doctorParamsSchema.parse({ doctorId: '3' })).toEqual({ doctorId: 3 });
  });

  it('allows omitted date and validates optional date on doctorsQuerySchema', () => {
    expect(doctorsQuerySchema.parse({})).toEqual({});
    expect(doctorsQuerySchema.parse({ date: '2026-12-08' })).toEqual({ date: '2026-12-08' });
    for (const invalid of ['', '2026-02-30', '12/08/2026']) {
      expect(doctorsQuerySchema.safeParse({ date: invalid }).success).toBe(false);
    }
  });

  it.each([0, -1, 1.5])('rejects invalid IDs (%s)', (id) => {
    expect(specialtyParamsSchema.safeParse({ id: String(id) }).success).toBe(false);
    expect(doctorParamsSchema.safeParse({ doctorId: String(id) }).success).toBe(false);
    expect(createAppointmentSchema.safeParse({ ...body, doctorId: id }).success).toBe(false);
  });

  it('rejects an unsupported slot and a non-boolean insurance value', () => {
    expect(createAppointmentSchema.safeParse({ ...body, timeSlot: '08:00' }).success).toBe(false);
    expect(createAppointmentSchema.safeParse({ ...body, hasInsurance: 'false' }).success).toBe(
      false,
    );
  });

  it('requires boolean hasInsurance, preserves explicit booleans, and rejects missing/non-boolean values [SE-39]', () => {
    expect(createAppointmentSchema.safeParse(body).success).toBe(false);
    expect(createAppointmentSchema.safeParse({ ...body, hasInsurance: null }).success).toBe(false);
    expect(createAppointmentSchema.safeParse({ ...body, hasInsurance: 1 }).success).toBe(false);
    expect(createAppointmentSchema.parse({ ...body, hasInsurance: false }).hasInsurance).toBe(
      false,
    );
    expect(createAppointmentSchema.parse(input).hasInsurance).toBe(true);
  });

  it('strips any client-supplied price field from booking input [SE-41]', () => {
    const parsed = createAppointmentSchema.parse({ ...input, price: 1 });
    expect(parsed).toEqual(input);
    expect('price' in parsed).toBe(false);
  });
});

describe('listSpecialties', () => {
  it('returns specialty details and doctor summaries sorted by ID', async () => {
    const row = {
      id: 1,
      name: 'Tiêu hóa',
      shortDescription: 'Khám tiêu hóa.',
      price: 150000,
      scope: ['Đau thượng vị'],
      note: 'Mang theo kết quả khám cũ.',
      doctors: [summary],
    };
    prisma.specialty.findMany.mockResolvedValue([row]);

    await expect(listSpecialties()).resolves.toEqual([row]);
    expect(prisma.specialty.findMany).toHaveBeenCalledWith({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        shortDescription: true,
        price: true,
        scope: true,
        note: true,
        doctors: {
          where: accepting,
          select: { id: true, fullName: true, title: true, room: true },
          orderBy: { id: 'asc' },
        },
      },
      orderBy: { id: 'asc' },
    });
  });
});

describe('listSpecialtyDoctors', () => {
  it('returns doctor cards with the specialty price without querying groupBy when date is omitted', async () => {
    prisma.specialty.findUnique.mockResolvedValue({
      price: 150000,
      isActive: true,
      doctors: [doctorCard],
    });

    await expect(listSpecialtyDoctors(1)).resolves.toEqual([{ ...doctorCard, price: 150000 }]);
    expect(prisma.specialty.findUnique).toHaveBeenCalledWith({
      where: { id: 1 },
      select: {
        price: true,
        isActive: true,
        doctors: {
          where: accepting,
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
    expect(prisma.appointment.groupBy).not.toHaveBeenCalled();
  });

  it('rejects a missing specialty', async () => {
    prisma.specialty.findUnique.mockResolvedValue(null);
    await expect(listSpecialtyDoctors(1)).rejects.toMatchObject({ code: 'NOT_FOUND', status: 404 });
  });

  it.each(['2026-12-12', '2026-12-04', '2027-01-07'])(
    'rejects disallowed date %s before querying database',
    async (disallowedDate) => {
      await expect(listSpecialtyDoctors(1, disallowedDate)).rejects.toMatchObject({
        code: 'DATE_NOT_ALLOWED',
        status: 400,
      });
      expect(prisma.specialty.findUnique).not.toHaveBeenCalled();
      expect(prisma.appointment.groupBy).not.toHaveBeenCalled();
    },
  );

  it('returns an empty list without groupBy when all slots today have ended', async () => {
    vi.setSystemTime(new Date(`${today}T17:00:00+07:00`));
    prisma.specialty.findUnique.mockResolvedValue({
      price: 150000,
      isActive: true,
      doctors: [doctorCard],
    });

    await expect(listSpecialtyDoctors(1, today)).resolves.toEqual([]);
    expect(prisma.appointment.groupBy).not.toHaveBeenCalled();
  });

  it('filters doctors with a single groupBy query and keeps ALMOST_FULL doctors', async () => {
    const secondDoctor = {
      ...doctorCard,
      id: 2,
      fullName: 'Trần Thị Bình',
      room: 'Phòng 102',
    };
    prisma.specialty.findUnique.mockResolvedValue({
      price: 150000,
      isActive: true,
      doctors: [doctorCard, secondDoctor],
    });
    prisma.appointment.groupBy.mockResolvedValue([
      { doctorId: 1, timeSlot: '07:00', _count: { _all: SLOT_CAPACITY } },
      { doctorId: 1, timeSlot: '09:00', _count: { _all: SLOT_CAPACITY } },
      { doctorId: 1, timeSlot: '13:00', _count: { _all: SLOT_CAPACITY } },
      { doctorId: 1, timeSlot: '15:00', _count: { _all: SLOT_CAPACITY } },
      { doctorId: 2, timeSlot: '07:00', _count: { _all: SLOT_CAPACITY } },
      { doctorId: 2, timeSlot: '09:00', _count: { _all: SLOT_CAPACITY } },
      { doctorId: 2, timeSlot: '13:00', _count: { _all: SLOT_CAPACITY } },
      { doctorId: 2, timeSlot: '15:00', _count: { _all: SLOT_CAPACITY - 1 } },
    ]);

    await expect(listSpecialtyDoctors(1, date)).resolves.toEqual([
      { ...secondDoctor, price: 150000 },
    ]);
    expect(prisma.appointment.groupBy).toHaveBeenCalledTimes(1);
    expect(prisma.appointment.groupBy).toHaveBeenCalledWith({
      by: ['doctorId', 'timeSlot'],
      where: {
        doctorId: { in: [1, 2] },
        date: dbDate,
        timeSlot: { in: ['07:00', '09:00', '13:00', '15:00'] },
        ...activeStatusFilter(),
      },
      _count: { _all: true },
    });
  });

  it('ignores passed slots today even when passed slots have remaining capacity', async () => {
    prisma.specialty.findUnique.mockResolvedValue({
      price: 150000,
      isActive: true,
      doctors: [doctorCard],
    });
    prisma.appointment.groupBy.mockResolvedValue([
      { doctorId: 1, timeSlot: '09:00', _count: { _all: SLOT_CAPACITY } },
      { doctorId: 1, timeSlot: '13:00', _count: { _all: SLOT_CAPACITY } },
      { doctorId: 1, timeSlot: '15:00', _count: { _all: SLOT_CAPACITY } },
    ]);

    await expect(listSpecialtyDoctors(1, today)).resolves.toEqual([]);
    expect(prisma.appointment.groupBy).toHaveBeenCalledWith({
      by: ['doctorId', 'timeSlot'],
      where: {
        doctorId: { in: [1] },
        date: new Date(`${today}T00:00:00.000Z`),
        timeSlot: { in: ['09:00', '13:00', '15:00'] },
        ...activeStatusFilter(),
      },
      _count: { _all: true },
    });
  });
});

describe('listDoctorSlots', () => {
  it.each(['2026-12-12', '2026-12-04', '2027-01-07'])(
    'rejects disallowed date %s',
    async (date) => {
      await expect(listDoctorSlots(1, date)).rejects.toMatchObject({
        code: 'DATE_NOT_ALLOWED',
        status: 400,
      });
      expect(prisma.doctor.findUnique).not.toHaveBeenCalled();
    },
  );

  it('rejects a missing doctor', async () => {
    prisma.doctor.findUnique.mockResolvedValue(null);
    await expect(listDoctorSlots(1, date)).rejects.toMatchObject({
      code: 'NOT_FOUND',
      status: 404,
    });
    expect(prisma.appointment.groupBy).not.toHaveBeenCalled();
  });

  it('returns all four slot states in order with active counts', async () => {
    prisma.doctor.findUnique.mockResolvedValue({ ...accepting, specialty: { isActive: true } });
    prisma.appointment.groupBy.mockResolvedValue([
      { timeSlot: '13:00', _count: { _all: 15 } },
      { timeSlot: '07:00', _count: { _all: 16 } },
      { timeSlot: '09:00', _count: { _all: 12 } },
    ]);

    await expect(listDoctorSlots(1, today)).resolves.toEqual([
      { timeSlot: '07:00', booked: 16, capacity: 15, remaining: 0, state: 'PASSED' },
      { timeSlot: '09:00', booked: 12, capacity: 15, remaining: 3, state: 'ALMOST_FULL' },
      { timeSlot: '13:00', booked: 15, capacity: 15, remaining: 0, state: 'FULL' },
      { timeSlot: '15:00', booked: 0, capacity: 15, remaining: 15, state: 'AVAILABLE' },
    ]);
    expect(prisma.appointment.groupBy).toHaveBeenCalledWith({
      by: ['timeSlot'],
      where: { doctorId: 1, date: new Date(`${today}T00:00:00.000Z`), ...activeStatusFilter() },
      _count: { _all: true },
    });
  });
});

describe('createAppointment', () => {
  beforeEach(() => {
    prisma.$transaction.mockImplementation((run: (transaction: typeof tx) => Promise<unknown>) =>
      run(tx),
    );
    tx.$executeRaw.mockResolvedValue(0);
    tx.doctor.findUnique.mockResolvedValue({
      ...accepting,
      specialty: { id: 1, price: 150000, isActive: true },
    });
    tx.appointment.count.mockResolvedValue(0);
    tx.appointment.findFirst.mockResolvedValue(null);
  });

  it('requires a patient profile', async () => {
    await expect(createAppointment(null, input)).rejects.toMatchObject({
      code: 'PROFILE_REQUIRED',
      status: 403,
    });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects a disallowed date before the transaction', async () => {
    await expect(
      createAppointment(patientId, { ...input, date: '2026-12-12' }),
    ).rejects.toMatchObject({
      code: 'DATE_NOT_ALLOWED',
      status: 400,
    });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects a slot that has ended before the transaction', async () => {
    await expect(createAppointment(patientId, { ...input, date: today })).rejects.toMatchObject({
      code: 'SLOT_PASSED',
      status: 400,
    });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects a missing doctor', async () => {
    tx.doctor.findUnique.mockResolvedValue(null);
    await expect(createAppointment(patientId, input)).rejects.toMatchObject({
      code: 'NOT_FOUND',
      status: 404,
    });
    expect(tx.appointment.count).not.toHaveBeenCalled();
  });

  it('rejects a patient at the pending appointment limit', async () => {
    tx.appointment.count.mockResolvedValueOnce(MAX_PENDING_PER_PATIENT);
    await expect(createAppointment(patientId, input)).rejects.toMatchObject({
      code: 'TOO_MANY_PENDING',
      status: 409,
    });
    expect(tx.appointment.findFirst).not.toHaveBeenCalled();
  });

  it('rejects an active appointment at the same time, including with a different doctor', async () => {
    tx.appointment.findFirst.mockResolvedValue({ id: 7 });
    await expect(createAppointment(patientId, input)).rejects.toMatchObject({
      code: 'DUPLICATE_BOOKING',
      status: 409,
    });
    expect(tx.appointment.count).toHaveBeenCalledTimes(1);
  });

  it('rejects a slot at capacity', async () => {
    tx.appointment.count.mockResolvedValueOnce(0).mockResolvedValueOnce(SLOT_CAPACITY);
    await expect(createAppointment(patientId, input)).rejects.toMatchObject({
      code: 'SLOT_FULL',
      status: 409,
    });
    expect(tx.appointment.create).not.toHaveBeenCalled();
  });

  it('locks the slot and patient before checking availability and creates a pending appointment', async () => {
    const data = {
      patientId,
      doctorId: 1,
      date: dbDate,
      timeSlot: '07:00',
      status: 'PENDING_PAYMENT',
      visitStatus: null,
      ticketNumber: null,
      hasInsurance: true,
      reason: null,
      price: 150000,
    } as const;
    const created: AppointmentWithRelations = {
      ...data,
      id: 42,
      createdAt: new Date(),
      cancelledAt: null,
      holdExpiresAt: new Date(8_640_000_000_000_000),
      doctor: { ...summary, floor: 'Tầng 1', specialty: { id: 1, name: 'Tiêu hóa' } },
      patient: {
        fullName: 'Bệnh nhân thử nghiệm',
        patientCode: 'BN002',
        allergyStatus: 'NONE',
        allergyNote: null,
        user: { email: 'patient@serelle.test' },
      },
      payment: null,
      examResult: null,
    };
    tx.appointment.create.mockResolvedValue(created);

    await expect(createAppointment(patientId, input)).resolves.toMatchObject({
      id: 42,
      status: 'PENDING_PAYMENT',
      visitStatus: null,
      ticketNumber: null,
      price: 150000,
      hasInsurance: true,
      date,
      timeSlot: '07:00',
      specialty: { id: 1, name: 'Tiêu hóa' },
      payment: null,
    });
    const lockSql = ['SELECT pg_advisory_xact_lock(hashtext(', '))'];
    expect(tx.$executeRaw).toHaveBeenCalledTimes(2);
    expect(tx.$executeRaw).toHaveBeenNthCalledWith(1, lockSql, `p5:slot:1:${date}:07:00`);
    expect(tx.$executeRaw).toHaveBeenNthCalledWith(2, lockSql, `p5:patient:${patientId}`);
    expect(tx.$executeRaw.mock.invocationCallOrder[1]).toBeLessThan(
      tx.doctor.findUnique.mock.invocationCallOrder[0],
    );
    expect(tx.appointment.count).toHaveBeenNthCalledWith(1, {
      where: { patientId, status: 'PENDING_PAYMENT', holdExpiresAt: { gt: new Date() } },
    });
    const activeSlot = { date: dbDate, timeSlot: '07:00', ...activeStatusFilter() };
    expect(tx.appointment.findFirst).toHaveBeenCalledWith({
      where: { patientId, ...activeSlot },
      select: { id: true },
    });
    expect(tx.appointment.count).toHaveBeenNthCalledWith(2, {
      where: { doctorId: 1, ...activeSlot },
    });
    expect(tx.appointment.create).toHaveBeenCalledWith({
      data: { ...data, holdExpiresAt: new Date(Date.now() + 900_000) },
      include: appointmentInclude,
    });
  });

  it('locks specialty price (300000 for Thần kinh) from database [SE-41]', async () => {
    tx.doctor.findUnique.mockResolvedValue({
      ...accepting,
      specialty: { id: 6, price: 300000, isActive: true },
    });
    const data = {
      patientId,
      doctorId: 11,
      date: dbDate,
      timeSlot: '07:00',
      status: 'PENDING_PAYMENT',
      visitStatus: null,
      ticketNumber: null,
      hasInsurance: true,
      reason: null,
      price: 300000,
    } as const;
    const created: AppointmentWithRelations = {
      ...data,
      id: 99,
      createdAt: new Date(),
      cancelledAt: null,
      holdExpiresAt: new Date(8_640_000_000_000_000),
      doctor: {
        id: 11,
        fullName: 'Trịnh Minh Khôi',
        title: 'ThS. BS.',
        room: 'Phòng 205',
        floor: 'Tầng 2',
        specialty: { id: 6, name: 'Thần kinh' },
      },
      patient: {
        fullName: 'Bệnh nhân thử nghiệm',
        patientCode: 'BN002',
        allergyStatus: 'NONE',
        allergyNote: null,
        user: { email: 'patient@serelle.test' },
      },
      payment: null,
      examResult: null,
    };
    tx.appointment.create.mockResolvedValue(created);

    await expect(createAppointment(patientId, { ...input, doctorId: 11 })).resolves.toMatchObject({
      id: 99,
      price: 300000,
      specialty: { id: 6, name: 'Thần kinh' },
    });
    expect(tx.appointment.create).toHaveBeenCalledWith({
      data: { ...data, holdExpiresAt: new Date(Date.now() + 900_000) },
      include: appointmentInclude,
    });
  });
});
