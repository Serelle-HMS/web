import { Prisma, type AllergyStatus, type Gender, type Patient } from '@prisma/client';
import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { fromDateOnly, toDateOnly } from '../../lib/time.js';
import { getProvinceName, PROVINCES, type Province } from './provinces.js';
import type { UpsertProfileInput } from './schema.js';

export interface PatientProfileDto {
  patientCode: string;
  email: string;
  fullName: string;
  dateOfBirth: string;
  gender: Gender;
  phone: string;
  provinceCode: string;
  provinceName: string;
  ward: string;
  street: string;
  allergyStatus: AllergyStatus;
  allergyNote: string | null;
}

const MAX_CREATE_ATTEMPTS = 5;

function toPatientProfileDto(patient: Patient, email: string): PatientProfileDto {
  return {
    patientCode: patient.patientCode,
    email,
    fullName: patient.fullName,
    dateOfBirth: fromDateOnly(patient.dateOfBirth),
    gender: patient.gender,
    phone: patient.phone,
    provinceCode: patient.provinceCode,
    provinceName: getProvinceName(patient.provinceCode) ?? patient.provinceCode,
    ward: patient.ward,
    street: patient.street,
    allergyStatus: patient.allergyStatus,
    allergyNote: patient.allergyNote,
  };
}

async function nextPatientCode(): Promise<string> {
  const [result] = await prisma.$queryRaw<{ highest: number }[]>`
    SELECT COALESCE(MAX(SUBSTRING("patientCode" FROM 3)::integer), 0) AS highest
    FROM "Patient"
    WHERE "patientCode" ~ '^BN[0-9]{6}$'
  `;
  const next = result.highest + 1;
  if (next > 999999) {
    throw new AppError('INTERNAL_ERROR');
  }
  return `BN${String(next).padStart(6, '0')}`;
}

export function listProvinces(): readonly Province[] {
  return PROVINCES;
}

export async function getPatientProfile(
  userId: number,
  email: string,
): Promise<PatientProfileDto | null> {
  const patient = await prisma.patient.findUnique({ where: { userId } });
  return patient ? toPatientProfileDto(patient, email) : null;
}

export async function upsertPatientProfile(
  userId: number,
  email: string,
  input: UpsertProfileInput,
): Promise<PatientProfileDto> {
  const data = {
    fullName: input.fullName,
    dateOfBirth: toDateOnly(input.dateOfBirth),
    gender: input.gender,
    phone: input.phone,
    provinceCode: input.provinceCode,
    ward: input.ward,
    street: input.street,
    allergyStatus: input.allergyStatus,
    allergyNote: input.allergyStatus === 'HAS' ? (input.allergyNote?.trim() ?? null) : null,
  };
  const where = { userId };
  const updateProfile = async () =>
    toPatientProfileDto(await prisma.patient.update({ where, data }), email);

  if (await prisma.patient.findUnique({ where })) {
    return updateProfile();
  }

  for (let attempt = 1; attempt <= MAX_CREATE_ATTEMPTS; attempt += 1) {
    const patientCode = await nextPatientCode();
    try {
      const patient = await prisma.patient.create({ data: { ...data, userId, patientCode } });
      return toPatientProfileDto(patient, email);
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') {
        throw error;
      }
      const target = error.meta?.target;
      if (!Array.isArray(target)) {
        throw error;
      }
      if (target.includes('userId')) {
        return updateProfile();
      }
      if (!target.includes('patientCode')) {
        throw error;
      }
      // A concurrent request for this user can collide on both unique fields.
      if (await prisma.patient.findUnique({ where })) {
        return updateProfile();
      }
      if (attempt === MAX_CREATE_ATTEMPTS) {
        throw error;
      }
    }
  }

  throw new AppError('INTERNAL_ERROR');
}

export async function ensurePatientProfile(userId: number): Promise<Patient> {
  const patient = await prisma.patient.findUnique({ where: { userId } });
  if (!patient) {
    throw new AppError('PROFILE_REQUIRED');
  }
  return patient;
}
