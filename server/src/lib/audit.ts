import type { AuditAction } from '@prisma/client';
import { appointmentCode } from './codes.js';
import { prisma } from './prisma.js';

// Mục 5.45: mỗi bác sĩ, mỗi bệnh nhân ghi tối đa một dòng "Mở hồ sơ" trong khoảng này.
const OPEN_RECORD_WINDOW_MS = 10 * 60 * 1000;

/** Chuỗi "Đối tượng" theo mục 5.45. Không đưa nội dung lâm sàng vào đây. */
export const auditTarget = {
  account: (email: string) => `Tài khoản ${email}`,
  doctor: (fullName: string) => `Bác sĩ ${fullName}`,
  specialty: (name: string) => `Chuyên khoa ${name}`,
  visit: (appointment: { id: number; createdAt: Date }, patientCode: string) =>
    `Lượt khám ${appointmentCode(appointment)} · ${patientCode}`,
  patientRecord: (patientCode: string) => `Hồ sơ bệnh nhân ${patientCode}`,
};

/** Ghi một dòng nhật ký hoạt động. Lỗi khi ghi không làm hỏng thao tác chính. */
export async function writeAudit(
  actorUserId: number,
  action: AuditAction,
  targetLabel: string,
): Promise<void> {
  const data = { actorUserId, action, targetLabel, createdAt: new Date() };

  try {
    if (action !== 'OPEN_PATIENT_RECORD') {
      await prisma.auditLog.create({ data });
      return;
    }

    // Khóa theo bác sĩ và bệnh nhân để hai lần mở cùng lúc không ghi thành hai dòng.
    await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`audit:${actorUserId}:${targetLabel}`}))`;
      const recent = await tx.auditLog.findFirst({
        where: {
          actorUserId,
          action,
          targetLabel,
          createdAt: { gt: new Date(data.createdAt.getTime() - OPEN_RECORD_WINDOW_MS) },
        },
        select: { id: true },
      });
      if (!recent) await tx.auditLog.create({ data });
    });
  } catch (err) {
    console.error('Không ghi được nhật ký hoạt động:', err);
  }
}
