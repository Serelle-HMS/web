import type { AuditAction, Prisma, Role } from '@prisma/client';
import { PAGE_SIZE } from '../../config/rules.js';
import { userIdentity } from '../../lib/auth.js';
import { getPaginationSkipTake, paginate, type PaginatedResult } from '../../lib/pagination.js';
import type { DateRange } from '../../lib/period.js';
import { prisma } from '../../lib/prisma.js';
import { addDays, todayVN } from '../../lib/time.js';
import type { AuditLogsQuery } from './schema.js';

export interface AuditActor {
  userId: number;
  name: string;
  role: Role;
}

export interface AuditLogItem {
  id: number;
  createdAt: string;
  actor: AuditActor & { subtitle: string };
  action: AuditAction;
  targetLabel: string;
}

// Mục 5.45: chín hành động chia ba nhóm.
const GROUP_ACTIONS: Record<Exclude<AuditLogsQuery['group'], 'ALL'>, AuditAction[]> = {
  ACCOUNT: ['LOGIN', 'LOCK_ACCOUNT', 'UNLOCK_ACCOUNT', 'CREATE_DOCTOR'],
  CATALOG: ['UPDATE_CATALOG'],
  RECORD: ['CREATE_RECORD', 'UPDATE_RECORD', 'COMPLETE_RECORD', 'OPEN_PATIENT_RECORD'],
};

const ACTOR_SELECT = {
  id: true,
  email: true,
  role: true,
  patient: { select: { fullName: true, patientCode: true } },
  doctor: { select: { fullName: true, title: true, specialty: { select: { name: true } } } },
} satisfies Prisma.UserSelect;

type ActorRow = Prisma.UserGetPayload<{ select: typeof ACTOR_SELECT }>;

/** Tên và dòng chú thích của người thực hiện. Tài khoản chưa có hồ sơ thì hiện email. */
function toActor({ id, email, role, patient, doctor }: ActorRow): AuditLogItem['actor'] {
  const actor = { userId: id, name: email, role };

  if (role === 'ADMIN') {
    return { ...actor, name: userIdentity({ role }).fullName!, subtitle: 'Quản trị hệ thống' };
  }
  if (role === 'DOCTOR') {
    if (!doctor) return { ...actor, subtitle: 'Bác sĩ' };
    return {
      ...actor,
      name: `${doctor.title} ${doctor.fullName}`.trim(),
      subtitle: `Bác sĩ · ${doctor.specialty.name}`,
    };
  }
  if (!patient) return { ...actor, subtitle: 'Bệnh nhân' };
  return { ...actor, name: patient.fullName, subtitle: `Bệnh nhân · ${patient.patientCode}` };
}

/** Khoảng ngày theo giờ Việt Nam của bộ lọc kỳ. */
function dayRange({ period, from, to }: AuditLogsQuery): DateRange {
  // Schema đã bắt buộc có from và to khi period = CUSTOM.
  if (period === 'CUSTOM') return { from: from!, to: to! };
  const today = todayVN();
  return { from: period === 'TODAY' ? today : addDays(today, -6), to: today };
}

const startOfDayVN = (date: string) => new Date(`${date}T00:00:00+07:00`);

export async function listAuditLogs(query: AuditLogsQuery): Promise<PaginatedResult<AuditLogItem>> {
  const { from, to } = dayRange(query);
  const where: Prisma.AuditLogWhereInput = {
    createdAt: { gte: startOfDayVN(from), lt: startOfDayVN(addDays(to, 1)) },
    ...(query.group !== 'ALL' && { action: { in: GROUP_ACTIONS[query.group] } }),
    ...(query.actorUserId !== undefined && { actorUserId: query.actorUserId }),
  };

  const [rows, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      select: {
        id: true,
        createdAt: true,
        action: true,
        targetLabel: true,
        actor: { select: ACTOR_SELECT },
      },
      // id phân định các dòng ghi cùng một thời điểm để phân trang không lặp hay sót.
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      ...getPaginationSkipTake(query.page, PAGE_SIZE),
    }),
    prisma.auditLog.count({ where }),
  ]);

  const items = rows.map((row) => ({
    id: row.id,
    createdAt: row.createdAt.toISOString(),
    actor: toActor(row.actor),
    action: row.action,
    targetLabel: row.targetLabel,
  }));
  return paginate(items, query.page, total, PAGE_SIZE);
}

/** Danh sách cho bộ lọc "Người thực hiện": quản trị viên trước, rồi mọi bác sĩ theo họ tên. */
export async function listActors(): Promise<AuditActor[]> {
  const users = await prisma.user.findMany({
    where: { role: { in: ['ADMIN', 'DOCTOR'] } },
    select: ACTOR_SELECT,
    orderBy: { id: 'asc' },
  });

  const rank = (user: ActorRow) => (user.role === 'ADMIN' ? 0 : 1);
  return users
    .sort(
      (a, b) =>
        rank(a) - rank(b) ||
        (a.doctor?.fullName ?? '').localeCompare(b.doctor?.fullName ?? '', 'vi'),
    )
    .map((user) => {
      const { userId, name, role } = toActor(user);
      return { userId, name, role };
    });
}
