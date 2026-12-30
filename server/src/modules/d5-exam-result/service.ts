import { lockAppointment } from '../../lib/appointment-state.js';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ExamImage } from '@prisma/client';
import {
  ALLOWED_IMAGE_TYPES,
  FOLLOW_UP_MAX_DAYS,
  MAX_IMAGES_PER_VISIT,
  MAX_IMAGE_SIZE_BYTES,
} from '../../config/rules.js';
import { auditTarget, writeAudit } from '../../lib/audit.js';
import { EMAIL_TEMPLATES, sendEmail } from '../../lib/email.js';
import { AppError } from '../../lib/errors.js';
import { createNotification, NOTIFICATION_TEMPLATES } from '../../lib/notify.js';
import { prisma } from '../../lib/prisma.js';
import { addDays, fromDbDate, isWeekday, toDbDate } from '../../lib/time.js';
import type { SaveExamResultBody } from './schema.js';

export const EXAM_UPLOADS_DIR = fileURLToPath(new URL('../../../uploads', import.meta.url));

export interface ExamImageDto {
  id: number;
  name: string;
  fileName: string;
  size: number;
  url: string;
}

export interface PrescriptionItemDto {
  id: number;
  name: string;
  dosage: string;
  instructions: string;
}

export interface ExamResultDto {
  appointmentId: number;
  resultText: string;
  labResults: string | null;
  followUpDate: string | null;
  prescription: PrescriptionItemDto[];
  images: ExamImageDto[];
  createdAt: string | null;
  updatedAt: string | null;
}

export function stripFileExtension(fileName: string): string {
  return fileName.replace(/\.[^.]+$/, '');
}

export function toExamImageDto(image: Pick<ExamImage, 'id' | 'fileName' | 'size'>): ExamImageDto {
  return {
    id: image.id,
    name: stripFileExtension(image.fileName),
    fileName: image.fileName,
    size: image.size,
    url: `/api/files/exam-images/${image.id}`,
  };
}

function formatDateVN(ymd: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!match) return ymd;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildFollowUpNoticeHtml(followUpDateYmd: string, specialtyName: string): string {
  const formattedDate = escapeHtml(formatDateVN(followUpDateYmd));
  const safeSpecialty = escapeHtml(specialtyName);
  return `<p>Bạn có lịch tái khám vào ngày <strong>${formattedDate}</strong> thuộc chuyên khoa <strong>${safeSpecialty}</strong> tại Phòng khám SERELLE.</p>`;
}

export interface UploadedImageCandidate {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export function isValidJpegFile(file: UploadedImageCandidate): boolean {
  if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype as (typeof ALLOWED_IMAGE_TYPES)[number])) {
    return false;
  }
  if (!/\.jpe?g$/i.test(file.originalname)) {
    return false;
  }
  if (file.size <= 0 || file.size > MAX_IMAGE_SIZE_BYTES) {
    return false;
  }
  if (!Buffer.isBuffer(file.buffer) || file.buffer.length !== file.size) {
    return false;
  }
  // Kiểm tra magic bytes chuẩn của tệp JPEG (FF D8 FF)
  return (
    file.buffer.length >= 3 &&
    file.buffer[0] === 0xff &&
    file.buffer[1] === 0xd8 &&
    file.buffer[2] === 0xff
  );
}

async function assertDoctorPaidAppointment(doctorId: number | null, appointmentId: number) {
  if (doctorId === null) {
    throw new AppError('FORBIDDEN');
  }

  const appointment = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    include: {
      patient: {
        include: {
          user: { select: { email: true } },
        },
      },
      doctor: {
        include: {
          specialty: true,
        },
      },
    },
  });

  if (!appointment) {
    throw new AppError('NOT_FOUND', 'Không tìm thấy lịch hẹn.');
  }

  if (appointment.doctorId !== doctorId) {
    throw new AppError('FORBIDDEN', 'Bạn không có quyền truy cập lượt khám này.');
  }

  if (appointment.status !== 'PAID') {
    throw new AppError('VALIDATION_ERROR', 'Chỉ nhập kết quả khám cho phiếu đã thanh toán.');
  }

  return appointment;
}

export async function assertCanUploadExamImages(
  doctorId: number | null,
  appointmentId: number,
): Promise<void> {
  await assertDoctorPaidAppointment(doctorId, appointmentId);
}

