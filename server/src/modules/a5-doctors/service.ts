import { Prisma } from '@prisma/client';
import { ADMIN_PAGE_SIZE, DOCTOR_WEEKLY_CAPACITY } from '../../config/rules.js';
import { auditTarget, writeAudit } from '../../lib/audit.js';
import { hashPassword } from '../../lib/auth.js';
import { AppError } from '../../lib/errors.js';
import { containsText } from '../../lib/listQuery.js';
import { getPaginationSkipTake, paginate, type PaginatedResult } from '../../lib/pagination.js';
import { prisma } from '../../lib/prisma.js';
import type { CreateDoctorInput, DoctorsQuery } from './schema.js';

export interface AdminDoctorItem {
  doctorId: number;
  userId: number;
  fullName: string;
  title: string;
  email: string;
  avatarUrl: string | null;
  specialty: { id: number; name: string };
  room: string;
  floor: string;
  experience: string;
  createdAt: string;
  isActive: boolean;
  isAcceptingBookings: boolean;
}

export interface AdminDoctorsResponse extends PaginatedResult<AdminDoctorItem> {
  summary: {
    total: number;
    specialtyCount: number;
    active: number;
    locked: number;
    accepting: number;
    paused: number;
    pausedLocked: number;
    weeklyCapacity: number;
  };
}

const DOCTOR_SELECT = {
  id: true,
  fullName: true,
  title: true,
  avatarUrl: true,
  room: true,
  floor: true,
  experience: true,
  isAcceptingBookings: true,
  specialty: { select: { id: true, name: true } },
  user: { select: { id: true, email: true, isActive: true, createdAt: true } },
} satisfies Prisma.DoctorSelect;

function toItem(
  doctor: Prisma.DoctorGetPayload<{ select: typeof DOCTOR_SELECT }>,
): AdminDoctorItem {
  const { id, user, ...rest } = doctor;
  return {
    ...rest,
    doctorId: id,
    userId: user.id,
    email: user.email,
    isActive: user.isActive,
    createdAt: user.createdAt.toISOString(),
  };
}

// Mục 5.44: đang nhận khám khi công tắc bật và tài khoản còn hoạt động.
const ACCEPTING = {
  isAcceptingBookings: true,
  user: { isActive: true },
} satisfies Prisma.DoctorWhereInput;

function buildWhere({ status, accepting, specialtyId, q }: DoctorsQuery): Prisma.DoctorWhereInput {
  const conditions: Prisma.DoctorWhereInput[] = [];
  if (status !== 'ALL') conditions.push({ user: { isActive: status === 'ACTIVE' } });
  if (accepting !== 'ALL')
    conditions.push(accepting === 'ACCEPTING' ? ACCEPTING : { NOT: ACCEPTING });
  if (specialtyId !== undefined) conditions.push({ specialtyId });
  if (q) {
    const match = containsText(q);
    conditions.push({ OR: [{ fullName: match }, { room: match }, { user: { email: match } }] });
  }
  return { AND: conditions };
}

/** Thẻ số của cả hai tab, tính trên mọi bác sĩ. Phòng khám chỉ vài chục người nên đếm trong bộ nhớ. */
async function summarize(): Promise<AdminDoctorsResponse['summary']> {
  const doctors = await prisma.doctor.findMany({
    select: { specialtyId: true, isAcceptingBookings: true, user: { select: { isActive: true } } },
  });
  const locked = doctors.filter((doctor) => !doctor.user.isActive).length;
  const accepting = doctors.filter(
    (doctor) => doctor.isAcceptingBookings && doctor.user.isActive,
  ).length;
  return {
    total: doctors.length,
    specialtyCount: new Set(doctors.map((doctor) => doctor.specialtyId)).size,
    active: doctors.length - locked,
    locked,
    accepting,
    paused: doctors.length - accepting,
    // Bác sĩ bị khóa luôn tính là tạm ngưng.
    pausedLocked: locked,
    weeklyCapacity: accepting * DOCTOR_WEEKLY_CAPACITY,
  };
}

export async function listDoctors(query: DoctorsQuery): Promise<AdminDoctorsResponse> {
  const where = buildWhere(query);
  const { page } = query;
  const [doctors, total, summary] = await Promise.all([
    prisma.doctor.findMany({
      where,
      select: DOCTOR_SELECT,
      orderBy: { id: 'asc' },
      ...(page === undefined ? {} : getPaginationSkipTake(page, ADMIN_PAGE_SIZE)),
    }),
    prisma.doctor.count({ where }),
    summarize(),
  ]);
  const items = doctors.map(toItem);
  return {
    summary,
    ...(page === undefined
      ? paginate(items, 1, total, total)
      : paginate(items, page, total, ADMIN_PAGE_SIZE)),
  };
}

export async function createDoctorAccount(
  actorUserId: number,
  input: CreateDoctorInput,
): Promise<AdminDoctorItem> {
  const { email, tempPassword, specialtyId, ...profile } = input;
  const specialty = await prisma.specialty.findUnique({
    where: { id: specialtyId },
    select: { id: true },
  });
  if (!specialty) {
    throw new AppError('VALIDATION_ERROR', undefined, {
      specialtyId: 'Chuyên khoa không tồn tại.',
    });
  }

  const passwordHash = await hashPassword(tempPassword);
  let doctor;
  try {
    // Tài khoản và hồ sơ bác sĩ được tạo trong cùng một lệnh nên không để lại dữ liệu dở dang.
    doctor = await prisma.doctor.create({
      data: {
        ...profile,
        specialty: { connect: { id: specialtyId } },
        user: { create: { email, passwordHash, role: 'DOCTOR' } },
      },
      select: DOCTOR_SELECT,
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new AppError('EMAIL_TAKEN');
    }
    throw err;
  }

  await writeAudit(actorUserId, 'CREATE_DOCTOR', auditTarget.account(email));
  return toItem(doctor);
}

export async function setDoctorAccepting(
  actorUserId: number,
  doctorId: number,
  isAcceptingBookings: boolean,
): Promise<AdminDoctorItem> {
  const found = await prisma.doctor.findUnique({
    where: { id: doctorId },
    select: { fullName: true, user: { select: { isActive: true } } },
  });
  if (!found) throw new AppError('NOT_FOUND');
  if (isAcceptingBookings && !found.user.isActive) {
    throw new AppError('VALIDATION_ERROR', 'Mở khóa tài khoản trước khi cho bác sĩ nhận khám.');
  }

  // Chỉ ghi nhật ký khi công tắc thật sự đổi.
  const { count } = await prisma.doctor.updateMany({
    where: { id: doctorId, isAcceptingBookings: !isAcceptingBookings },
    data: { isAcceptingBookings },
  });
  if (count > 0) {
    await writeAudit(actorUserId, 'UPDATE_CATALOG', auditTarget.doctor(found.fullName));
  }

  return toItem(
    await prisma.doctor.findUniqueOrThrow({ where: { id: doctorId }, select: DOCTOR_SELECT }),
  );
}
