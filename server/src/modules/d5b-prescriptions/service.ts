import type { AllergyStatus, Prisma } from '@prisma/client';
import { PAGE_SIZE } from '../../config/rules.js';
import { AppError } from '../../lib/errors.js';
import { getPaginationSkipTake, paginate, type PaginatedResult } from '../../lib/pagination.js';
import { prisma } from '../../lib/prisma.js';
import { toSummary } from '../../lib/summary.js';
import { fromDbDate } from '../../lib/time.js';
import type { DoctorPrescriptionsQuery } from './schema.js';

export interface DoctorPrescriptionMedicationDto {
  name: string;
  dosage: string;
  instructions: string;
}

export interface DoctorPrescriptionListItemDto {
  appointmentId: number;
  date: string;
  patient: {
    id: number;
    fullName: string;
    patientCode: string;
    allergyStatus: AllergyStatus;
    allergyNote: string | null;
  };
  summary: string;
  medications: DoctorPrescriptionMedicationDto[];
}

export interface DoctorPrescriptionsResponseDto extends PaginatedResult<DoctorPrescriptionListItemDto> {
  counts: {
    all: number;
    allergy: number;
  };
}

export async function listDoctorPrescriptions(
  doctorId: number | null,
  query: DoctorPrescriptionsQuery,
): Promise<DoctorPrescriptionsResponseDto> {
  if (doctorId === null) {
    throw new AppError('FORBIDDEN');
  }

  // Mục 5.34: chỉ tính lượt đã thanh toán (kể cả sau này bị hủy có payment) của bác sĩ đang đăng nhập
  // và có đơn thuốc (>= 1 PrescriptionItem) trong bảng của SE-69. Không trả dữ liệu nhắc thuốc P15.
  const baseWhere: Prisma.AppointmentWhereInput = {
    doctorId,
    OR: [{ status: 'PAID' }, { payment: { isNot: null } }],
    examResult: {
      is: {
        prescriptionItems: { some: {} },
      },
    },
  };

  const allergyCondition: Prisma.AppointmentWhereInput = {
    patient: { allergyStatus: 'HAS' },
  };

  const allergyCountWhere: Prisma.AppointmentWhereInput = {
    AND: [baseWhere, allergyCondition],
  };

  const listConditions: Prisma.AppointmentWhereInput[] = [baseWhere];

  if (query.filter === 'ALLERGY') {
    listConditions.push(allergyCondition);
  }

  if (query.q !== undefined) {
    listConditions.push({
      OR: [
        {
          examResult: {
            is: {
              prescriptionItems: {
                some: {
                  name: { contains: query.q, mode: 'insensitive' },
                },
              },
            },
          },
        },
        {
          patient: {
            fullName: { contains: query.q, mode: 'insensitive' },
          },
        },
        {
          patient: {
            patientCode: { contains: query.q, mode: 'insensitive' },
          },
        },
      ],
    });
  }

  const listWhere: Prisma.AppointmentWhereInput =
    listConditions.length === 1 ? baseWhere : { AND: listConditions };

  const [allCount, allergyCount, total, rows] = await Promise.all([
    prisma.appointment.count({ where: baseWhere }),
    prisma.appointment.count({ where: allergyCountWhere }),
    prisma.appointment.count({ where: listWhere }),
    prisma.appointment.findMany({
      where: listWhere,
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
      ...getPaginationSkipTake(query.page, PAGE_SIZE),
      select: {
        id: true,
        date: true,
        patient: {
          select: {
            id: true,
            fullName: true,
            patientCode: true,
            allergyStatus: true,
            allergyNote: true,
          },
        },
        examResult: {
          select: {
            resultText: true,
            prescriptionItems: {
              orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
              select: {
                name: true,
                dosage: true,
                instructions: true,
              },
            },
          },
        },
      },
    }),
  ]);

  const items: DoctorPrescriptionListItemDto[] = rows.map((row) => ({
    appointmentId: row.id,
    date: fromDbDate(row.date),
    patient: {
      id: row.patient.id,
      fullName: row.patient.fullName,
      patientCode: row.patient.patientCode,
      allergyStatus: row.patient.allergyStatus,
      allergyNote: row.patient.allergyNote,
    },
    summary: toSummary(row.examResult?.resultText),
    medications: (row.examResult?.prescriptionItems ?? []).map((item) => ({
      name: item.name,
      dosage: item.dosage,
      instructions: item.instructions,
    })),
  }));

  return {
    counts: {
      all: allCount,
      allergy: allergyCount,
    },
    ...paginate(items, query.page, total, PAGE_SIZE),
  };
}
