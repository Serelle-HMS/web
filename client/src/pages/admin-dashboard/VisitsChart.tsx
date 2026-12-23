import { useId } from 'react';
import type { AdminVisitsByMonth } from '../../api/types';
import { smoothPath, type Point } from '../../lib/chart';
import { formatNumberVN } from '../../lib/numbers';

// Hệ tọa độ của khung "Gridless Dual Wave Chart" trong Figma. Bề ngang co giãn theo thẻ: đường vẽ
// kéo theo, còn chữ và chấm đặt theo phần trăm nên không bị méo.
const WIDTH = 388;
const HEIGHT = 168;
const BASE = 136;
const TOP = 32;
const FIRST_X = 16;
const STEP = (373 - FIRST_X) / 11;

const x = (month: number) => FIRST_X + (month - 1) * STEP;
const percentX = (month: number) => `${(x(month) / WIDTH) * 100}%`;

const SERIES = [
  { key: 'completed', label: 'đã khám', color: 'var(--color-admin-slate-mid)' },
  { key: 'cancelled', label: 'đã hủy', color: 'var(--color-admin-chart-2)' },
] as const;

export function VisitsChart({
  data,
  currentMonth,
}: {
  data: AdminVisitsByMonth;
  /** Tháng đang diễn ra nếu là năm nay, null nếu là năm đã qua. */
  currentMonth: number | null;
}) {
  const gradientId = useId();
  // Các tháng chưa tới của năm nay chưa có số liệu nên không vẽ, tránh đường tụt về 0.
  const months = currentMonth ? data.months.slice(0, currentMonth) : data.months;
  const max = Math.max(1, ...months.flatMap((item) => [item.completed, item.cancelled]));
  const y = (value: number) => BASE - (value / max) * (BASE - TOP);
  // Ghi nhãn T1, T3… T9 và riêng tháng đang xem.
  const labels = [1, 3, 5, 7, 9, 11].filter(
    (month) => !currentMonth || (month !== currentMonth && month <= Math.max(9, currentMonth - 2)),
  );
  if (currentMonth) labels.push(currentMonth);

  return (
    <div className="relative shrink-0" style={{ height: HEIGHT }}>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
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
              <stop offset="0" stopColor={series.color} stopOpacity={0.18} />
              <stop offset="1" stopColor={series.color} stopOpacity={0} />
            </linearGradient>
          ))}
          <linearGradient id={`${gradientId}stripe`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f0f2f5" stopOpacity={0} />
            <stop offset="1" stopColor="#ebedf2" stopOpacity={0.45} />
          </linearGradient>
        </defs>
        {data.months.map(({ month }) =>
          month === currentMonth ? (
            <rect
              key={month}
              x={x(month) - 15}
              y={4}
              width={30}
              height={132}
              rx={4}
              className="fill-admin-slate-light"
              fillOpacity={0.12}
            />
          ) : (
            <rect
              key={month}
              x={x(month) - 14}
              y={48}
              width={28}
              height={88}
              rx={4}
              fill={`url(#${gradientId}stripe)`}
            />
          ),
        )}
        {SERIES.map((series) => {
          const points = months.map((item): Point => [x(item.month), y(item[series.key])]);
          const line = smoothPath(points);
          const last = points.at(-1);
          return (
            last && (
              <g key={series.key}>
                <path
                  d={`${line}L${last[0]} ${BASE}L${points[0][0]} ${BASE}Z`}
                  fill={`url(#${gradientId + series.key})`}
                />
                <path
                  d={line}
                  fill="none"
                  stroke={series.color}
                  strokeWidth={2}
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            )
          );
        })}
      </svg>
      <svg className="absolute inset-0 size-full overflow-visible">
        {SERIES.map((series) =>
          months.map((item) => (
            // Chấm chỉ hiện ở tháng đang diễn ra; các tháng khác để trong suốt cho chú giải khi rê.
            <circle
              key={series.key + item.month}
              cx={percentX(item.month)}
              cy={y(item[series.key])}
              r={item.month === currentMonth ? 3 : 7}
              fill={item.month === currentMonth ? 'var(--color-admin-surface)' : 'transparent'}
              stroke={item.month === currentMonth ? series.color : 'none'}
              strokeWidth={2}
            >
              <title>{`Tháng ${item.month}: ${formatNumberVN(item[series.key])} ${series.label}`}</title>
            </circle>
          )),
        )}
        {labels.map((month) => (
          <text
            key={month}
            x={percentX(month)}
            y={158}
            textAnchor="middle"
            className={
              month === currentMonth
                ? 'fill-admin-accent text-[10px] font-semibold'
                : 'fill-admin-text-secondary text-[12px]'
            }
          >
            {`T${month}`}
          </text>
        ))}
      </svg>
    </div>
  );
}
