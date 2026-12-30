// A1 · Tổng quan. Kỳ và cách tính theo mục 5.42 đến 5.44; đếm và gộp ngay trong cơ sở dữ liệu.
import type { Prisma } from '@prisma/client';
import { SLOT_CAPACITY, TIME_SLOTS } from '../../config/rules.js';
import { percentChange, percentOf } from '../../lib/percent.js';
import {
  countWeekdays,
  currentRange,
  instantRange,
  lastDaysRange,
  previousRange,
  type DateRange,
} from '../../lib/period.js';
import { prisma } from '../../lib/prisma.js';
import { addDays, dayjs, fromDbDate, mondayOf, toDbDate, todayVN } from '../../lib/time.js';
import type { CapacityPeriod, RecentPeriod, UpcomingPeriod } from './schema.js';

const RECENT_DAYS: Record<RecentPeriod, number> = { LAST_7_DAYS: 7, LAST_30_DAYS: 30 };

const recentRange = (period: RecentPeriod) => lastDaysRange(RECENT_DAYS[period]);

const yearsBefore = (date: string, years: number) =>
  dayjs.utc(date).subtract(years, 'year').format('YYYY-MM-DD');

const dateBetween = ({ from, to }: DateRange) => ({ gte: toDbDate(from), lte: toDbDate(to) });

/** Lượt khám trong kỳ (mục 5.43): phiếu đã từng thanh toán có ngày khám trong kỳ. */
function visitsIn(range: DateRange): Prisma.AppointmentWhereInput {
  return { payment: { isNot: null }, date: dateBetween(range) };
}

export async function getCapacity(period: CapacityPeriod) {
  const range = currentRange(period);
  const previous = previousRange(range);
  const [acceptingDoctors, booked, bookedBefore] = await Promise.all([
    prisma.doctor.count({
      where: { isAcceptingBookings: true, user: { isActive: true }, specialty: { isActive: true } },
    }),
    prisma.appointment.count({ where: visitsIn(range) }),
    prisma.appointment.count({ where: visitsIn(previous) }),
  ]);
  // Mục 5.44: hệ thống không lưu lịch sử bật, tắt nhận khám nên kỳ trước dùng số bác sĩ hiện tại.
  const capacityOf = (dates: DateRange) =>
    acceptingDoctors * TIME_SLOTS.length * SLOT_CAPACITY * countWeekdays(dates);
  const capacity = capacityOf(range);

  return {
    ...range,
    booked,
    capacity,
    rate: percentOf(booked, capacity),
    bookedChange: percentChange(booked, bookedBefore),
    capacityChange: percentChange(capacity, capacityOf(previous)),
    acceptingDoctors,
  };
}

export async function getProfileStats(period: RecentPeriod) {
  const [totalProfiles, newProfiles] = await Promise.all([
    prisma.patient.count(),
    prisma.patient.count({ where: { createdAt: instantRange(recentRange(period)) } }),
  ]);
  return { totalProfiles, newProfiles };
}

interface WeekVisits {
  weekStart: string;
  total: number;
  returnVisits: number;
}

/**
 * Số lượt khám và lượt tái khám của từng tuần. Tái khám (mục 5.43): người bệnh đã khám xong
 * ở cùng chuyên khoa vào một ngày trước ngày của lượt này, tức ngày khám xong đầu tiên của
 * người đó ở khoa đó sớm hơn. Gộp ngày đầu tiên một lần thay vì tra lại cho từng lượt.
 */
function visitsByWeek({ from, to }: DateRange): Promise<WeekVisits[]> {
  return prisma.$queryRaw<WeekVisits[]>`
    WITH visits AS (
      SELECT a."patientId", a.date, d."specialtyId"
      FROM "Appointment" a
      JOIN "Payment" p ON p."appointmentId" = a.id
      JOIN "Doctor" d ON d.id = a."doctorId"
      WHERE a.date BETWEEN ${from}::date AND ${to}::date
    ), first_completed AS (
      SELECT e."patientId", ed."specialtyId", min(e.date) AS date
      FROM "Appointment" e
      JOIN "Doctor" ed ON ed.id = e."doctorId"
      WHERE e."visitStatus" = 'COMPLETED' AND e."patientId" IN (SELECT "patientId" FROM visits)
      GROUP BY 1, 2
    )
    SELECT to_char(date_trunc('week', v.date::timestamp), 'YYYY-MM-DD') AS "weekStart",
           count(*)::int AS "total",
           (count(*) FILTER (WHERE f.date < v.date))::int AS "returnVisits"
    FROM visits v
    LEFT JOIN first_completed f
      ON f."patientId" = v."patientId" AND f."specialtyId" = v."specialtyId"
    GROUP BY 1`;
}

export async function getReturnRate(period: RecentPeriod) {
  const weeks = await visitsByWeek(recentRange(period));
  const totalVisits = weeks.reduce((sum, week) => sum + week.total, 0);
  const returnVisits = weeks.reduce((sum, week) => sum + week.returnVisits, 0);
  return {
    returnVisits,
    totalVisits,
    rate: percentOf(returnVisits, totalVisits),
    updatedAt: new Date().toISOString(),
  };
}

