// Đọc dữ liệu sẵn có, sinh dữ liệu demo rồi ghi vào cơ sở dữ liệu theo lô.
import type { PrismaClient } from '@prisma/client';
import { hashPassword } from '../../lib/auth.js';
import { auditTarget } from '../../lib/audit.js';
import { fromDbDate, toDbDate } from '../../lib/time.js';
import {
  DEMO_EMAIL_DOMAIN,
  dayKey,
  generateDemoData,
  slotKey,
  type DemoConfig,
  type DemoContext,
} from './generate.js';

const DEMO_PASSWORD = 'serelle123';
// Postgres nhận tối đa 65.535 tham số mỗi câu lệnh.
const BATCH_SIZE = 4_000;
// Tổng thời gian cho phép của giao dịch ghi dữ liệu.
const TRANSACTION_TIMEOUT_MS = 10 * 60_000;

export type SeedDemoResult =
  | { created: false }
  | {
      created: true;
      counts: {
        accounts: number;
        patients: number;
        appointments: number;
        auditLogs: number;
        emailLogs: number;
        results: number;
      };
    };

function batches<T>(items: T[]): T[][] {
  return Array.from({ length: Math.ceil(items.length / BATCH_SIZE) }, (_, index) =>
    items.slice(index * BATCH_SIZE, (index + 1) * BATCH_SIZE),
  );
}

async function readContext(prisma: PrismaClient): Promise<DemoContext> {
  const admin = await prisma.user.findFirst({ where: { role: 'ADMIN' }, orderBy: { id: 'asc' } });
  const doctors = await prisma.doctor.findMany({
    include: { user: true, specialty: true },
    orderBy: { id: 'asc' },
  });
  if (!admin || doctors.length === 0) {
    throw new Error('Chưa có tài khoản quản trị hoặc bác sĩ. Hãy chạy `npm run seed` trước.');
  }

  const patients = await prisma.patient.findMany({ select: { patientCode: true } });
  const appointments = await prisma.appointment.findMany({
    select: { doctorId: true, date: true, timeSlot: true, ticketNumber: true },
  });
  const payments = await prisma.payment.findMany({ select: { invoiceNumber: true } });
  // Chỉ tài khoản mẫu (@serelle.test), không đụng người dùng tự đăng ký.
  const samplePatients = await prisma.patient.findMany({
    where: { user: { email: { endsWith: '@serelle.test' } } },
    select: { id: true, appointments: { select: { date: true } } },
    orderBy: { id: 'asc' },
  });

  const takenSlots = new Map<string, number>();
  const ticketMax = new Map<string, number>();
  for (const { doctorId, date, timeSlot, ticketNumber } of appointments) {
    const slot = slotKey(doctorId, fromDbDate(date), timeSlot);
    takenSlots.set(slot, (takenSlots.get(slot) ?? 0) + 1);
    const day = dayKey(doctorId, fromDbDate(date));
    ticketMax.set(day, Math.max(ticketMax.get(day) ?? 0, ticketNumber ?? 0));
  }

  return {
    now: new Date(),
    admin: { userId: admin.id, email: admin.email },
    doctors: doctors.map((doctor) => ({
      id: doctor.id,
      userId: doctor.userId,
      specialtyId: doctor.specialtyId,
      fullName: doctor.fullName,
      email: doctor.user.email,
      price: doctor.specialty.price,
      specialtyName: doctor.specialty.name,
    })),
    usedPatientCodes: new Set(patients.map((patient) => patient.patientCode)),
    takenSlots,
    ticketMax,
    usedInvoiceNumbers: new Set(payments.map((payment) => payment.invoiceNumber)),
    samplePatients: samplePatients.map(({ id, appointments }) => ({
      id,
      takenDates: new Set(appointments.map((appointment) => fromDbDate(appointment.date))),
    })),
  };
}

/**
 * Nạp dữ liệu demo quy mô lớn (mục 5.49). Đã có tài khoản demo thì không làm gì.
 * Ghi trong một giao dịch: lỗi giữa chừng thì không để lại dữ liệu dở dang.
 */
