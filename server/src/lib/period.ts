// Mục 5.42: kỳ thống kê của cổng quản trị, ngày tính theo giờ Việt Nam.

import { addDays, dayjs, isWeekday, mondayOf, toDbDate, todayVN } from './time.js';

export interface DateRange {
  /** Ngày đầu, dạng YYYY-MM-DD. */
  from: string;
  /** Ngày cuối, tính cả ngày này. */
  to: string;
}

/** Tuần này (thứ Hai đến Chủ nhật) hoặc tháng này. */
export function currentRange(period: 'WEEK' | 'MONTH', now?: dayjs.ConfigType): DateRange {
  const today = todayVN(now);
  if (period === 'WEEK') {
    const from = mondayOf(today);
    return { from, to: addDays(from, 6) };
  }
  const from = `${today.slice(0, 8)}01`;
  // Ngày 1 cộng 31 ngày luôn rơi vào tháng sau.
  const nextMonth = `${addDays(from, 31).slice(0, 8)}01`;
  return { from, to: addDays(nextMonth, -1) };
}

export function countDays({ from, to }: DateRange): number {
  return (toDbDate(to).getTime() - toDbDate(from).getTime()) / 86_400_000 + 1;
}

/** Kỳ liền trước có cùng độ dài. */
export function previousRange(range: DateRange): DateRange {
  return { from: addDays(range.from, -countDays(range)), to: addDays(range.from, -1) };
}

/** `count` ngày gần nhất, tính cả hôm nay (LAST_7_DAYS, LAST_30_DAYS). */
export function lastDaysRange(count: number, now?: dayjs.ConfigType): DateRange {
  const to = todayVN(now);
  return { from: addDays(to, 1 - count), to };
}

/** Số ngày thứ Hai đến thứ Sáu trong khoảng. */
export function countWeekdays({ from, to }: DateRange): number {
  let total = 0;
  for (let date = from; date <= to; date = addDays(date, 1)) {
    if (isWeekday(date)) total += 1;
  }
  return total;
}

/** Điều kiện cho cột có giờ (createdAt, paidAt) ứng với các ngày theo giờ Việt Nam. */
export function instantRange({ from, to }: DateRange): { gte: Date; lt: Date } {
  const startOfDay = (date: string) => new Date(`${date}T00:00:00+07:00`);
  return { gte: startOfDay(from), lt: startOfDay(addDays(to, 1)) };
}
