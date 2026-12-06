import type {
  AllergyStatus,
  AppointmentStatus,
  Doctor,
  Gender,
  Patient,
  PaymentMethod,
  PaymentStatus,
  Prisma,
  Role,
  Specialty,
  VisitStatus,
} from '@prisma/client';
import { hashPassword } from '../lib/auth.js';
import { prisma } from '../lib/prisma.js';
import { toDbDate, type TimeSlot } from '../lib/time.js';

export const TEST_PASSWORD = 'serelle123';

let cachedPasswordHashPromise: Promise<string> | null = null;

function getDefaultPasswordHash(): Promise<string> {
  if (!cachedPasswordHashPromise) {
    cachedPasswordHashPromise = hashPassword(TEST_PASSWORD);
  }
  return cachedPasswordHashPromise;
}

async function resolvePasswordHash(overrides: {
  password?: string;
  passwordHash?: string;
}): Promise<string> {
  if (overrides.passwordHash) return overrides.passwordHash;
  if (overrides.password !== undefined && overrides.password !== TEST_PASSWORD) {
    return hashPassword(overrides.password);
  }
  return getDefaultPasswordHash();
}

let sequence = 0;

function nextSeq(): number {
  sequence += 1;
  return sequence;
}

export async function createSpecialty(
  overrides: Partial<Prisma.SpecialtyUncheckedCreateInput> = {},
) {
  const n = nextSeq();
  return prisma.specialty.create({
    data: {
      name: `Chuyên khoa ${n}`,
      price: 300_000,
      ...overrides,
    },
  });
}

export interface CreatePatientOverrides {
  email?: string;
  password?: string;
  passwordHash?: string;
  patientCode?: string;
  fullName?: string;
  dateOfBirth?: Date | string;
  gender?: Gender;
  phone?: string;
  provinceCode?: string;
  ward?: string;
  street?: string;
  allergyStatus?: AllergyStatus;
  allergyNote?: string | null;
}

export async function createPatient(overrides: CreatePatientOverrides = {}) {
  const n = nextSeq();
  const passwordHash = await resolvePasswordHash(overrides);
  const dateOfBirth =
    typeof overrides.dateOfBirth === 'string'
      ? toDbDate(overrides.dateOfBirth)
      : (overrides.dateOfBirth ?? toDbDate('1995-05-20'));

  const user = await prisma.user.create({
    data: {
      email: overrides.email ?? `benhnhan${n}@serelle.test`,
      passwordHash,
      role: 'PATIENT',
    },
  });

  const patient = await prisma.patient.create({
    data: {
      userId: user.id,
      patientCode: overrides.patientCode ?? `BN${String(n).padStart(6, '0')}`,
      fullName: overrides.fullName ?? `Bệnh nhân ${n}`,
      dateOfBirth,
      gender: overrides.gender ?? 'FEMALE',
      phone: overrides.phone ?? '0901234567',
      provinceCode: overrides.provinceCode ?? '79',
      ward: overrides.ward ?? 'Phường Linh Xuân',
      street: overrides.street ?? 'Khu phố 6',
      allergyStatus: overrides.allergyStatus ?? 'NONE',
      allergyNote: overrides.allergyNote ?? null,
    },
  });

  return { user, patient };
}

export interface CreateUserWithoutProfileOverrides {
  email?: string;
  password?: string;
  passwordHash?: string;
  role?: Role;
}

export async function createUserWithoutProfile(overrides: CreateUserWithoutProfileOverrides = {}) {
  const n = nextSeq();
  const passwordHash = await resolvePasswordHash(overrides);

  const user = await prisma.user.create({
    data: {
      email: overrides.email ?? `benhnhan${n}@serelle.test`,
      passwordHash,
      role: overrides.role ?? 'PATIENT',
    },
  });

  return { user };
}

export interface CreateDoctorOverrides {
  email?: string;
  password?: string;
  passwordHash?: string;
  specialty?: Specialty;
  fullName?: string;
  title?: string;
  avatarUrl?: string | null;
  room?: string;
  floor?: string;
  experience?: string;
  scopeText?: string;
  tags?: string[];
}

