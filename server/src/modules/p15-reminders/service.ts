import type { Prisma } from '@prisma/client';
import { buildMedicationReminderEmail, sendEmail } from '../../lib/email.js';
import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { fromDbDate, nowVN, todayVN } from '../../lib/time.js';
import type { CreateReminderBody } from './schema.js';

export interface MedicationSnapshot {
  name: string;
  dosage: string;
  instructions: string;
}

export interface PrescriptionItemDto extends MedicationSnapshot {
  id: number;
}

export interface MedicationReminderDto {
  id: number;
  time: string;
  enabled: boolean;
  medications: MedicationSnapshot[];
  appointmentId: number;
}

export interface MedicationRemindersResponseDto {
  latestPrescription: {
    appointmentId: number;
    date: string;
    items: PrescriptionItemDto[];
  } | null;
  items: MedicationReminderDto[];
}

export function parseMedicationSnapshots(raw: Prisma.JsonValue): MedicationSnapshot[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is Prisma.JsonObject =>
        typeof item === 'object' && item !== null && !Array.isArray(item),
    )
    .map((item) => ({
      name: typeof item.name === 'string' ? item.name : '',
      dosage: typeof item.dosage === 'string' ? item.dosage : '',
      instructions: typeof item.instructions === 'string' ? item.instructions : '',
    }))
    .filter((item) => item.name.length > 0);
}

function toReminderDto(row: {
  id: number;
  time: string;
  enabled: boolean;
  medications: Prisma.JsonValue;
  appointmentId: number;
}): MedicationReminderDto {
  return {
    id: row.id,
    time: row.time,
    enabled: row.enabled,
    medications: parseMedicationSnapshots(row.medications),
    appointmentId: row.appointmentId,
  };
}

export async function listMedicationReminders(
  patientId: number | null,
): Promise<MedicationRemindersResponseDto> {
  if (patientId === null) {
    return {
      latestPrescription: null,
      items: [],
    };
  }

  const [latestExamWithMeds, reminders] = await Promise.all([
    // Mục 5.7: đơn thuốc của lượt khám gần nhất CÓ KÊ THUỐC.
    prisma.examResult.findFirst({
      where: {
        appointment: { patientId },
        prescriptionItems: { some: {} },
      },
      orderBy: [{ appointment: { date: 'desc' } }, { appointmentId: 'desc' }],
      select: {
        appointmentId: true,
        appointment: {
          select: {
            date: true,
          },
        },
        prescriptionItems: {
          orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
          select: {
            id: true,
            name: true,
            dosage: true,
            instructions: true,
          },
        },
      },
    }),
    prisma.medicationReminder.findMany({
      where: { patientId },
      orderBy: [{ time: 'asc' }, { id: 'asc' }],
      select: {
        id: true,
        time: true,
        enabled: true,
        medications: true,
        appointmentId: true,
      },
    }),
  ]);

  return {
    latestPrescription: latestExamWithMeds
      ? {
          appointmentId: latestExamWithMeds.appointmentId,
          date: fromDbDate(latestExamWithMeds.appointment.date),
          items: latestExamWithMeds.prescriptionItems,
        }
      : null,
    items: reminders.map(toReminderDto),
  };
}

