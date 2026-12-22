import type { Prisma, VisitStatus } from '@prisma/client';
import { ADMIN_PAGE_SIZE } from '../../config/rules.js';
import { appointmentCode } from '../../lib/codes.js';
import { containsText, idSchema } from '../../lib/listQuery.js';
import { getPaginationSkipTake, paginate, type PaginatedResult } from '../../lib/pagination.js';
import { percentChange } from '../../lib/percent.js';
import { currentRange, previousRange, type DateRange } from '../../lib/period.js';
import { prisma } from '../../lib/prisma.js';
import { fromDbDate, toDbDate } from '../../lib/time.js';
import type { AppointmentsQuery } from './schema.js';

export interface AdminAppointmentItem {
  id: number;
  code: string;
  date: string;
  timeSlot: string;
  specialty: { id: number; name: string };
  doctor: { id: number; fullName: string; title: string };
  patientCode: string;
  price: number;
  status: VisitStatus | 'CANCELLED';
}

export interface AdminAppointmentsResponse extends PaginatedResult<AdminAppointmentItem> {
  summary: DateRange & {
    total: number;
    totalChange: number | null;
    waiting: number;
    completed: number;
    noShowOrCancelled: number;
  };
}

type Where = Prisma.AppointmentWhereInput;

// Mục 5.43: "Chờ khám" gồm Chờ khám, Đã đến và Đang khám.
const STATUS_WHERE: Record<Exclude<AppointmentsQuery['status'], 'ALL'>, Where> = {
  WAITING: {
    status: 'PAID',
    OR: [{ visitStatus: null }, { visitStatus: { in: ['WAITING', 'ARRIVED', 'IN_PROGRESS'] } }],
  },
  COMPLETED: { status: 'PAID', visitStatus: 'COMPLETED' },
  NO_SHOW: { status: 'PAID', visitStatus: 'NO_SHOW' },
  CANCELLED: { status: 'CANCELLED' },
};

// Mục 5.47: chỉ lấy mã người bệnh, không lấy tên, dị ứng hay nội dung khám.
const ITEM_SELECT = {
  id: true,
  createdAt: true,
  date: true,
  timeSlot: true,
  status: true,
  visitStatus: true,
  price: true,
  patient: { select: { patientCode: true } },
  doctor: {
    select: {
      id: true,
      fullName: true,
      title: true,
      specialty: { select: { id: true, name: true } },
    },
  },
} satisfies Prisma.AppointmentSelect;

function toItem(
  row: Prisma.AppointmentGetPayload<{ select: typeof ITEM_SELECT }>,
): AdminAppointmentItem {
  const { specialty, ...doctor } = row.doctor;
  return {
    id: row.id,
    code: appointmentCode(row),
    date: fromDbDate(row.date),
    timeSlot: row.timeSlot,
    specialty,
    doctor,
    patientCode: row.patient.patientCode,
    price: row.price,
    status: row.status === 'CANCELLED' ? 'CANCELLED' : (row.visitStatus ?? 'WAITING'),
  };
}

/** Phiếu đã đặt (mục 5.43: đã từng thanh toán) theo kỳ, chuyên khoa và bác sĩ. */
function scopeWhere({ specialtyId, doctorId }: AppointmentsQuery, range: DateRange): Where {
  return {
    payment: { isNot: null },
    date: { gte: toDbDate(range.from), lte: toDbDate(range.to) },
    ...(doctorId !== undefined && { doctorId }),
    ...(specialtyId !== undefined && { doctor: { specialtyId } }),
  };
}

function toId(digits: string) {
  // Số quá lớn thì không phiếu nào khớp, thay vì làm tràn truy vấn.
  return idSchema('').safeParse(digits).data ?? -1;
}

/** Mục 5.41: ô tìm nhận mã phiếu đầy đủ, phần số của mã phiếu hoặc mã người bệnh. */
function searchWhere(q: string): Where {
  if (!q) return {};

  const code = /^LK-(20\d{2})-(\d+)$/i.exec(q);
  if (code) {
    const [, year, digits] = code;
    return {
      id: toId(digits!),
      // Năm trong mã là năm tạo phiếu theo giờ Việt Nam.
      createdAt: {
        gte: new Date(`${year}-01-01T00:00:00+07:00`),
        lt: new Date(`${Number(year) + 1}-01-01T00:00:00+07:00`),
      },
    };
  }

  const byPatient: Where = { patient: { patientCode: containsText(q) } };
  return /^\d+$/.test(q) ? { OR: [{ id: toId(q) }, byPatient] } : byPatient;
}

function buildOrderBy({
  sort,
  order,
}: AppointmentsQuery): Prisma.AppointmentOrderByWithRelationInput[] {
  const columns: Record<typeof sort, Prisma.AppointmentOrderByWithRelationInput[]> = {
    code: [],
    date: [{ date: order }, { timeSlot: order }],
    specialty: [{ doctor: { specialty: { name: order } } }],
    doctor: [{ doctor: { fullName: order } }],
    patientCode: [{ patient: { patientCode: order } }],
    price: [{ price: order }],
    // Theo thứ tự enum: Chờ khám, Đã đến, Đang khám, Hoàn tất, Vắng, rồi Đã hủy.
    status: [
      { status: order },
      { visitStatus: { sort: order, nulls: order === 'asc' ? 'first' : 'last' } },
    ],
  };
  // Mã phiếu tăng theo id: id vừa là cột "Mã phiếu", vừa phân định các dòng trùng giá trị.
  return [...columns[sort], { id: order }];
}

/** Bốn thẻ số tính theo kỳ, chuyên khoa và bác sĩ đang lọc, không theo trạng thái và từ khóa. */
async function summarize(
  query: AppointmentsQuery,
  range: DateRange,
): Promise<AdminAppointmentsResponse['summary']> {
  const scope = scopeWhere(query, range);
  const count = (where: Where) => prisma.appointment.count({ where: { AND: [scope, where] } });
  const [total, previous, waiting, completed, noShowOrCancelled] = await Promise.all([
    count({}),
    prisma.appointment.count({ where: scopeWhere(query, previousRange(range)) }),
    count(STATUS_WHERE.WAITING),
    count(STATUS_WHERE.COMPLETED),
    count({ OR: [STATUS_WHERE.NO_SHOW, STATUS_WHERE.CANCELLED] }),
  ]);
  return {
    ...range,
    total,
    totalChange: percentChange(total, previous),
    waiting,
    completed,
    noShowOrCancelled,
  };
}

export async function listAppointments(
  query: AppointmentsQuery,
): Promise<AdminAppointmentsResponse> {
  // Schema đã bắt buộc có from và to khi period = CUSTOM.
  const range =
    query.period === 'CUSTOM' ? { from: query.from!, to: query.to! } : currentRange(query.period);
  const where: Where = {
    AND: [
      scopeWhere(query, range),
      query.status === 'ALL' ? {} : STATUS_WHERE[query.status],
      searchWhere(query.q),
    ],
  };

  const [rows, total, summary] = await Promise.all([
    prisma.appointment.findMany({
      where,
      select: ITEM_SELECT,
      orderBy: buildOrderBy(query),
      ...getPaginationSkipTake(query.page, ADMIN_PAGE_SIZE),
    }),
    prisma.appointment.count({ where }),
    summarize(query, range),
  ]);

  return { summary, ...paginate(rows.map(toItem), query.page, total, ADMIN_PAGE_SIZE) };
}