export async function createDoctor(overrides: CreateDoctorOverrides = {}) {
  const specialty = overrides.specialty ?? (await createSpecialty());
  const n = nextSeq();
  const passwordHash = await resolvePasswordHash(overrides);

  const user = await prisma.user.create({
    data: {
      email: overrides.email ?? `bs.test${n}@serelle.test`,
      passwordHash,
      role: 'DOCTOR',
    },
  });

  const doctor = await prisma.doctor.create({
    data: {
      userId: user.id,
      specialtyId: specialty.id,
      fullName: overrides.fullName ?? `Bác sĩ ${n}`,
      ...(overrides.title !== undefined ? { title: overrides.title } : {}),
      avatarUrl: overrides.avatarUrl ?? null,
      room: overrides.room ?? 'P.201',
      floor: overrides.floor ?? 'Tầng 2',
      ...(overrides.experience !== undefined ? { experience: overrides.experience } : {}),
      ...(overrides.scopeText !== undefined ? { scopeText: overrides.scopeText } : {}),
      ...(overrides.tags !== undefined ? { tags: overrides.tags } : {}),
    },
  });

  return { user, doctor, specialty };
}

export interface CreateAppointmentOverrides {
  patient: Patient;
  doctor: Doctor;
  date: string;
  timeSlot?: TimeSlot;
  status?: AppointmentStatus;
  paid?: boolean;
  visitStatus?: VisitStatus | null;
  hasInsurance?: boolean;
  price?: number;
  ticketNumber?: number | null;
  createdAt?: Date;
  cancelledAt?: Date | null;
  paymentMethod?: PaymentMethod;
  paymentStatus?: PaymentStatus;
  invoiceNumber?: string;
  paidAt?: Date;
  refundedAt?: Date | null;
}

export async function createAppointment(overrides: CreateAppointmentOverrides) {
  const {
    patient,
    doctor,
    date,
    timeSlot = '07:00',
    status = 'PENDING_PAYMENT',
    paid = status === 'PAID',
    hasInsurance = false,
    price = 300_000,
  } = overrides;

  const dbDate = toDbDate(date);
  let ticketNumber: number | null = overrides.ticketNumber ?? null;
  let visitStatus: VisitStatus | null = overrides.visitStatus ?? null;
  let cancelledAt: Date | null = overrides.cancelledAt ?? null;
  let paymentCreate: Prisma.PaymentCreateWithoutAppointmentInput | undefined;

  if (status === 'CANCELLED' && overrides.cancelledAt === undefined) {
    cancelledAt = new Date();
  }

  const shouldIssueTicketAndPayment = status === 'PAID' || (status === 'CANCELLED' && paid);
  if (shouldIssueTicketAndPayment) {
    if (overrides.ticketNumber === undefined) {
      // Đếm mọi phiếu đã cấp số trong cùng bác sĩ, ngày, khung giờ (kể cả phiếu hủy sau thanh toán).
      const ticketedCount = await prisma.appointment.count({
        where: {
          doctorId: doctor.id,
          date: dbDate,
          timeSlot,
          ticketNumber: { not: null },
        },
      });
      ticketNumber = ticketedCount + 1;
    }

    if (status === 'PAID' && overrides.visitStatus === undefined) {
      visitStatus = 'WAITING';
    }

    const n = nextSeq();
    const year = date.slice(0, 4);
    const isRefunded = status === 'CANCELLED';
    paymentCreate = {
      method: overrides.paymentMethod ?? 'QR',
      status: overrides.paymentStatus ?? (isRefunded ? 'REFUNDED' : 'PAID'),
      amount: price,
      invoiceNumber: overrides.invoiceNumber ?? `HD-${year}-${String(n).padStart(6, '0')}`,
      ...(overrides.paidAt !== undefined ? { paidAt: overrides.paidAt } : {}),
      ...(overrides.refundedAt !== undefined
        ? { refundedAt: overrides.refundedAt }
        : isRefunded
          ? { refundedAt: cancelledAt }
          : {}),
    };
  }

  return prisma.appointment.create({
    data: {
      patientId: patient.id,
      doctorId: doctor.id,
      date: dbDate,
      timeSlot,
      status,
      visitStatus,
      hasInsurance,
      price,
      ticketNumber,
      ...(overrides.createdAt !== undefined ? { createdAt: overrides.createdAt } : {}),
      cancelledAt,
      ...(paymentCreate ? { payment: { create: paymentCreate } } : {}),
    },
    include: {
      payment: true,
    },
  });
}
