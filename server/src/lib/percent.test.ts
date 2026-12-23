import { describe, expect, it } from 'vitest';
import { percentChange, percentOf } from './percent.js';

describe('lib/percent · thay đổi so với kỳ trước (mục 5.42)', () => {
  it.each([
    [110, 100, 10],
    [18468, 17982, 2.7],
    [99, 100, -1],
    [1, 3, -66.7],
    [7, 7, 0],
  ])('%d so với %d là %d%%', (current, previous, expected) => {
    expect(percentChange(current, previous)).toBe(expected);
  });

  it('kỳ trước bằng 0 thì trả null', () => {
    expect(percentChange(5, 0)).toBeNull();
    expect(percentChange(0, 0)).toBeNull();
  });
});

describe('lib/percent · tỷ lệ phần trăm (mục 5.42)', () => {
  it('làm tròn 1 chữ số thập phân, mẫu số 0 thì bằng 0', () => {
    expect(percentOf(3, 7)).toBe(42.9);
    expect(percentOf(3, 600)).toBe(0.5);
    expect(percentOf(0, 0)).toBe(0);
  });
});
