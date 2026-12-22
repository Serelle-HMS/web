import type { Prisma } from '@prisma/client';
import { ADMIN_PAGE_SIZE } from '../../config/rules.js';
import { auditTarget, writeAudit } from '../../lib/audit.js';
import { AppError } from '../../lib/errors.js';
import { getPaginationSkipTake, paginate, type PaginatedResult } from '../../lib/pagination.js';
import { percentChange } from '../../lib/percent.js';
import { prisma } from '../../lib/prisma.js';
import { addDays, dayjs, fromDbDate, todayVN, VN_TIMEZONE } from '../../lib/time.js';
import type { PatientsQuery } from './schema.js';

export interface AdminPatientItem {
  userId: number;
  email: string;
  fullName: string | null;
  patientCode: string | null;
  dateOfBirth: string | null;
  phone: string | null;
  registeredAt: string;
  isActive: boolean;
}

export interface AdminPatientsResponse extends PaginatedResult<AdminPatientItem> {
  summary: {
    total: number;
    totalChange: number | null;
    active: number;
    locked: number;
    undeclared: number;
  };
}

export interface LockResult {
  userId: number;
  isActive: boolean;
  /** Chỉ có với tài khoản bác sĩ. */
  isAcceptingBookings?: boolean;
}

const PATIENT_ACCOUNTS = { role: 'PATIENT' } satisfies Prisma.UserWhereInput;

// Mục 5.47: chỉ lấy những trường dùng để quản lý tài khoản, không lấy dị ứng hay kết quả khám.
const ITEM_SELECT = {
  id: true,
  email: true,
  isActive: true,
  createdAt: true,
  patient: { select: { fullName: true, patientCode: true, dateOfBirth: true, phone: true } },
} satisfies Prisma.UserSelect;

function toItem(user: Prisma.UserGetPayload<{ select: typeof ITEM_SELECT }>): AdminPatientItem {
  const { patient } = user;
  return {
    userId: user.id,
    email: user.email,
    fullName: patient?.fullName ?? null,
    patientCode: patient?.patientCode ?? null,
    dateOfBirth: patient ? fromDbDate(patient.dateOfBirth) : null,
    phone: patient?.phone ?? null,
    registeredAt: user.createdAt.toISOString(),
    isActive: user.isActive,
  };
}

function buildWhere({ status, profile, q }: PatientsQuery): Prisma.UserWhereInput {
  const conditions: Prisma.UserWhereInput[] = [];
  if (status !== 'ALL') conditions.push({ isActive: status === 'ACTIVE' });
  if (profile !== 'ALL') {
    conditions.push({ patient: profile === 'DECLARED' ? { isNot: null } : { is: null } });
  }
  if (q) {
    // Prisma không tự thoát % và _ của ILIKE, nên gõ "%" sẽ khớp mọi dòng nếu để nguyên.
    const match = { contains: q.replace(/[\\%_]/g, '\\$&'), mode: 'insensitive' } as const;
    conditions.push({
      OR: [
        { email: match },
        { patient: { is: { fullName: match } } },
        { patient: { is: { patientCode: match } } },
      ],
    });
  }
  return { ...PATIENT_ACCOUNTS, AND: conditions };
}

/** Bốn thẻ số tính trên mọi tài khoản bệnh nhân, không theo bộ lọc của bảng. */
async function summarize(): Promise<AdminPatientsResponse['summary']> {
  // Mục 5.43: so với số tài khoản tính đến hết ngày cách đây 30 ngày (giờ Việt Nam).
  const cutoff = dayjs.tz(addDays(todayVN(), -29), VN_TIMEZONE).toDate();
  const [total, before, locked, undeclared] = await Promise.all([
    prisma.user.count({ where: PATIENT_ACCOUNTS }),
    prisma.user.count({ where: { ...PATIENT_ACCOUNTS, createdAt: { lt: cutoff } } }),
    prisma.user.count({ where: { ...PATIENT_ACCOUNTS, isActive: false } }),
    prisma.user.count({ where: { ...PATIENT_ACCOUNTS, patient: { is: null } } }),
  ]);
  return {
    total,
    totalChange: percentChange(total, before),
    active: total - locked,
    locked,
    undeclared,
  };
}

export async function listPatientAccounts(query: PatientsQuery): Promise<AdminPatientsResponse> {
  const where = buildWhere(query);
  const [users, total, summary] = await Promise.all([
    prisma.user.findMany({
      where,
      select: ITEM_SELECT,
      // Mới đăng ký ở trên.
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      ...getPaginationSkipTake(query.page, ADMIN_PAGE_SIZE),
    }),
    prisma.user.count({ where }),
    summarize(),
  ]);

  return { summary, ...paginate(users.map(toItem), query.page, total, ADMIN_PAGE_SIZE) };
}

/** Khóa hoặc mở khóa một tài khoản bệnh nhân hoặc bác sĩ (mục 5.38). Dùng chung cho A3 và A5. */
export async function setAccountLocked(
  actorUserId: number,
  userId: number,
  locked: boolean,
): Promise<LockResult> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true, role: true },
  });
  if (!user) throw new AppError('NOT_FOUND');
  if (locked && user.role === 'ADMIN') {
    throw new AppError('VALIDATION_ERROR', 'Không khóa được tài khoản quản trị.');
  }

  const { changed, doctor } = await prisma.$transaction(async (tx) => {
    // Chỉ cập nhật khi trạng thái thật sự đổi, để bấm hai lần không ghi hai dòng nhật ký.
    const { count } = await tx.user.updateMany({
      where: { id: userId, isActive: locked },
      data: { isActive: !locked },
    });
    // Mở khóa không tự bật lại nhận khám.
    if (locked) {
      await tx.doctor.updateMany({ where: { userId }, data: { isAcceptingBookings: false } });
    }
    return {
      changed: count > 0,
      doctor: await tx.doctor.findUnique({
        where: { userId },
        select: { isAcceptingBookings: true },
      }),
    };
  });

  if (changed) {
    const action = locked ? 'LOCK_ACCOUNT' : 'UNLOCK_ACCOUNT';
    await writeAudit(actorUserId, action, auditTarget.account(user.email));
  }

  return {
    userId,
    isActive: !locked,
    ...(doctor && { isAcceptingBookings: doctor.isAcceptingBookings }),
  };
}