export async function seedDemoData(
  prisma: PrismaClient,
  config: DemoConfig,
): Promise<SeedDemoResult> {
  const existing = await prisma.user.count({ where: { email: { endsWith: DEMO_EMAIL_DOMAIN } } });
  if (existing > 0) return { created: false };

  const context = await readContext(prisma);
  const data = generateDemoData(config, context);
  const passwordHash = await hashPassword(DEMO_PASSWORD);

  await prisma.$transaction(
    async (tx) => {
      const userIdByEmail = new Map<string, number>();
      for (const batch of batches(data.accounts)) {
        const users = await tx.user.createManyAndReturn({
          data: batch.map(({ email, isActive, createdAt }) => ({
            email,
            passwordHash,
            role: 'PATIENT' as const,
            isActive,
            createdAt,
          })),
          select: { id: true, email: true },
        });
        for (const user of users) userIdByEmail.set(user.email, user.id);
      }
      const userIds = data.accounts.map((account) => userIdByEmail.get(account.email)!);

      const patientIdByUser = new Map<number, number>();
      const profiles = data.accounts.flatMap((account, index) =>
        account.patient ? [{ ...account.patient, userId: userIds[index]! }] : [],
      );
      for (const batch of batches(profiles)) {
        const patients = await tx.patient.createManyAndReturn({
          data: batch,
          select: { id: true, userId: true },
        });
        for (const patient of patients) patientIdByUser.set(patient.userId, patient.id);
      }

      const idBySeat = new Map<string, number>();
      const seat = (doctorId: number, date: string, timeSlot: string, ticket: number | null) =>
        `${slotKey(doctorId, date, timeSlot)}|${ticket}`;
      // Lịch sử của bệnh nhân mẫu nằm cuối, nên vị trí của phiếu demo không đổi.
      const allAppointments = [
        ...data.appointments.map((item) => ({
          ...item,
          patientId: patientIdByUser.get(userIds[item.account]!)!,
        })),
        ...data.history,
      ];
      for (const batch of batches(allAppointments)) {
        const rows = await tx.appointment.createManyAndReturn({
          data: batch.map(
            ({ account: _account, date, payment: _payment, result: _result, ...appointment }) => ({
              ...appointment,
              date: toDbDate(date),
            }),
          ),
          select: { id: true, doctorId: true, date: true, timeSlot: true, ticketNumber: true },
        });
        for (const row of rows) {
          idBySeat.set(
            seat(row.doctorId, fromDbDate(row.date), row.timeSlot, row.ticketNumber),
            row.id,
          );
        }
      }
      const appointmentIds = allAppointments.map((item) =>
        idBySeat.get(seat(item.doctorId, item.date, item.timeSlot, item.ticketNumber))!,
      );

      const payments = allAppointments.map((item, index) => ({
        ...item.payment,
        appointmentId: appointmentIds[index]!,
      }));
      for (const batch of batches(payments)) await tx.payment.createMany({ data: batch });

      const results = allAppointments.flatMap((item, index) =>
        item.result ? [{ ...item.result, appointmentId: appointmentIds[index]! }] : [],
      );
      for (const batch of batches(results)) {
        const rows = await tx.examResult.createManyAndReturn({
          data: batch.map(({ prescription: _prescription, followUpDate, ...result }) => ({
            ...result,
            followUpDate: followUpDate === null ? null : toDbDate(followUpDate),
            updatedAt: result.createdAt,
          })),
          select: { id: true, appointmentId: true },
        });
        const idByAppointment = new Map(rows.map((row) => [row.appointmentId, row.id]));
        const items = batch.flatMap(({ appointmentId, prescription }) =>
          prescription.map((medicine, sortOrder) => ({
            ...medicine,
            sortOrder,
            examResultId: idByAppointment.get(appointmentId)!,
          })),
        );
        for (const part of batches(items)) await tx.prescriptionItem.createMany({ data: part });
      }

      const emailLogs = data.emailLogs.map(({ appointment, refDate }) => ({
        kind: 'APPOINTMENT_REMINDER' as const,
        appointmentId: appointmentIds[appointment]!,
        refDate: toDbDate(refDate),
      }));
      for (const batch of batches(emailLogs)) await tx.emailLog.createMany({ data: batch });

      const followUpLogs = data.followUpLogs.map(({ appointment, refDate }) => ({
        kind: 'FOLLOW_UP_REMINDER' as const,
        appointmentId: appointmentIds[appointment]!,
        refDate: toDbDate(refDate),
      }));
      for (const batch of batches(followUpLogs)) await tx.emailLog.createMany({ data: batch });

      const auditLogs = data.auditLogs.map(({ actor, action, target, createdAt }) => {
        let targetLabel: string;
        if (typeof target === 'string') {
          targetLabel = target;
        } else {
          const visit = data.appointments[target.appointment]!;
          targetLabel = auditTarget.visit(
            { id: appointmentIds[target.appointment]!, createdAt: visit.createdAt },
            data.accounts[visit.account]!.patient!.patientCode,
          );
        }
        const actorUserId =
          actor.kind === 'admin'
            ? context.admin.userId
            : actor.kind === 'doctor'
              ? actor.userId
              : userIds[actor.account]!;
        return { actorUserId, action, targetLabel, createdAt };
      });
      for (const batch of batches(auditLogs)) await tx.auditLog.createMany({ data: batch });
    },
    { timeout: TRANSACTION_TIMEOUT_MS },
  );

  return {
    created: true,
    counts: {
      accounts: data.accounts.length,
      patients: data.accounts.filter((account) => account.patient).length,
      appointments: data.appointments.length + data.history.length,
      auditLogs: data.auditLogs.length,
      emailLogs: data.emailLogs.length + data.followUpLogs.length,
      results: data.appointments.filter((item) => item.result).length + data.history.length,
    },
  };
}