/** Đã khám và đã hủy của từng tháng trong khoảng (tối đa một năm). */
async function countByMonth(range: DateRange) {
  const rows = await prisma.appointment.groupBy({
    by: ['date', 'status', 'visitStatus'],
    where: visitsIn(range),
    _count: { _all: true },
  });
  const months = Array.from({ length: 12 }, (_, index) => ({
    month: index + 1,
    completed: 0,
    cancelled: 0,
  }));
  for (const row of rows) {
    const month = months[Number(fromDbDate(row.date).slice(5, 7)) - 1]!;
    if (row.status === 'CANCELLED') month.cancelled += row._count._all;
    else if (row.visitStatus === 'COMPLETED') month.completed += row._count._all;
  }
  const total = (key: 'completed' | 'cancelled') =>
    months.reduce((sum, month) => sum + month[key], 0);
  return { months, completed: total('completed'), cancelled: total('cancelled') };
}

export async function getVisitsByMonth(requested?: number) {
  const today = todayVN();
  const currentYear = Number(today.slice(0, 4));
  const year = requested ?? currentYear;
  // Năm nay chỉ tính đến hôm nay, và so với cùng kỳ năm trước (mục 5.42). Năm chưa tới thì rỗng.
  const to = year < currentYear ? `${year}-12-31` : today;
  const previousTo = year < currentYear ? `${year - 1}-12-31` : yearsBefore(today, 1);
  const [current, previous] = await Promise.all([
    countByMonth({ from: `${year}-01-01`, to }),
    countByMonth({ from: `${year - 1}-01-01`, to: previousTo }),
  ]);
  const future = year > currentYear;

  return {
    year,
    months: current.months,
    totalCompleted: current.completed,
    totalCancelled: current.cancelled,
    completedChange: future ? null : percentChange(current.completed, previous.completed),
    cancelledChange: future ? null : percentChange(current.cancelled, previous.cancelled),
  };
}

export async function getVisitsBySpecialty(period: RecentPeriod) {
  const [specialties, rows] = await Promise.all([
    prisma.specialty.findMany({
      select: { id: true, name: true, doctors: { select: { id: true } } },
      orderBy: { id: 'asc' },
    }),
    prisma.appointment.groupBy({
      by: ['doctorId', 'visitStatus'],
      where: visitsIn(recentRange(period)),
      _count: { _all: true },
    }),
  ]);

  return specialties.map(({ id, name, doctors }) => {
    const doctorIds = new Set(doctors.map((doctor) => doctor.id));
    const own = rows.filter((row) => doctorIds.has(row.doctorId));
    const count = (list: typeof own) => list.reduce((sum, row) => sum + row._count._all, 0);
    return {
      specialtyId: id,
      name,
      booked: count(own),
      completed: count(own.filter((row) => row.visitStatus === 'COMPLETED')),
    };
  });
}

export async function getUpcoming(period: UpcomingPeriod) {
  const today = todayVN();
  const monday = mondayOf(today);
  const range =
    period === 'WEEK'
      ? { from: today, to: addDays(monday, 6) }
      : { from: addDays(monday, 7), to: addDays(monday, 13) };

  const rows = await prisma.appointment.groupBy({
    by: ['date', 'doctorId'],
    where: { status: 'PAID', date: dateBetween(range) },
    _count: { id: true },
    orderBy: [{ date: 'asc' }, { _count: { id: 'desc' } }, { doctorId: 'asc' }],
    take: 3,
  });
  const doctors = await prisma.doctor.findMany({
    where: { id: { in: rows.map((row) => row.doctorId) } },
    select: {
      id: true,
      fullName: true,
      title: true,
      specialty: { select: { id: true, name: true } },
    },
  });

  return rows.map((row) => {
    const { specialty, ...doctor } = doctors.find((item) => item.id === row.doctorId)!;
    return { doctor, specialty, date: fromDbDate(row.date), count: row._count.id };
  });
}

export async function getPatientsByWeek(weeks: number) {
  const monday = mondayOf(todayVN());
  const first = addDays(monday, -7 * (weeks - 1));
  const rows = await visitsByWeek({ from: first, to: addDays(monday, 6) });

  return Array.from({ length: weeks }, (_, index) => {
    const weekStart = addDays(first, 7 * index);
    const row = rows.find((item) => item.weekStart === weekStart);
    return {
      weekStart,
      newVisits: row ? row.total - row.returnVisits : 0,
      returnVisits: row?.returnVisits ?? 0,
    };
  });
}

// Mục 5.43: tuổi tròn tính đến hôm nay; `min` tính cả, `below` không tính.
const AGE_GROUPS = [
  { group: 'OVER_60', min: 60, below: null },
  { group: '45_60', min: 45, below: 60 },
  { group: '30_45', min: 30, below: 45 },
  { group: '18_30', min: 18, below: 30 },
  { group: 'UNDER_18', min: null, below: 18 },
] as const;

export async function getAgeGroups() {
  const today = todayVN();
  const bornOn = (age: number) => toDbDate(yearsBefore(today, age));
  const monthStart = `${today.slice(0, 8)}01`;
  // Hồ sơ đã có đến hết tháng trước là hồ sơ tạo trước 00:00 ngày 1 tháng này.
  const thisMonth = instantRange({ from: monthStart, to: monthStart }).gte;

  const counted = await Promise.all(
    AGE_GROUPS.map(async ({ group, min, below }) => {
      const where: Prisma.PatientWhereInput = {
        dateOfBirth: {
          ...(min !== null && { lte: bornOn(min) }),
          ...(below !== null && { gt: bornOn(below) }),
        },
      };
      const [count, before] = await Promise.all([
        prisma.patient.count({ where }),
        prisma.patient.count({ where: { ...where, createdAt: { lt: thisMonth } } }),
      ]);
      return { group, count, before };
    }),
  );
  const total = counted.reduce((sum, item) => sum + item.count, 0);

  return counted.map(({ group, count, before }) => ({
    group,
    count,
    percent: percentOf(count, total),
    change: percentChange(count, before),
  }));
}