export async function createMedicationReminder(
  patientId: number | null,
  input: CreateReminderBody,
): Promise<MedicationReminderDto> {
  if (patientId === null) {
    throw new AppError('PROFILE_REQUIRED');
  }

  const uniqueItemIds = Array.from(new Set(input.prescriptionItemIds));

  const examResult = await prisma.examResult.findFirst({
    where: {
      appointmentId: input.appointmentId,
      appointment: { patientId },
    },
    select: {
      appointmentId: true,
      prescriptionItems: {
        where: { id: { in: uniqueItemIds } },
        orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
        select: {
          id: true,
          name: true,
          dosage: true,
          instructions: true,
        },
      },
    },
  });

  if (!examResult || examResult.prescriptionItems.length !== uniqueItemIds.length) {
    throw new AppError('VALIDATION_ERROR', 'Thuốc được chọn không thuộc đơn thuốc của bạn.', {
      prescriptionItemIds: 'Thuốc được chọn không thuộc đơn thuốc của bạn.',
    });
  }

  // Lưu bản chụp tên, liều và hướng dẫn lúc tạo để bác sĩ sửa đơn về sau không làm đổi lịch nhắc.
  const snapshot: MedicationSnapshot[] = examResult.prescriptionItems.map((item) => ({
    name: item.name,
    dosage: item.dosage,
    instructions: item.instructions,
  }));

  const created = await prisma.medicationReminder.create({
    data: {
      patientId,
      appointmentId: examResult.appointmentId,
      time: input.time,
      enabled: true,
      medications: snapshot as unknown as Prisma.InputJsonValue,
    },
    select: {
      id: true,
      time: true,
      enabled: true,
      medications: true,
      appointmentId: true,
    },
  });

  return toReminderDto(created);
}

export async function toggleMedicationReminder(
  patientId: number | null,
  reminderId: number,
  enabled: boolean,
): Promise<MedicationReminderDto> {
  const existing = await prisma.medicationReminder.findUnique({
    where: { id: reminderId },
    select: { id: true, patientId: true },
  });

  if (!existing) {
    throw new AppError('NOT_FOUND', 'Không tìm thấy lịch nhắc uống thuốc.');
  }

  if (patientId === null || existing.patientId !== patientId) {
    throw new AppError('FORBIDDEN');
  }

  const updated = await prisma.medicationReminder.update({
    where: { id: existing.id },
    data: { enabled },
    select: {
      id: true,
      time: true,
      enabled: true,
      medications: true,
      appointmentId: true,
    },
  });

  return toReminderDto(updated);
}

export async function deleteMedicationReminder(
  patientId: number | null,
  reminderId: number,
): Promise<void> {
  const existing = await prisma.medicationReminder.findUnique({
    where: { id: reminderId },
    select: { id: true, patientId: true },
  });

  if (!existing) {
    throw new AppError('NOT_FOUND', 'Không tìm thấy lịch nhắc uống thuốc.');
  }

  if (patientId === null || existing.patientId !== patientId) {
    throw new AppError('FORBIDDEN');
  }

  await prisma.medicationReminder.delete({
    where: { id: existing.id },
  });
}

export async function sendTestMedicationReminder(
  patientId: number | null,
): Promise<{ message: string }> {
  if (patientId === null) {
    throw new AppError('NOT_FOUND', 'Chưa có lịch nhắc uống thuốc nào đang bật.');
  }

  const [patient, enabledReminders] = await Promise.all([
    prisma.patient.findUnique({
      where: { id: patientId },
      select: {
        fullName: true,
        user: { select: { email: true } },
      },
    }),
    prisma.medicationReminder.findMany({
      where: { patientId, enabled: true },
      orderBy: [{ time: 'asc' }, { id: 'asc' }],
      select: {
        id: true,
        time: true,
        medications: true,
      },
    }),
  ]);

  if (!patient || enabledReminders.length === 0) {
    throw new AppError('NOT_FOUND', 'Chưa có lịch nhắc uống thuốc nào đang bật.');
  }

  const allMedications: MedicationSnapshot[] = [];
  for (const reminder of enabledReminders) {
    const meds = parseMedicationSnapshots(reminder.medications);
    for (const med of meds) {
      allMedications.push({
        name: `[${reminder.time}] ${med.name}`,
        dosage: med.dosage,
        instructions: med.instructions,
      });
    }
  }

  const currentTime = nowVN().format('HH:mm');
  const emailContent = buildMedicationReminderEmail({
    patientName: patient.fullName,
    time: currentTime,
    medications: allMedications,
  });

  await sendEmail({
    kind: 'MEDICATION_REMINDER',
    to: patient.user.email,
    medicationReminderId: enabledReminders[0].id,
    refDate: todayVN(),
    subject: emailContent.subject,
    html: emailContent.html,
    skipDedupe: true,
  });

  return { message: 'Đã gửi email nhắc uống thuốc thử.' };
}
