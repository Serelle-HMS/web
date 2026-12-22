import { readFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { TimeSlot } from '../../config/rules.js';
import { isDoctorsPatient } from '../../lib/access.js';
import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { toSummary } from '../../lib/summary.js';
import { fromDbDate } from '../../lib/time.js';
import type { AuthUser } from '../../middlewares/auth.js';

export const EXAM_UPLOADS_DIR = fileURLToPath(new URL('../../../uploads', import.meta.url));

export interface ExamResultListItemDto {
  appointmentId: number;
  date: string;
  specialty: {
    id: number;
    name: string;
  };
  doctorName: string;
  summary: string;
  imageCount: number;
  medicationCount: number;
}

export interface ExamResultDetailDto {
  appointmentId: number;
  date: string;
  timeSlot: TimeSlot;
  specialty: {
    id: number;
    name: string;
  };
  doctor: {
    id: number;
    fullName: string;
    title: string;
    room: string;
  };
  resultText: string;
  labResults: string | null;
  images: {
    id: number;
    name: string;
    fileName: string;
    size: number;
    url: string;
  }[];
  prescription: {
    id: number;
    name: string;
    dosage: string;
    instructions: string;
  }[];
  followUpDate: string | null;
}

export interface AuthorizedExamImageFile {
  buffer: Buffer;
  fileName: string;
  contentType: 'image/jpeg';
}

export function stripFileExtension(fileName: string): string {
  return fileName.replace(/\.[^.]+$/, '');
}

export async function listPatientExamResults(
  patientId: number | null,
): Promise<ExamResultListItemDto[]> {
  if (patientId === null) {
    return [];
  }

  // Mục 5.6: Chỉ hiện các lượt đã có ExamResult, ngày mới lên trước.
  const rows = await prisma.appointment.findMany({
    where: {
      patientId,
      examResult: { isNot: null },
    },
    orderBy: [{ date: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
    select: {
      id: true,
      date: true,
      doctor: {
        select: {
          title: true,
          fullName: true,
          specialty: {
            select: { id: true, name: true },
          },
        },
      },
      examResult: {
        select: {
          resultText: true,
          _count: {
            select: { prescriptionItems: true },
          },
        },
      },
      _count: {
        select: { examImages: true },
      },
    },
  });

  return rows.map((row) => ({
    appointmentId: row.id,
    date: fromDbDate(row.date),
    specialty: row.doctor.specialty,
    doctorName: `${row.doctor.title} ${row.doctor.fullName}`.trim(),
    summary: toSummary(row.examResult?.resultText),
    imageCount: row._count.examImages,
    medicationCount: row.examResult?._count.prescriptionItems ?? 0,
  }));
}

export async function getPatientExamResultDetail(
  patientId: number | null,
  appointmentId: number,
): Promise<ExamResultDetailDto> {
  const appointment = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    include: {
      doctor: {
        include: {
          specialty: true,
        },
      },
      examResult: {
        include: {
          prescriptionItems: {
            orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
          },
        },
      },
      examImages: {
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      },
    },
  });

  if (!appointment) {
    throw new AppError('NOT_FOUND', 'Không tìm thấy kết quả khám.');
  }

  if (patientId === null || appointment.patientId !== patientId) {
    throw new AppError('FORBIDDEN', 'Bạn không có quyền xem kết quả khám này.');
  }

  if (!appointment.examResult) {
    throw new AppError('NOT_FOUND', 'Lượt khám này chưa có kết quả khám.');
  }

  return {
    appointmentId: appointment.id,
    date: fromDbDate(appointment.date),
    timeSlot: appointment.timeSlot as TimeSlot,
    specialty: {
      id: appointment.doctor.specialty.id,
      name: appointment.doctor.specialty.name,
    },
    doctor: {
      id: appointment.doctor.id,
      fullName: appointment.doctor.fullName,
      title: appointment.doctor.title,
      room: appointment.doctor.room,
    },
    resultText: appointment.examResult.resultText,
    labResults: appointment.examResult.labResults,
    images: appointment.examImages.map((img) => ({
      id: img.id,
      name: stripFileExtension(img.fileName),
      fileName: img.fileName,
      size: img.size,
      url: `/api/files/exam-images/${img.id}`,
    })),
    prescription: appointment.examResult.prescriptionItems.map((item) => ({
      id: item.id,
      name: item.name,
      dosage: item.dosage,
      instructions: item.instructions,
    })),
    followUpDate: appointment.examResult.followUpDate
      ? fromDbDate(appointment.examResult.followUpDate)
      : null,
  };
}

type ImageViewer = Pick<AuthUser, 'role' | 'patientId' | 'doctorId'>;

export async function getAuthorizedExamImageFile(
  user: ImageViewer,
  imageId: number,
): Promise<AuthorizedExamImageFile> {
  const image = await prisma.examImage.findUnique({
    where: { id: imageId },
    include: {
      appointment: {
        select: { patientId: true },
      },
    },
  });

  if (!image) {
    throw new AppError('NOT_FOUND', 'Không tìm thấy ảnh kết quả khám.');
  }

  // Mục 5.9 & 5.34 (Q14): Cho phép bệnh nhân chủ lượt khám hoặc bác sĩ có bệnh nhân đó.
  let allowed = false;
  if (user.role === 'PATIENT') {
    allowed = user.patientId !== null && user.patientId === image.appointment.patientId;
  } else if (user.role === 'DOCTOR') {
    allowed =
      user.doctorId !== null &&
      (await isDoctorsPatient(user.doctorId, image.appointment.patientId));
  }

  if (!allowed) {
    throw new AppError('FORBIDDEN', 'Bạn không có quyền xem ảnh kết quả khám này.');
  }

  const baseDir = resolve(EXAM_UPLOADS_DIR);
  const diskPath = resolve(baseDir, image.filePath);
  if (diskPath !== baseDir && !diskPath.startsWith(`${baseDir}${sep}`)) {
    throw new AppError('NOT_FOUND', 'Tệp ảnh không hợp lệ.');
  }

  try {
    const buffer = await readFile(diskPath);
    return {
      buffer,
      fileName: image.fileName,
      contentType: 'image/jpeg',
    };
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === 'ENOENT') {
      throw new AppError('NOT_FOUND', 'Tệp ảnh không tồn tại trên máy chủ.');
    }
    throw err;
  }
}
