import { describe, expect, it } from 'vitest';
import { arcPath, gaugePoint, niceAxis, smoothPath, type Point } from './chart';

describe('niceAxis', () => {
  it('chọn bước tròn và mốc cuối không nhỏ hơn số lớn nhất', () => {
    expect(niceAxis(330)).toEqual({ max: 400, ticks: [0, 100, 200, 300, 400] });
    expect(niceAxis(915)).toEqual({ max: 1000, ticks: [0, 250, 500, 750, 1000] });
    expect(niceAxis(1201)).toEqual({ max: 1500, ticks: [0, 500, 1000, 1500] });
  });

  it('chỉ dùng mốc nguyên với số nhỏ', () => {
    expect(niceAxis(7)).toEqual({ max: 8, ticks: [0, 2, 4, 6, 8] });
    expect(niceAxis(3)).toEqual({ max: 3, ticks: [0, 1, 2, 3] });
    expect(niceAxis(12).ticks.every(Number.isInteger)).toBe(true);
  });

  it('vẫn có trục khi không có số liệu', () => {
    expect(niceAxis(0)).toEqual({ max: 4, ticks: [0, 1, 2, 3, 4] });
  });
});

describe('smoothPath', () => {
  const numbers = (path: string) => path.match(/-?\d+(\.\d+)?/g)!.map(Number);

  it('đi qua đúng các điểm', () => {
    const path = smoothPath([
      [0, 10],
      [30, 40],
    ]);

    expect(path.startsWith('M0 10C')).toBe(true);
    expect(path.endsWith(' 30 40')).toBe(true);
  });

  it('không vẽ vượt quá khoảng giữa hai điểm liền nhau', () => {
    const points: Point[] = [
      [0, 100],
      [10, 100],
      [20, 20],
      [30, 20],
      [40, 100],
    ];
    const values = numbers(smoothPath(points));
    const ys = values.filter((_, index) => index % 2 === 1);

    expect(Math.min(...ys)).toBeGreaterThanOrEqual(20);
    expect(Math.max(...ys)).toBeLessThanOrEqual(100);
  });

  it('trả chuỗi rỗng khi không có điểm, và chỉ đặt bút khi có một điểm', () => {
    expect(smoothPath([])).toBe('');
    expect(smoothPath([[5, 6]])).toBe('M5 6');
  });
});

describe('đồng hồ nửa vòng', () => {
  it('đặt điểm theo tỷ lệ từ trái sang phải', () => {
    expect(gaugePoint(132, 128, 104, 0)).toEqual([28, 128]);
    expect(gaugePoint(132, 128, 104, 50)).toEqual([132, 24]);
    expect(gaugePoint(132, 128, 104, 100)).toEqual([236, 128]);

    const [x, y] = gaugePoint(132, 128, 104, 32.6);
    expect(x).toBeCloseTo(78, 0);
    expect(y).toBeCloseTo(39, 0);
  });

  it('vẽ cung theo độ tính từ đầu bên trái', () => {
    expect(arcPath(132, 128, 104, 0, 90)).toBe('M28 128A104 104 0 0 1 132 24');
  });
});
