import { Prisma } from '@prisma/client';
import { auditTarget, writeAudit } from '../../lib/audit.js';
import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import type { SpecialtiesQuery, UpdateSpecialtyInput } from './schema.js';

export interface AdminSpecialtyItem {
  id: number;
  name: string;
  shortDescription: string;
  note: string;
  price: number;
  doctorCount: number;
  isActive: boolean;
}

export interface AdminSpecialtiesResponse {
  summary: {
    activeSpecialties: number;
    totalSpecialties: number;
    acceptingDoctors: number;
    totalDoctors: number;
    minPrice: number;
    maxPrice: number;
  };
  items: AdminSpecialtyItem[];
}

const SPECIALTY_SELECT = {
  id: true,
  name: true,
  shortDescription: true,
  note: true,
  price: true,
  isActive: true,
  _count: { select: { doctors: true } },
} satisfies Prisma.SpecialtySelect;

function toItem({
  _count,
  ...specialty
}: Prisma.SpecialtyGetPayload<{ select: typeof SPECIALTY_SELECT }>): AdminSpecialtyItem {
  return { ...specialty, doctorCount: _count.doctors };
}

/** Phòng khám chỉ có vài chuyên khoa nên trả hết, thẻ số tính trên mọi khoa rồi mới lọc. */
export async function listAdminSpecialties({
  accepting,
}: SpecialtiesQuery): Promise<AdminSpecialtiesResponse> {
  const [specialties, totalDoctors, acceptingDoctors] = await Promise.all([
    prisma.specialty.findMany({ select: SPECIALTY_SELECT, orderBy: { id: 'asc' } }),
    prisma.doctor.count(),
    // Mục 5.44: đang nhận khám khi công tắc bật và tài khoản còn hoạt động.
    prisma.doctor.count({ where: { isAcceptingBookings: true, user: { isActive: true } } }),
  ]);
  const prices = specialties.map((specialty) => specialty.price);

  return {
    summary: {
      activeSpecialties: specialties.filter((specialty) => specialty.isActive).length,
      totalSpecialties: specialties.length,
      acceptingDoctors,
      totalDoctors,
      minPrice: prices.length ? Math.min(...prices) : 0,
      maxPrice: prices.length ? Math.max(...prices) : 0,
    },
    items: specialties
      .filter((specialty) => accepting === 'ALL' || specialty.isActive === (accepting === 'ACTIVE'))
      .map(toItem),
  };
}

const nameKey = (name: string) => name.normalize('NFC').toLocaleLowerCase('vi');

function duplicateName(): AppError {
  const message = 'Đã có chuyên khoa trùng tên.';
  return new AppError('VALIDATION_ERROR', message, { name: message });
}

/** Không trùng tên khoa khác, không phân biệt hoa thường. */
async function assertNameAvailable(id: number, name: string): Promise<void> {
  const others = await prisma.specialty.findMany({
    where: { id: { not: id } },
    select: { name: true },
  });
  if (others.some((other) => nameKey(other.name) === nameKey(name))) throw duplicateName();
}

/** Giá mới chỉ dùng cho phiếu tạo sau đó, phiếu đã có giữ `Appointment.price` (mục 5.40). */
export async function updateSpecialty(
  actorUserId: number,
  id: number,
  input: UpdateSpecialtyInput,
): Promise<AdminSpecialtyItem> {
  const found = await prisma.specialty.findUnique({ where: { id }, select: { id: true } });
  if (!found) throw new AppError('NOT_FOUND');
  if (input.name !== undefined) await assertNameAvailable(id, input.name);

  const updated = await prisma.specialty
    .update({ where: { id }, data: input, select: SPECIALTY_SELECT })
    .catch((error: unknown) => {
      // Hai yêu cầu đổi cùng một tên có thể cùng qua bước kiểm tra ở trên.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw duplicateName();
      }
      throw error;
    });
  await writeAudit(actorUserId, 'UPDATE_CATALOG', auditTarget.specialty(updated.name));
  return toItem(updated);
}
