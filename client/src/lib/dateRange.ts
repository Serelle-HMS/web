// Khoảng ngày của các màn quản trị (kỳ "Tùy chọn"). Ngày luôn ở dạng YYYY-MM-DD.

import { CUSTOM_PERIOD_MAX_DAYS } from './rules';
import { addDays, dayjs, formatShortDateVN } from './time';

export interface DateRangeErrors {
  from?: string;
  to?: string;
}

function isDate(value: string): boolean {
  return dayjs(value, 'YYYY-MM-DD', true).isValid();
}

/** Lỗi của từng đầu khoảng; khoảng hợp lệ thì trả về đối tượng rỗng. */
export function dateRangeErrors(from: string, to: string): DateRangeErrors {
  const errors: DateRangeErrors = {};
  if (!isDate(from)) errors.from = 'Chọn ngày bắt đầu.';
  if (!isDate(to)) errors.to = 'Chọn ngày kết thúc.';
  if (errors.from || errors.to) return errors;
  if (to < from) return { to: 'Ngày kết thúc phải từ ngày bắt đầu trở đi.' };
  if (to > addDays(from, CUSTOM_PERIOD_MAX_DAYS - 1)) {
    return { to: `Khoảng ngày tối đa ${CUSTOM_PERIOD_MAX_DAYS} ngày.` };
  }
  return {};
}

/** "2026-12-21" thành "21/12". */
function dayMonth(date: string): string {
  return formatShortDateVN(date).slice(0, 5);
}

/** Chip trên thẻ số: "21–25/12", khác tháng thì "28/12–01/01". */
export function formatShortRange(from: string, to: string): string {
  const sameMonth = from.slice(0, 7) === to.slice(0, 7);
  return `${sameMonth ? from.slice(8) : dayMonth(from)}–${dayMonth(to)}`;
}

/** Nút chọn kỳ: "01/12 – 05/12/2026", khác năm thì ghi năm ở cả hai đầu. */
export function formatPickedRange(from: string, to: string): string {
  const sameYear = from.slice(0, 4) === to.slice(0, 4);
  return `${sameYear ? dayMonth(from) : formatShortDateVN(from)} – ${formatShortDateVN(to)}`;
}