async function loadExamResultDto(appointmentId: number): Promise<ExamResultDto> {
  const [examResult, examImages] = await Promise.all([
    prisma.examResult.findUnique({
      where: { appointmentId },
      include: {
        prescriptionItems: {
          orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
        },
      },
    }),
    prisma.examImage.findMany({
      where: { appointmentId },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    }),
  ]);

  return {
    appointmentId,
    resultText: examResult?.resultText ?? '',
    labResults: examResult?.labResults ?? null,
    followUpDate: examResult?.followUpDate ? fromDbDate(examResult.followUpDate) : null,
    prescription:
      examResult?.prescriptionItems.map((item) => ({
        id: item.id,
        name: item.name,
        dosage: item.dosage,
        instructions: item.instructions,
      })) ?? [],
    images: examImages.map(toExamImageDto),
    createdAt: examResult ? examResult.createdAt.toISOString() : null,
    updatedAt: examResult ? examResult.updatedAt.toISOString() : null,
  };
}

export async function getDoctorExamResult(
  doctorId: number | null,
  appointmentId: number,
): Promise<ExamResultDto> {
  await assertDoctorPaidAppointment(doctorId, appointmentId);
  return loadExamResultDto(appointmentId);
}

export async function saveDoctorExamResult(
  doctorId: number | null,
  appointmentId: number,
  input: SaveExamResultBody,
): Promise<ExamResultDto> {
  const appointment = await assertDoctorPaidAppointment(doctorId, appointmentId);
  const appointmentDateYmd = fromDbDate(appointment.date);

  if (input.followUpDate !== null) {
    if (input.followUpDate <= appointmentDateYmd) {
      throw new AppError('VALIDATION_ERROR', 'Ngày tái khám phải sau ngày khám.', {
        followUpDate: 'Ngày tái khám phải sau ngày khám.',
      });
    }
    if (!isWeekday(input.followUpDate)) {
      throw new AppError('VALIDATION_ERROR', 'Ngày tái khám phải rơi vào Thứ 2 đến Thứ 6.', {
        followUpDate: 'Ngày tái khám phải rơi vào Thứ 2 đến Thứ 6.',
      });
    }
    const maxFollowUpDate = addDays(appointmentDateYmd, FOLLOW_UP_MAX_DAYS);
    if (input.followUpDate > maxFollowUpDate) {
      const msg = `Ngày tái khám không quá ${FOLLOW_UP_MAX_DAYS} ngày.`;
      throw new AppError('VALIDATION_ERROR', msg, { followUpDate: msg });
    }
  }

  const dbFollowUpDate = input.followUpDate ? toDbDate(input.followUpDate) : null;

  const { isFirstSave, followUpChanged, completedNow } = await prisma.$transaction(async (tx) => {
    await lockAppointment(tx, appointmentId);
    const current = await tx.appointment.findUnique({
      where: { id: appointmentId },
      select: { status: true, visitStatus: true },
    });
    if (
      current?.status !== 'PAID' ||
      (current.visitStatus !== 'IN_PROGRESS' && current.visitStatus !== 'COMPLETED')
    ) {
      throw new AppError(
        'VALIDATION_ERROR',
        'Chỉ lưu kết quả cho lượt đang khám hoặc đã hoàn tất.',
      );
    }
    const existing = await tx.examResult.findUnique({
      where: { appointmentId },
      select: { id: true, followUpDate: true },
    });
    const isFirstSave = !existing;
    const previousFollowUpYmd = existing?.followUpDate ? fromDbDate(existing.followUpDate) : null;
    const saved = await tx.examResult.upsert({
      where: { appointmentId },
      create: {
        appointmentId,
        resultText: input.resultText,
        labResults: input.labResults,
        followUpDate: dbFollowUpDate,
      },
      update: {
        resultText: input.resultText,
        labResults: input.labResults,
        followUpDate: dbFollowUpDate,
      },
      select: { id: true },
    });

    await tx.prescriptionItem.deleteMany({
      where: { examResultId: saved.id },
    });

    if (input.prescription.length > 0) {
      await tx.prescriptionItem.createMany({
        data: input.prescription.map((item, idx) => ({
          examResultId: saved.id,
          name: item.name,
          dosage: item.dosage,
          instructions: item.instructions,
          sortOrder: idx,
        })),
      });
    }

    // Mục 5.27: Lưu kết quả ở D5 chuyển lượt đang khám sang COMPLETED.
    await tx.appointment.update({
      where: { id: appointmentId },
      data: { visitStatus: 'COMPLETED' },
    });

    // Mục 5.36: Chỉ tạo thông báo RESULT_READY ở lần lưu đầu tiên.
    if (isFirstSave) {
      await createNotification(
        {
          patientId: appointment.patientId,
          type: 'RESULT_READY',
          title: NOTIFICATION_TEMPLATES.RESULT_READY.title,
          body: `Kết quả khám chuyên khoa ${appointment.doctor.specialty.name} ngày ${formatDateVN(appointmentDateYmd)} đã sẵn sàng.`,
          targetType: 'RESULT',
          targetId: appointment.id,
        },
        tx,
      );
    }

    const followUpChanged =
      input.followUpDate !== null && input.followUpDate !== previousFollowUpYmd;
    // Mục 5.28: Đặt hoặc đổi sang ngày tái khám mới -> tạo thông báo FOLLOW_UP.
    if (followUpChanged && input.followUpDate) {
      await createNotification(
        {
          patientId: appointment.patientId,
          type: 'FOLLOW_UP',
          title: NOTIFICATION_TEMPLATES.FOLLOW_UP.title,
          body: `Bạn có lịch tái khám vào ngày ${formatDateVN(input.followUpDate)} thuộc chuyên khoa ${appointment.doctor.specialty.name}.`,
          targetType: 'RESULT',
          targetId: appointment.id,
        },
        tx,
      );
    }
    return { isFirstSave, followUpChanged, completedNow: current.visitStatus === 'IN_PROGRESS' };
  });

  // Mục 5.45: ghi sau khi lưu xong; nhật ký không chứa nội dung lâm sàng.
  const actorUserId = appointment.doctor.userId;
  const target = auditTarget.visit(appointment, appointment.patient.patientCode);
  await writeAudit(actorUserId, isFirstSave ? 'CREATE_RECORD' : 'UPDATE_RECORD', target);
  if (completedNow) {
    await writeAudit(actorUserId, 'COMPLETE_RECORD', target);
  }

  if (followUpChanged && input.followUpDate) {
    const formattedDate = formatDateVN(input.followUpDate);
    await sendEmail({
      kind: 'FOLLOW_UP_NOTICE',
      to: appointment.patient.user.email,
      appointmentId: appointment.id,
      refDate: input.followUpDate,
      subject: `${EMAIL_TEMPLATES.FOLLOW_UP_NOTICE.subject} ngày ${formattedDate}`,
      html: buildFollowUpNoticeHtml(input.followUpDate, appointment.doctor.specialty.name),
    });
  }

  return loadExamResultDto(appointmentId);
}

