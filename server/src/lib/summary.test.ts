import { describe, expect, it } from 'vitest';
import { SUMMARY_MAX_LENGTH } from '../config/rules.js';
import { toSummary } from './summary.js';

describe('server/src/lib/summary.ts — toSummary', () => {
  it('trả về chuỗi rỗng khi đầu vào rỗng, null, undefined hoặc chỉ có khoảng trắng', () => {
    expect(toSummary(null)).toBe('');
    expect(toSummary(undefined)).toBe('');
    expect(toSummary('')).toBe('');
    expect(toSummary('   \n\t\r\n   ')).toBe('');
  });

  it('lấy dòng đầu tiên không rỗng, bỏ khoảng trắng thừa và bỏ các dòng sau', () => {
    const input =
      '\n   \r\n   Viêm dạ dày cấp tính do HP   \r\nKê đơn 14 ngày\nTái khám sau 2 tuần';
    expect(toSummary(input)).toBe('Viêm dạ dày cấp tính do HP');
  });

  it('giữ nguyên không thêm dấu … khi dòng đầu tiên dài đúng bằng SUMMARY_MAX_LENGTH', () => {
    const exact = 'a'.repeat(SUMMARY_MAX_LENGTH);
    expect(toSummary(exact)).toBe(exact);
    expect(toSummary(exact).length).toBe(SUMMARY_MAX_LENGTH);
  });

  it('cắt tối đa SUMMARY_MAX_LENGTH ký tự và thêm "…" khi dài hơn', () => {
    const longLine = 'a'.repeat(SUMMARY_MAX_LENGTH + 15);
    const result = toSummary(longLine);
    expect(result).toBe(`${'a'.repeat(SUMMARY_MAX_LENGTH)}…`);
    expect(result.endsWith('…')).toBe(true);
  });

  it('xóa khoảng trắng cuối trước dấu "…" khi vị trí cắt rơi vào khoảng trắng', () => {
    const text = `${'a'.repeat(SUMMARY_MAX_LENGTH - 1)}   phần còn lại rất dài`;
    const result = toSummary(text);
    expect(result).toBe(`${'a'.repeat(SUMMARY_MAX_LENGTH - 1)}…`);
  });

  it('xử lý chính xác chuỗi tiếng Việt có dấu dài hơn 80 ký tự', () => {
    const text =
      'Theo dõi tăng huyết áp nguyên phát độ 1, rối loạn lipid máu hỗn hợp, cần điều chỉnh chế độ ăn và tập luyện hằng ngày';
    const result = toSummary(text);
    expect(result.endsWith('…')).toBe(true);
    expect(Array.from(result).length).toBeLessThanOrEqual(SUMMARY_MAX_LENGTH + 1);
  });
});
