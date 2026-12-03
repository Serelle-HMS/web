// Mục 5.1: lấy dòng đầu tiên không rỗng của "Kết quả khám và điều trị", cắt còn tối đa SUMMARY_MAX_LENGTH ký tự và thêm "…" nếu dài hơn.

import { SUMMARY_MAX_LENGTH } from '../config/rules.js';

export function toSummary(resultText: string | null | undefined): string {
  if (!resultText) return '';

  const firstNonEmptyLine = resultText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line.length > 0);

  if (!firstNonEmptyLine) return '';

  const chars = Array.from(firstNonEmptyLine);
  if (chars.length <= SUMMARY_MAX_LENGTH) {
    return firstNonEmptyLine;
  }

  return `${chars.slice(0, SUMMARY_MAX_LENGTH).join('').trimEnd()}…`;
}
