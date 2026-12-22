const NUMBER_FORMAT = new Intl.NumberFormat('vi-VN');

/** Số viết kiểu Việt Nam: dấu chấm ngăn nghìn, dấu phẩy thập phân. */
export function formatNumberVN(value: number): string {
  return NUMBER_FORMAT.format(value);
}
