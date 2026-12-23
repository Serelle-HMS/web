const NUMBER_FORMAT = new Intl.NumberFormat('vi-VN');

/** Số viết kiểu Việt Nam: dấu chấm ngăn nghìn, dấu phẩy thập phân. */
export function formatNumberVN(value: number): string {
  return NUMBER_FORMAT.format(value);
}

const ONE_DECIMAL = new Intl.NumberFormat('vi-VN', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/**
 * Tỷ lệ của một phần trên tổng, làm tròn 1 chữ số thập phân. Chưa đủ tổng thì tối đa 99,9%, để 99,96%
 * không bị làm tròn thành 100%.
 * Tổng bằng 0 thì trả null để không hiện chip.
 */
export function formatPercentShare(part: number, total: number): string | null {
  if (total === 0) return null;
  if (part === 0) return '0%';
  if (part === total) return '100%';
  const percent = (part / total) * 100;
  if (percent < 0.1) return '<0,1%';
  return `${ONE_DECIMAL.format(Math.min(percent, 99.9))}%`;
}

/** Tỷ lệ phần trăm luôn có 1 chữ số thập phân, ví dụ "50,0%". */
export function formatRate(value: number): string {
  return `${ONE_DECIMAL.format(value)}%`;
}

/** Mức thay đổi so với kỳ trước: "+2,7%", "−8,5%" (dấu trừ U+2212 theo Figma). */
export function formatPercentChange(value: number): string {
  const sign = value > 0 ? '+' : value < 0 ? '−' : '';
  return `${sign}${ONE_DECIMAL.format(Math.abs(value))}%`;
}
