import type { PaymentStatus, Prisma } from '@prisma/client';
import { ADMIN_PAGE_SIZE } from '../../config/rules.js';
import { appointmentCode } from '../../lib/codes.js';
import { idSchema } from '../../lib/listQuery.js';
import { getPaginationSkipTake, paginate, type PaginatedResult } from '../../lib/pagination.js';
import { percentChange, percentOf } from '../../lib/percent.js';
import { currentRange, instantRange, previousRange, type DateRange } from '../../lib/period.js';
import { prisma } from '../../lib/prisma.js';
import { todayVN } from '../../lib/time.js';
import type { PaymentsQuery } from './schema.js';

export interface AdminPaymentItem {
  id: number;
  code: string;
  paidAt: Date;
  appointmentCode: string;
  specialty: { id: number; name: string };
  patientCode: string;
  amount: number;
  status: PaymentStatus;
  isOldPrice: boolean;
}

export interface AdminPaymentsResponse extends PaginatedResult<AdminPaymentItem> {
  summary: {
    netRevenue: number;
    netRevenueChange: number | null;
    paidCount: number;
    paidRate: number;
    refundedCount: number;
    refundedRate: number;
    refundedAmount: number;
  };
}

type Where = Prisma.PaymentWhereInput;

// Mục 5.47: chỉ lấy mã người bệnh, không lấy tên, dị ứng hay nội dung khám.
const ITEM_SELECT = {
  id: true,
  paidAt: true,
  amount: true,
  status: true,
  appointment: {
    select: {
      id: true,
      createdAt: true,
      patient: { select: { patientCode: true } },
      doctor: { select: { specialty: { select: { id: true, name: true, price: true } } } },
    },
  },
} satisfies Prisma.PaymentSelect;

/** Mục 5.41: mã giao dịch `GD-<năm thanh toán theo giờ Việt Nam>-<id đủ 6 chữ số>`. */
function transactionCode({ id, paidAt }: { id: number; paidAt: Date }): string {
  return `GD-${todayVN(paidAt).slice(0, 4)}-${String(id).padStart(6, '0')}`;
}

function toItem(row: Prisma.PaymentGetPayload<{ select: typeof ITEM_SELECT }>): AdminPaymentItem {
  const { appointment } = row;
  const { price, ...specialty } = appointment.doctor.specialty;
  return {
    id: row.id,
    code: transactionCode(row),
    paidAt: row.paidAt,
    appointmentCode: appointmentCode(appointment),
    specialty,
    patientCode: appointment.patient.patientCode,
    amount: row.amount,
    status: row.status,
    // Mục 5.40: khác giá hiện tại của khoa nghĩa là thu theo giá cũ.
    isOldPrice: row.amount !== price,
  };
}

/** Giao dịch thanh toán trong kỳ, theo chuyên khoa đang lọc. */
function scopeWhere({ specialtyId }: PaymentsQuery, range: DateRange): Where {
  return {
    paidAt: instantRange(range),
    ...(specialtyId !== undefined && { appointment: { doctor: { specialtyId } } }),
  };
}

function toId(digits: string) {
  // Số quá lớn thì không giao dịch nào khớp, thay vì làm tràn truy vấn.
  return idSchema('').safeParse(digits).data ?? -1;
}

/** Cả năm tính theo giờ Việt Nam. */
const yearRange = (year: string) => instantRange({ from: `${year}-01-01`, to: `${year}-12-31` });

/** Mục 5.41: ô tìm nhận mã giao dịch hoặc mã phiếu, đủ mã hoặc chỉ phần số. */
function searchWhere(q: string): Where {
  if (!q) return {};

  const code = /^(GD|LK)-(20\d{2})-(\d+)$/i.exec(q);
  if (code) {
    const [, prefix, year, digits] = code;
    return prefix!.toUpperCase() === 'GD'
      ? { id: toId(digits!), paidAt: yearRange(year!) }
      : { appointment: { id: toId(digits!), createdAt: yearRange(year!) } };
  }

  if (!/^\d+$/.test(q)) return { id: -1 };
  return { OR: [{ id: toId(q) }, { appointmentId: toId(q) }] };
}

function buildOrderBy({ sort, order }: PaymentsQuery): Prisma.PaymentOrderByWithRelationInput[] {
  const columns: Record<typeof sort, Prisma.PaymentOrderByWithRelationInput[]> = {
    code: [],
    paidAt: [{ paidAt: order }],
    // Mã phiếu tăng theo id của phiếu.
    appointmentCode: [{ appointmentId: order }],
    specialty: [{ appointment: { doctor: { specialty: { name: order } } } }],
    patientCode: [{ appointment: { patient: { patientCode: order } } }],
    amount: [{ amount: order }],
    status: [{ status: order }],
  };
  // Mã giao dịch tăng theo id: id vừa là cột "Mã GD", vừa phân định các dòng trùng giá trị.
  return [...columns[sort], { id: order }];
}

/** Số tiền và số giao dịch của từng trạng thái trong một kỳ. */
async function totalsOf(where: Where) {
  const groups = await prisma.payment.groupBy({
    by: ['status'],
    where,
    _sum: { amount: true },
    _count: true,
  });
  const of = (status: PaymentStatus) => {
    const group = groups.find((item) => item.status === status);
    return { count: group?._count ?? 0, amount: group?._sum.amount ?? 0 };
  };
  return { paid: of('PAID'), refunded: of('REFUNDED') };
}

/** Ba thẻ số tính theo kỳ và chuyên khoa đang lọc, không theo trạng thái và từ khóa. */
async function summarize(
  query: PaymentsQuery,
  range: DateRange,
): Promise<AdminPaymentsResponse['summary']> {
  const [current, previous] = await Promise.all([
    totalsOf(scopeWhere(query, range)),
    totalsOf(scopeWhere(query, previousRange(range))),
  ]);
  // Doanh thu thuần = tổng đã thu trong kỳ − tổng đã hoàn, tức tổng giao dịch còn hiệu lực.
  const netRevenue = current.paid.amount;
  const count = current.paid.count + current.refunded.count;
  return {
    netRevenue,
    netRevenueChange: percentChange(netRevenue, previous.paid.amount),
    paidCount: current.paid.count,
    paidRate: percentOf(current.paid.count, count),
    refundedCount: current.refunded.count,
    refundedRate: percentOf(current.refunded.count, count),
    refundedAmount: current.refunded.amount,
  };
}

export async function listPayments(query: PaymentsQuery): Promise<AdminPaymentsResponse> {
  // Schema đã bắt buộc có from và to khi period = CUSTOM.
  const range =
    query.period === 'CUSTOM' ? { from: query.from!, to: query.to! } : currentRange(query.period);
  const where: Where = {
    AND: [
      scopeWhere(query, range),
      query.status === 'ALL' ? {} : { status: query.status },
      searchWhere(query.q),
    ],
  };

  const [rows, total, summary] = await Promise.all([
    prisma.payment.findMany({
      where,
      select: ITEM_SELECT,
      orderBy: buildOrderBy(query),
      ...getPaginationSkipTake(query.page, ADMIN_PAGE_SIZE),
    }),
    prisma.payment.count({ where }),
    summarize(query, range),
  ]);

  return { summary, ...paginate(rows.map(toItem), query.page, total, ADMIN_PAGE_SIZE) };
}