export async function uploadDoctorExamImages(
  doctorId: number | null,
  appointmentId: number,
  files: UploadedImageCandidate[],
): Promise<ExamImageDto[]> {
  await assertDoctorPaidAppointment(doctorId, appointmentId);

  if (!files || files.length === 0) {
    throw new AppError('FILE_INVALID', 'Vui lòng chọn ít nhất một tệp ảnh JPG.');
  }

  const existingCount = await prisma.examImage.count({
    where: { appointmentId },
  });

  if (existingCount + files.length > MAX_IMAGES_PER_VISIT) {
    throw new AppError(
      'FILE_INVALID',
      `Mỗi lượt khám chỉ được tải tối đa ${MAX_IMAGES_PER_VISIT} ảnh.`,
    );
  }

  for (const file of files) {
    if (!isValidJpegFile(file)) {
      throw new AppError('FILE_INVALID');
    }
  }

  await mkdir(EXAM_UPLOADS_DIR, { recursive: true });

  const prepared = files.map((file) => {
    const safeName = basename(file.originalname) || 'image.jpg';
    const storedFilePath = `${appointmentId}-${Date.now()}-${randomUUID()}.jpg`;
    return {
      fileName: safeName,
      storedFilePath,
      diskPath: join(EXAM_UPLOADS_DIR, storedFilePath),
      size: file.size,
      buffer: file.buffer,
    };
  });

  try {
    await Promise.all(prepared.map((item) => writeFile(item.diskPath, item.buffer)));

    const created = await prisma.$transaction(
      prepared.map((item) =>
        prisma.examImage.create({
          data: {
            appointmentId,
            fileName: item.fileName,
            filePath: item.storedFilePath,
            size: item.size,
          },
        }),
      ),
    );

    return created.map(toExamImageDto);
  } catch (err) {
    await Promise.all(prepared.map((item) => unlink(item.diskPath).catch(() => undefined)));
    throw err;
  }
}

export async function deleteDoctorExamImage(
  doctorId: number | null,
  appointmentId: number,
  imageId: number,
): Promise<void> {
  await assertDoctorPaidAppointment(doctorId, appointmentId);

  const image = await prisma.examImage.findFirst({
    where: { id: imageId, appointmentId },
  });

  if (!image) {
    throw new AppError('NOT_FOUND', 'Không tìm thấy ảnh kết quả khám.');
  }

  await prisma.examImage.delete({
    where: { id: image.id },
  });

  try {
    await unlink(join(EXAM_UPLOADS_DIR, image.filePath));
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code !== 'ENOENT') {
      throw err;
    }
  }
}
