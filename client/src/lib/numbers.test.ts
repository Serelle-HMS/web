import { describe, expect, it } from 'vitest';
import { formatNumberVN, formatPercentChange, formatPercentShare, formatRate } from './numbers';

describe('client/src/lib/numbers.ts', () => {
  it('ngăn nghìn bằng dấu chấm', () => {
    expect(formatNumberVN(18468)).toBe('18.468');
  });

  it.each([
    [18461, 18468, '99,9%'],
    [2, 12, '16,7%'],
    [42, 18468, '0,2%'],
    [7, 18468, '<0,1%'],
    [1, 3, '33,3%'],
    [5, 5, '100%'],
    [0, 5, '0%'],
  ])('tỷ lệ %d trên %d là %s', (part, total, expected) => {
    expect(formatPercentShare(part, total)).toBe(expected);
  });

  it('không có tổng thì không có tỷ lệ', () => {
    expect(formatPercentShare(0, 0)).toBeNull();
  });

  it.each([
    [2.7, '+2,7%'],
    [-8.5, '−8,5%'],
    [10, '+10,0%'],
    [0, '0,0%'],
  ])('mức thay đổi %d ghi là %s', (value, expected) => {
    expect(formatPercentChange(value)).toBe(expected);
  });

  it('formatRate luôn ghi 1 chữ số thập phân', () => {
    expect(formatRate(50)).toBe('50,0%');
    expect(formatRate(32.6)).toBe('32,6%');
    expect(formatRate(0)).toBe('0,0%');
  });
});
