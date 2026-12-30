import type { Prisma } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CLINIC_INFO } from '../../config/clinic.js';
import {
  appointmentInclude,
  assignTicketNumber,
  type AppointmentWithRelations,
} from '../../lib/dto/appointment.js';
import { ticketParamsSchema } from './schema.js';
import { getAppointmentTicket } from './service.js';

const { prisma } = vi.hoisted(() => ({
  prisma: {
    appointment: {
      findUnique: vi.fn(),
    },
  },
}));

vi.mock('../../lib/prisma.js', () => ({ prisma }));

const baseRow: AppointmentWithRelations = {
  id: 10,
  patientId: 2,
  doctorId: 5,
  date: new Date('2026-12-08T00:00:00.000Z'),
  timeSlot: '09:00',
  status: 'PAID',
  visitStatus: 'WAITING',
  hasInsurance: true,
  reason: null,
  price: 150_000,
  ticketNumber: 4,
  createdAt: new Date('2026-12-07T01:00:00.000Z'),
  cancelledAt: null,
  holdExpiresAt: new Date(8_640_000_000_000_000),
  patient: {
    fullName: 'Nguyễn Thị Hoa',
    patientCode: 'BN000001',
    allergyStatus: 'NONE',
    allergyNote: null,
    user: { email: 'benhnhan@serelle.test' },
  },
  doctor: {
    id: 5,
    fullName: 'Nguyễn Văn An',
    title: 'BS.',
    room: 'Phòng 101',
    floor: 'Tầng 1',
    specialty: { id: 1, name: 'Tiêu hóa' },
  },
  payment: {
    method: 'QR',
    status: 'PAID',
    invoiceNumber: 'HD-2026-000004',
    paidAt: new Date('2026-12-07T01:05:00.000Z'),
    refundedAt: null,
  },
  examResult: null,
};

beforeEach(() => {
  vi.resetAllMocks();
});

describe('ticketParamsSchema', () => {
  it('coerces positive integer ID strings', () => {
    expect(ticketParamsSchema.parse({ id: '42' })).toEqual({ id: 42 });
  });

  it.each(['0', '-1', '1.5', 'abc'])('rejects invalid ticket id %s', (id) => {
    expect(ticketParamsSchema.safeParse({ id }).success).toBe(false);
  });
});

describe('getAppointmentTicket', () => {
  it('throws NOT_FOUND when appointment does not exist', async () => {
    prisma.appointment.findUnique.mockResolvedValue(null);

    await expect(
      getAppointmentTicket({ role: 'PATIENT', patientId: 2, doctorId: null }, 999),
    ).rejects.toMatchObject({ code: 'NOT_FOUND', status: 404 });
    expect(prisma.appointment.findUnique).toHaveBeenCalledWith({
      where: { id: 999 },
      include: appointmentInclude,
    });
  });

  it.each([
    { label: 'another patient', user: { role: 'PATIENT' as const, patientId: 99, doctorId: null } },
    {
      label: 'patient without profile',
      user: { role: 'PATIENT' as const, patientId: null, doctorId: null },
    },
    { label: 'another doctor', user: { role: 'DOCTOR' as const, patientId: null, doctorId: 99 } },
  ])('throws FORBIDDEN for $label', async ({ user }) => {
    prisma.appointment.findUnique.mockResolvedValue(baseRow);

    await expect(getAppointmentTicket(user, baseRow.id)).rejects.toMatchObject({
      code: 'FORBIDDEN',
      status: 403,
    });
  });

  it('returns AppointmentDto for owning patient and assigned doctor', async () => {
    prisma.appointment.findUnique.mockResolvedValue(baseRow);

    const patientRes = await getAppointmentTicket(
      { role: 'PATIENT', patientId: 2, doctorId: null },
      10,
    );
    const doctorRes = await getAppointmentTicket(
      { role: 'DOCTOR', patientId: null, doctorId: 5 },
      10,
    );

    expect(patientRes).toEqual(doctorRes);
    expect(patientRes).toEqual({
      id: 10,
      status: 'PAID',
      visitStatus: 'WAITING',
      ticketNumber: 4,
      date: '2026-12-08',
      timeSlot: '09:00',
      specialty: { id: 1, name: 'Tiêu hóa' },
      doctor: {
        id: 5,
        fullName: 'Nguyễn Văn An',
        title: 'BS.',
        room: 'Phòng 101',
        floor: 'Tầng 1',
      },
      hasInsurance: true,
      price: 150_000,
      patient: {
        fullName: 'Nguyễn Thị Hoa',
        patientCode: 'BN000001',
        email: 'benhnhan@serelle.test',
        allergyStatus: 'NONE',
        allergyNote: null,
      },
      clinic: {
        name: CLINIC_INFO.name,
        address: CLINIC_INFO.address,
      },
      payment: {
        method: 'QR',
        status: 'PAID',
        paidAt: '2026-12-07T01:05:00.000Z',
        refundedAt: null,
      },
      invoiceNumber: 'HD-2026-000004',
      hasResult: false,
      createdAt: '2026-12-07T01:00:00.000Z',
    });
  });
});

describe('assignTicketNumber', () => {
  it('acquires transaction advisory lock and returns 1 when no tickets issued yet', async () => {
    const tx = {
      $executeRaw: vi.fn().mockResolvedValue(1),
      appointment: {
        aggregate: vi.fn().mockResolvedValue({ _max: { ticketNumber: null } }),
      },
    } as unknown as Prisma.TransactionClient;

    const dbDate = new Date('2026-12-08T00:00:00.000Z');
    const nextTicket = await assignTicketNumber(tx, 5, dbDate, '09:00');

    expect(nextTicket).toBe(1);
    expect(tx.$executeRaw).toHaveBeenCalledTimes(1);
    expect(tx.appointment.aggregate).toHaveBeenCalledWith({
      where: {
        doctorId: 5,
        date: dbDate,
        ticketNumber: { not: null },
      },
      _max: { ticketNumber: true },
    });
  });

  it('increments past the max issued ticketNumber without skipping or reusing cancelled numbers', async () => {
    const tx = {
      $executeRaw: vi.fn().mockResolvedValue(1),
      appointment: {
        aggregate: vi.fn().mockResolvedValue({ _max: { ticketNumber: 3 } }),
      },
    } as unknown as Prisma.TransactionClient;

    const dbDate = new Date('2026-12-08T00:00:00.000Z');
    const nextTicket = await assignTicketNumber(tx, 5, dbDate, '13:00');

    expect(nextTicket).toBe(4);
  });
});
