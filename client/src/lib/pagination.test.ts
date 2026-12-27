import { describe, expect, it } from 'vitest';
import { pageWindow } from './pagination';

describe('client/src/lib/pagination.ts · pageWindow', () => {
  it('ít trang thì hiện đủ', () => {
    expect(pageWindow(1, 1)).toEqual([1]);
    expect(pageWindow(3, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('nhiều trang thì rút gọn bằng dấu gap quanh trang hiện tại', () => {
    expect(pageWindow(1, 1850)).toEqual([1, 2, 3, 4, 'gap', 1850]);
    expect(pageWindow(100, 1850)).toEqual([1, 'gap', 99, 100, 101, 'gap', 1850]);
    expect(pageWindow(1850, 1850)).toEqual([1, 'gap', 1847, 1848, 1849, 1850]);
  });

  it('không dùng gap để thay cho đúng một trang', () => {
    // Trang 7 chỉ bị bỏ qua đúng một chỗ nên được hiện thay vì dấu gap.
    expect(pageWindow(5, 8)).toEqual([1, 'gap', 4, 5, 6, 7, 8]);
  });

  it('độ dài dãy không phụ thuộc tổng số trang', () => {
    expect(pageWindow(50_000, 114_910).length).toBeLessThanOrEqual(7);
  });
});
