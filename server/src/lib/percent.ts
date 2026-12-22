/**
 * Phần trăm thay đổi so với kỳ trước (mục 5.42), làm tròn 1 chữ số thập phân.
 * Kỳ trước bằng 0 thì trả null để giao diện không hiện chip.
 */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}
