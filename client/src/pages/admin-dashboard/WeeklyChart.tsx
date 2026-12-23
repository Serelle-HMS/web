import { useId } from 'react';
import type { AdminWeeklyPatients } from '../../api/types';
import { niceAxis, type Point } from '../../lib/chart';
import { formatNumberVN } from '../../lib/numbers';
import { formatShortDateVN } from '../../lib/time';

// Theo khung "Weekly Polygon Chart" trong Figma: vùng vẽ từ y = 8 (mốc cao nhất) đến y = 116 (mốc 0).
const HEIGHT = 148;
const TOP = 8;
const BASE = 116;

const SERIES = [
  { key: 'newVisits', label: 'lượt mới', color: 'var(--color-admin-slate-mid)' },
  { key: 'returnVisits', label: 'lượt tái khám', color: 'var(--color-admin-chart-2)' },
] as const;

export function WeeklyChart({ weeks }: { weeks: AdminWeeklyPatients[] }) {
  const gradientId = useId();
  const axis = niceAxis(
    Math.max(0, ...weeks.flatMap((week) => [week.newVisits, week.returnVisits])),
  );
  const y = (value: number) => BASE - (value / axis.max) * (BASE - TOP);
  // Tuần đầu và tuần cuối cách mép 5% bề ngang.
  const x = (index: number) => 5 + (weeks.length > 1 ? (index * 90) / (weeks.length - 1) : 45);
  // Quá 6 tuần thì ghi nhãn cách một tuần, luôn giữ tuần mới nhất.
  const showLabel = (index: number) => weeks.length <= 6 || (weeks.length - 1 - index) % 2 === 0;

  return (
    <div className="flex shrink-0 gap-[5px]" style={{ height: HEIGHT }}>
      <div className="relative w-[34px] shrink-0 text-right text-[12px] leading-4 text-admin-text-secondary">
        {axis.ticks.map((tick) => (
          <span key={tick} className="absolute right-0" style={{ top: y(tick) - 8 }}>
            {formatNumberVN(tick)}
          </span>
        ))}
      </div>
      <div className="relative min-w-0 flex-1">
        <svg
          viewBox={`0 0 100 ${HEIGHT}`}
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 size-full"
        >
          <defs>
            {SERIES.map((series) => (
              <linearGradient
                key={series.key}
                id={gradientId + series.key}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0" stopColor={series.color} stopOpacity={0.2} />
                <stop offset="1" stopColor={series.color} stopOpacity={0.02} />
              </linearGradient>
            ))}
          </defs>
          {axis.ticks.map((tick) => (
            <line
              key={tick}
              x1={0}
              x2={100}
              y1={y(tick)}
              y2={y(tick)}
              className="stroke-admin-border-soft"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {weeks.map((week, index) => (
            <line
              key={week.weekStart}
              x1={x(index)}
              x2={x(index)}
              y1={TOP}
              y2={BASE}
              className="stroke-admin-border-soft"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {SERIES.map((series) => {
            const points = weeks.map((week, index): Point => [x(index), y(week[series.key])]);
            const line = points.map(([px, py], i) => `${i ? 'L' : 'M'}${px} ${py}`).join('');
            return (
              points.length > 0 && (
                <g key={series.key}>
                  <path
                    d={`${line}L${points.at(-1)![0]} ${BASE}L${points[0][0]} ${BASE}Z`}
                    fill={`url(#${gradientId + series.key})`}
                  />
                  <path
                    d={line}
                    fill="none"
                    stroke={series.color}
                    strokeWidth={1.5}
                    strokeDasharray="2 3"
                    vectorEffect="non-scaling-stroke"
                  />
                </g>
              )
            );
          })}
        </svg>
        <svg className="absolute inset-0 size-full overflow-visible">
          {SERIES.map((series) =>
            weeks.map((week, index) => (
              <circle
                key={series.key + week.weekStart}
                cx={`${x(index)}%`}
                cy={y(week[series.key])}
                r={2.5}
                fill={series.color}
              >
                <title>
                  {`Tuần ${index + 1} (từ ${formatShortDateVN(week.weekStart)}): ${formatNumberVN(week[series.key])} ${series.label}`}
                </title>
              </circle>
            )),
          )}
          {weeks.map(
            (week, index) =>
              showLabel(index) && (
                <text
                  key={week.weekStart}
                  x={`${x(index)}%`}
                  y={136}
                  textAnchor="middle"
                  className="fill-admin-text-secondary text-[12px]"
                >
                  {`Tuần ${index + 1}`}
                </text>
              ),
          )}
        </svg>
      </div>
    </div>
  );
}
