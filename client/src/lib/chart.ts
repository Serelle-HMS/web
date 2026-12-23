// Tính toán hình học cho các biểu đồ vẽ bằng SVG của cổng quản trị.

export type Point = readonly [x: number, y: number];

export interface Axis {
  max: number;
  ticks: number[];
}

const NICE_STEPS = [1, 2, 2.5, 5, 10];

/** Trục số bắt đầu từ 0, các mốc cách đều là số nguyên tròn, mốc cuối không nhỏ hơn dataMax. */
export function niceAxis(dataMax: number, intervals = 4): Axis {
  if (dataMax <= 0) {
    return { max: intervals, ticks: Array.from({ length: intervals + 1 }, (_, index) => index) };
  }
  const raw = dataMax / intervals;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = Math.max(
    1,
    NICE_STEPS.map((nice) => nice * magnitude).find(
      (candidate) => candidate >= raw && Number.isInteger(candidate),
    ) ?? Math.ceil(raw),
  );
  const count = Math.ceil(dataMax / step);
  return { max: count * step, ticks: Array.from({ length: count + 1 }, (_, i) => i * step) };
}

const round = (value: number) => Math.round(value * 100) / 100;
const pair = ([x, y]: Point) => `${round(x)} ${round(y)}`;

/**
 * Đường cong mượt đi qua các điểm (nội suy bậc ba đơn điệu), không phình quá giá trị của hai điểm
 * liền nhau nên không vẽ ra số âm khi số liệu bằng 0.
 */
export function smoothPath(points: readonly Point[]): string {
  if (points.length === 0) return '';

  const slopes = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]));
  const tangents = points.map((_, i) => {
    const before = slopes[i - 1] ?? slopes[i] ?? 0;
    const after = slopes[i] ?? before;
    // Đỉnh, đáy và đoạn đi ngang giữ tiếp tuyến nằm ngang.
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  });

  return points.slice(1).reduce(
    (path, end, i) => {
      const start = points[i];
      const third = (end[0] - start[0]) / 3;
      const first: Point = [start[0] + third, start[1] + tangents[i] * third];
      const second: Point = [end[0] - third, end[1] - tangents[i + 1] * third];
      return `${path}C${pair(first)} ${pair(second)} ${pair(end)}`;
    },
    `M${pair(points[0])}`,
  );
}

/** Điểm trên đồng hồ nửa vòng: 0% ở đầu trái, 100% ở đầu phải. */
export function gaugePoint(cx: number, cy: number, radius: number, percent: number): Point {
  const angle = (percent / 100) * Math.PI;
  return [round(cx - radius * Math.cos(angle)), round(cy - radius * Math.sin(angle))];
}

/** Cung tròn từ góc from đến góc to (độ, tính từ đầu bên trái, đi theo chiều kim đồng hồ). */
export function arcPath(cx: number, cy: number, radius: number, from: number, to: number): string {
  const start = gaugePoint(cx, cy, radius, from / 1.8);
  const end = gaugePoint(cx, cy, radius, to / 1.8);
  return `M${pair(start)}A${radius} ${radius} 0 0 1 ${pair(end)}`;
}
