import { describe, expect, it } from 'vitest';
import { percentChange } from './percent.js';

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
