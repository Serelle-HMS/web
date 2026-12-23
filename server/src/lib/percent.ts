/**
 * Phần trăm thay đổi so với kỳ trước (mục 5.42), làm tròn 1 chữ số thập phân.
 * Kỳ trước bằng 0 thì trả null để giao diện không hiện chip.
 */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

/** Tỷ lệ phần trăm, làm tròn 1 chữ số thập phân. Mẫu số 0 thì bằng 0. */
export function percentOf(part: number, whole: number): number {
  return whole === 0 ? 0 : Math.round((part / whole) * 1000) / 10;
}
