import { arcPath, gaugePoint } from '../../lib/chart';
import { formatRate } from '../../lib/numbers';

// Kích thước theo khung "Graduated Semi-Circle Gauge" trong Figma (264 × 150).
const CENTER_X = 132;
const CENTER_Y = 128;
const RADIUS = 104;
/** Năm đoạn cung, tính bằng độ từ đầu bên trái. */
const SEGMENTS = [
  [4, 34],
  [42, 72],
  [80, 110],
  [118, 148],
  [156, 176],
] as const;

export function ReturnRateGauge({ rate }: { rate: number }) {
  const percent = Math.min(Math.max(rate, 0), 100);
  const angle = percent * 1.8;
  const [knobX, knobY] = gaugePoint(CENTER_X, CENTER_Y, RADIUS, percent);
  const arc = (from: number, to: number) => arcPath(CENTER_X, CENTER_Y, RADIUS, from, to);

  return (
    <div className="relative h-[150px] w-[264px] shrink-0">
      <svg width={264} height={150} viewBox="0 0 264 150" aria-hidden="true" fill="none">
        {SEGMENTS.map(([from, to]) => (
          <path
            key={from}
            d={arc(from, to)}
            className="stroke-admin-slate-track"
            strokeWidth={13}
            strokeLinecap="round"
          />
        ))}
        {SEGMENTS.filter(([from]) => from < angle).map(([from, to]) => (
          <path
            key={from}
            d={arc(from, Math.min(to, angle))}
            // Đoạn đã đầy màu đậm, đoạn đang chứa núm màu nhạt hơn như trong Figma.
            className={to < angle ? 'stroke-admin-accent' : 'stroke-admin-slate-light'}
            strokeWidth={13}
            strokeLinecap="round"
          />
        ))}
        <path
          d={arcPath(CENTER_X, CENTER_Y, 84.5, 6, 174)}
          className="stroke-admin-border-strong"
          strokeDasharray="4 4"
        />
        <circle
          data-testid="gauge-knob"
          cx={knobX}
          cy={knobY}
          r={7.5}
          className="fill-admin-surface stroke-admin-accent"
          strokeWidth={3}
        />
      </svg>
      <p className="absolute inset-x-0 top-[94px] text-center text-admin-number">
        {formatRate(rate)}
      </p>
    </div>
  );
}
