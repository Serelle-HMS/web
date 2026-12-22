import type { Prisma } from '@prisma/client';
import { PAGE_SIZE } from '../../config/rules.js';
import { AppError } from '../../lib/errors.js';
import { getPaginationSkipTake, paginate, type PaginatedResult } from '../../lib/pagination.js';
import { prisma } from '../../lib/prisma.js';
import { fromDbDate, toDbDate, todayVN } from '../../lib/time.js';
import type { DoctorLabResultsQuery } from './schema.js';

export interface DoctorLabResultImageDto {
  id: number;
  name: string;
  url: string;
  size: number;
}

export interface DoctorLabResultListItemDto {
  appointmentId: number;
  date: string;
  patient: {
    id: number;
    fullName: string;
    patientCode: string;
  };
  labResults: string | null;
  images: DoctorLabResultImageDto[];
  followUpDate: string | null;
}

export interface DoctorLabResultsResponseDto extends PaginatedResult<DoctorLabResultListItemDto> {
  counts: {
    all: number;
    hasImages: number;
    followUp: number;
  };
}

export function stripFileExtension(fileName: string): string {
  return fileName.replace(/\.[^.]+$/, '');
}

export async function listDoctorLabResults(
  doctorId: number | null,
  query: DoctorLabResultsQuery,
): Promise<DoctorLabResultsResponseDto> {
  if (doctorId === null) {
    throw new AppError('FORBIDDEN');
  }

  const todayDbDate = toDbDate(todayVN());

  // Mục 5.20: Chỉ lấy lượt khám đã thanh toán (kể cả đã có payment rồi bị hủy theo 5.34)
  // của bác sĩ đang đăng nhập có nhập kết quả cận lâm sàng (khác rỗng) HOẶC có ít nhất 1 ảnh.
  const baseWhere: Prisma.AppointmentWhereInput = {
    AND: [
      { doctorId },
      { OR: [{ status: 'PAID' }, { payment: { isNot: null } }] },
      {
        OR: [
          {
            examResult: {
              is: {
                AND: [{ labResults: { not: null } }, { NOT: { labResults: '' } }],
              },
            },
          },
          {
            examImages: { some: {} },
          },
        ],
      },
    ],
  };

  const hasImagesWhere: Prisma.AppointmentWhereInput = {
    AND: [baseWhere, { examImages: { some: {} } }],
  };

  // Mục 5.35: Hẹn tái khám là lượt trong phạm vi D5c có followUpDate >= hôm nay (giờ VN).
  const followUpWhere: Prisma.AppointmentWhereInput = {
    AND: [baseWhere, { examResult: { is: { followUpDate: { gte: todayDbDate } } } }],
  };

  const listWhere =
    query.filter === 'HAS_IMAGES'
      ? hasImagesWhere
      : query.filter === 'FOLLOW_UP'
        ? followUpWhere
        : baseWhere;

  const [allCount, hasImagesCount, followUpCount, rows] = await Promise.all([
    prisma.appointment.count({ where: baseWhere }),
    prisma.appointment.count({ where: hasImagesWhere }),
    prisma.appointment.count({ where: followUpWhere }),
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
          },
        },
        examResult: {
          select: {
            labResults: true,
            followUpDate: true,
          },
        },
        examImages: {
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          select: {
            id: true,
            fileName: true,
            size: true,
          },
        },
      },
    }),
  ]);

  const total =
    query.filter === 'HAS_IMAGES'
      ? hasImagesCount
      : query.filter === 'FOLLOW_UP'
        ? followUpCount
        : allCount;

  const items: DoctorLabResultListItemDto[] = rows.map((row) => ({
    appointmentId: row.id,
    date: fromDbDate(row.date),
    patient: {
      id: row.patient.id,
      fullName: row.patient.fullName,
      patientCode: row.patient.patientCode,
    },
    labResults:
      row.examResult?.labResults && row.examResult.labResults.length > 0
        ? row.examResult.labResults
        : null,
    // Q14: Dùng lại route phục vụ ảnh có kiểm tra quyền của SE-59 (p13-exam-results)
    images: row.examImages.map((img) => ({
      id: img.id,
      name: stripFileExtension(img.fileName),
      url: `/api/files/exam-images/${img.id}`,
      size: img.size,
    })),
    followUpDate: row.examResult?.followUpDate ? fromDbDate(row.examResult.followUpDate) : null,
  }));

  return {
    counts: {
      all: allCount,
      hasImages: hasImagesCount,
      followUp: followUpCount,
    },
    ...paginate(items, query.page, total, PAGE_SIZE),
  };
}
