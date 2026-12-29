import { useEffect, useId, useRef, useState } from 'react';
import type { AdminAgeGroupKey, AdminAgeGroupStat, AdminSpecialtyVisitStat } from '../api/types';
import { formatDecimalVN } from './AdminCharts';

/* Biểu đồ của trang Tổng quan Admin, vẽ theo khung Figma "A1 · Tổng quan" (814:577). */

const COLOR = {
  accent: '#1e293b',
  slateLight: '#64748b',
  track: '#e2e8f0',
  border: '#ecece8',
  textSecondary: '#575752',
  crimson: '#e11d48',
  amber: '#fbbf24',
};

/** Đo bề rộng thật của khung để vẽ SVG đúng pixel, chữ không bị co giãn. */
function useElementWidth<T extends HTMLElement>(fallback: number) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      if (el.clientWidth > 0) setWidth(el.clientWidth);
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Số có dấu kiểu Việt: "+5,1%" hoặc "−10,0%". */
function formatSignedPercent(value: number): string {
  return `${value >= 0 ? '+' : '−'}${formatDecimalVN(Math.abs(value))}%`;
}

/** Nhãn xu hướng "+12,4% ▲" / "−8,5% ▼" (Figma: Pill · trend). */
export function TrendPill({ value, compact = false }: { value: number | null; compact?: boolean }) {
  if (value === null || Number.isNaN(value)) return null;
  const up = value >= 0;
  return (
    <span className="adm-ov-pill" data-dir={up ? 'up' : 'down'} data-compact={compact || undefined}>
      {formatSignedPercent(value)}
      <span className="adm-ov-pill__arrow" aria-hidden="true">
        {up ? '▲' : '▼'}
      </span>
    </span>
  );
}

function niceStep(raw: number): number {
  if (raw <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(raw));
  const unit = raw / power;
  const nice = unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 2.5 ? 2.5 : unit <= 5 ? 5 : 10;
  return nice * power;
}

/** Trục 0 → max chia 4 khoảng tròn số (vd 0–400, 0–1.000). */
function niceAxis(maxValue: number, intervals = 4) {
  const step = niceStep(Math.max(1, maxValue) / intervals);
  return {
    max: step * intervals,
    ticks: Array.from({ length: intervals + 1 }, (_, i) => i * step),
  };
}

interface Pt {
  x: number;
  y: number;
}

/** Đường cong mượt không vượt đỉnh (monotone, các điểm cách đều). */
function smoothPath(pts: Pt[]): string {
  if (pts.length === 0) return '';
  if (pts.length < 3) return pts.map((p, i) => `${i ? 'L' : 'M'} ${p.x} ${p.y}`).join(' ');
  const slopes = pts.slice(1).map((p, i) => (p.y - pts[i].y) / (p.x - pts[i].x));
  const tangents = pts.map((_, i) => {
    if (i === 0) return slopes[0];
    if (i === pts.length - 1) return slopes[slopes.length - 1];
    const a = slopes[i - 1];
    const b = slopes[i];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const dx = (pts[i + 1].x - pts[i].x) / 3;
    d += ` C ${pts[i].x + dx} ${pts[i].y + tangents[i] * dx}, ${pts[i + 1].x - dx} ${
      pts[i + 1].y - tangents[i + 1] * dx
    }, ${pts[i + 1].x} ${pts[i + 1].y}`;
  }
  return d;
}

function linePath(pts: Pt[]): string {
  return pts.map((p, i) => `${i ? 'L' : 'M'} ${p.x} ${p.y}`).join(' ');
}

function closeArea(path: string, pts: Pt[], baseY: number): string {
  if (pts.length === 0) return '';
  return `${path} L ${pts[pts.length - 1].x} ${baseY} L ${pts[0].x} ${baseY} Z`;
}

/* ------------------------------------------------------------------------ */
/* Tỷ lệ tái khám: nửa vòng chia 5 đoạn, vòng chấm bên trong, núm ở vị trí tỷ lệ */

const GAUGE = { w: 264, h: 150, cx: 132, cy: 124, r: 100, innerR: 84, stroke: 12 };
const GAUGE_SEGMENTS = 5;
const GAUGE_GAP_DEG = 8;

function gaugePoint(progressDeg: number, r: number): Pt {
  const angle = Math.PI - (progressDeg * Math.PI) / 180;
  return { x: GAUGE.cx + r * Math.cos(angle), y: GAUGE.cy - r * Math.sin(angle) };
}

function gaugeArc(fromDeg: number, toDeg: number, r: number): string {
  const a = gaugePoint(fromDeg, r);
  const b = gaugePoint(toDeg, r);
  const large = toDeg - fromDeg > 180 ? 1 : 0;
  return `M ${a.x} ${a.y} A ${r} ${r} 0 ${large} 1 ${b.x} ${b.y}`;
}

export function ReturnRateGauge({ rate, label }: { rate: number; label: string }) {
  const gradId = useId();
  const clamped = Math.max(0, Math.min(100, rate));
  const valueDeg = (clamped / 100) * 180;
  const span = 180 / GAUGE_SEGMENTS;
  const knob = gaugePoint(Math.max(4, Math.min(176, valueDeg)), GAUGE.r);

  return (
    <div className="adm-ov-gauge">
      <svg
        width={GAUGE.w}
        height={GAUGE.h}
        viewBox={`0 0 ${GAUGE.w} ${GAUGE.h}`}
        role="img"
        aria-label={label}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor={COLOR.accent} />
            <stop offset="100%" stopColor={COLOR.slateLight} />
          </linearGradient>
        </defs>
        {Array.from({ length: GAUGE_SEGMENTS }, (_, i) => {
          const from = i * span + GAUGE_GAP_DEG / 2;
          const to = (i + 1) * span - GAUGE_GAP_DEG / 2;
          const filledTo = Math.min(to, valueDeg);
          return (
            <g key={i}>
              <path
                d={gaugeArc(from, to, GAUGE.r)}
                fill="none"
                stroke={COLOR.track}
                strokeWidth={GAUGE.stroke}
                strokeLinecap="round"
              />
              {filledTo > from && (
                <path
                  d={gaugeArc(from, filledTo, GAUGE.r)}
                  fill="none"
                  stroke={`url(#${gradId})`}
                  strokeWidth={GAUGE.stroke}
                  strokeLinecap="round"
                />
              )}
            </g>
          );
        })}
        <path
          d={gaugeArc(0, 180, GAUGE.innerR)}
          fill="none"
          stroke={COLOR.track}
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray="0 6"
        />
        <circle
          cx={knob.x}
          cy={knob.y}
          r="7.5"
          fill="#ffffff"
          stroke={COLOR.accent}
          strokeWidth="3"
        />
      </svg>
      <span className="adm-ov-gauge__value tabular-nums">{formatDecimalVN(rate)}%</span>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Lượt khám theo tháng: hai đường cong có vùng tô, cột mờ, cột nổi tháng hiện tại */

export interface VisitsMonthPoint {
  month: number;
  completed: number;
  cancelled: number;
}

export function VisitsWaveChart({
  months,
  highlightMonth,
}: {
  months: VisitsMonthPoint[];
  highlightMonth: number | null;
}) {
  const ids = useId();
  const [ref, width] = useElementWidth<HTMLDivElement>(390);
  const h = 148;
  const top = 26;
  const base = 120;
  const left = 16;
  const right = width - 17;
  const n = months.length;
  const step = n > 1 ? (right - left) / (n - 1) : 0;
  const maxVal = Math.max(1, ...months.flatMap((m) => [m.completed, m.cancelled]));
  const x = (i: number) => (n > 1 ? left + i * step : (left + right) / 2);
  const y = (v: number) => base - (v / maxVal) * (base - top);
  const done = months.map((m, i) => ({ x: x(i), y: y(m.completed) }));
  const cancelled = months.map((m, i) => ({ x: x(i), y: y(m.cancelled) }));
  const donePath = smoothPath(done);
  const cancelledPath = smoothPath(cancelled);
  const hlIdx = months.findIndex((m) => m.month === highlightMonth);
  const colW = Math.max(8, step * 0.8);

  const showLabel = (i: number) => {
    if (i === hlIdx) return true;
    if (hlIdx >= 0 && Math.abs(i - hlIdx) === 1) return false;
    return months[i].month % 2 === 1;
  };

  return (
    <div ref={ref} className="adm-ov-chart">
      <svg width={width} height={h} role="img" aria-label="Lượt khám đã khám và đã hủy theo tháng">
        <defs>
          <linearGradient id={`${ids}-col`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f0f2f5" stopOpacity="0" />
            <stop offset="100%" stopColor="#ebedf2" stopOpacity="0.45" />
          </linearGradient>
          <linearGradient id={`${ids}-hl`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={COLOR.slateLight} stopOpacity="0.16" />
            <stop offset="100%" stopColor={COLOR.slateLight} stopOpacity="0.03" />
          </linearGradient>
          <linearGradient id={`${ids}-done`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={COLOR.slateLight} stopOpacity="0.22" />
            <stop offset="100%" stopColor={COLOR.slateLight} stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id={`${ids}-cancel`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={COLOR.crimson} stopOpacity="0.14" />
            <stop offset="100%" stopColor={COLOR.crimson} stopOpacity="0" />
          </linearGradient>
        </defs>

        {months.map((m, i) =>
          i === hlIdx ? (
            <rect
              key={`col-${m.month}`}
              x={x(i) - Math.max(10, step * 0.46)}
              y={4}
              width={Math.max(20, step * 0.92)}
              height={base - 4}
              rx="4"
              fill={`url(#${ids}-hl)`}
            />
          ) : (
            <rect
              key={`col-${m.month}`}
              x={x(i) - colW / 2}
              y={42}
              width={colW}
              height={base - 42}
              rx="4"
              fill={`url(#${ids}-col)`}
            />
          ),
        )}

        <path d={closeArea(donePath, done, base)} fill={`url(#${ids}-done)`} />
        <path d={closeArea(cancelledPath, cancelled, base)} fill={`url(#${ids}-cancel)`} />
        <path
          d={donePath}
          fill="none"
          stroke={COLOR.accent}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d={cancelledPath}
          fill="none"
          stroke={COLOR.crimson}
          strokeWidth="2"
          strokeLinecap="round"
        />

        {hlIdx >= 0 && (
          <>
            <circle
              cx={done[hlIdx].x}
              cy={done[hlIdx].y}
              r="3.5"
              fill="#ffffff"
              stroke={COLOR.accent}
              strokeWidth="1.5"
            />
            <circle
              cx={cancelled[hlIdx].x}
              cy={cancelled[hlIdx].y}
              r="3.5"
              fill="#ffffff"
              stroke={COLOR.crimson}
              strokeWidth="1.5"
            />
          </>
        )}

        {months.map((m, i) => (
          <g key={`lbl-${m.month}`}>
            <rect
              x={x(i) - step / 2}
              y={0}
              width={Math.max(step, 12)}
              height={h}
              fill="transparent"
            >
              <title>{`T${m.month}: ${m.completed.toLocaleString('vi-VN')} đã khám, ${m.cancelled.toLocaleString('vi-VN')} đã hủy`}</title>
            </rect>
            {showLabel(i) && (
              <text
                x={x(i)}
                y={140}
                textAnchor="middle"
                fontSize={i === hlIdx ? 10 : 12}
                fontWeight={i === hlIdx ? 600 : 400}
                fill={i === hlIdx ? COLOR.accent : COLOR.textSecondary}
              >
                T{m.month}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Lượt khám theo chuyên khoa: thanh ngang, lịch đặt (vàng) phía sau, đã khám phía trước */

export function SpecialtyVisitBars({ items }: { items: AdminSpecialtyVisitStat[] }) {
  const axis = niceAxis(Math.max(...items.map((i) => Math.max(i.booked, i.completed)), 1));
  const pct = (v: number) => `${Math.min(100, (v / axis.max) * 100)}%`;
  const gridH = items.length * 28;

  return (
    <div className="adm-ov-spec" style={{ height: gridH + 26 }}>
      <div className="adm-ov-spec__plot" style={{ height: gridH }} aria-hidden="true">
        {axis.ticks.map((t) => (
          <span key={t} className="adm-ov-spec__grid" style={{ left: pct(t) }}>
            <span className="adm-ov-spec__tick tabular-nums" style={{ top: gridH + 8 }}>
              {t.toLocaleString('vi-VN')}
            </span>
          </span>
        ))}
      </div>
      <ul className="adm-ov-spec__rows">
        {items.map((item) => (
          <li
            key={item.specialtyId}
            className="adm-ov-spec__row"
            title={`${item.name}: ${item.completed.toLocaleString('vi-VN')} đã khám / ${item.booked.toLocaleString('vi-VN')} lịch đặt`}
          >
            <span className="adm-ov-spec__name">{item.name}</span>
            <span className="adm-ov-spec__track">
              <span
                className="adm-ov-spec__bar adm-ov-spec__bar--booked"
                style={{ width: pct(item.booked) }}
              />
              <span
                className="adm-ov-spec__bar adm-ov-spec__bar--done"
                style={{ width: pct(item.completed) }}
              />
              <span className="sr-only">
                {item.completed} đã khám trên {item.booked} lịch đặt
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Bệnh nhân theo tuần: hai đường gấp khúc có chấm và vùng tô, lưới ngang dọc */

export interface WeeklyPoint {
  label: string;
  title: string;
  newVisits: number;
  returnVisits: number;
}

export function WeeklyPatientsChart({ points }: { points: WeeklyPoint[] }) {
  const ids = useId();
  const [ref, width] = useElementWidth<HTMLDivElement>(332);
  const h = 136;
  const top = 8;
  const base = 106;
  const gridLeft = 39;
  const gridRight = width - 8;
  const left = 54;
  const right = width - 22;
  const n = points.length;
  const axis = niceAxis(Math.max(...points.flatMap((p) => [p.newVisits, p.returnVisits]), 1));
  const x = (i: number) => (n > 1 ? left + (i * (right - left)) / (n - 1) : (left + right) / 2);
  const y = (v: number) => base - (v / axis.max) * (base - top);
  const fresh = points.map((p, i) => ({ x: x(i), y: y(p.newVisits) }));
  const back = points.map((p, i) => ({ x: x(i), y: y(p.returnVisits) }));
  const freshPath = linePath(fresh);
  const backPath = linePath(back);
  // Nhãn "Tuần N" cần khoảng 48 px; hẹp hơn thì chỉ ghi tuần lẻ.
  const everyOther = n > 1 && (right - left) / (n - 1) < 48;

  return (
    <div ref={ref} className="adm-ov-chart">
      <svg width={width} height={h} role="img" aria-label="Bệnh nhân mới và tái khám theo tuần">
        <defs>
          <linearGradient id={`${ids}-new`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={COLOR.slateLight} stopOpacity="0.24" />
            <stop offset="100%" stopColor={COLOR.slateLight} stopOpacity="0.04" />
          </linearGradient>
          <linearGradient id={`${ids}-back`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={COLOR.crimson} stopOpacity="0.16" />
            <stop offset="100%" stopColor={COLOR.crimson} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {axis.ticks.map((t) => {
          const ty = y(t);
          return (
            <g key={`h-${t}`}>
              <line x1={gridLeft} x2={gridRight} y1={ty} y2={ty} stroke={COLOR.border} />
              <text x={34} y={ty + 4} textAnchor="end" fontSize="12" fill={COLOR.textSecondary}>
                {t.toLocaleString('vi-VN')}
              </text>
            </g>
          );
        })}
        {points.map((p, i) => (
          <line key={`v-${p.title}`} x1={x(i)} x2={x(i)} y1={top} y2={base} stroke={COLOR.border} />
        ))}

        <path d={closeArea(freshPath, fresh, base)} fill={`url(#${ids}-new)`} />
        <path d={closeArea(backPath, back, base)} fill={`url(#${ids}-back)`} />
        <path d={freshPath} fill="none" stroke={COLOR.accent} strokeWidth="1.75" />
        <path d={backPath} fill="none" stroke={COLOR.crimson} strokeWidth="1.75" />

        {points.map((p, i) => (
          <g key={`pt-${p.title}`}>
            <circle cx={fresh[i].x} cy={fresh[i].y} r="2.5" fill={COLOR.accent} />
            <circle cx={back[i].x} cy={back[i].y} r="2.5" fill={COLOR.crimson} />
            {(!everyOther || i % 2 === 0) && (
              <text x={x(i)} y={126} textAnchor="middle" fontSize="12" fill={COLOR.textSecondary}>
                {p.label}
              </text>
            )}
            <rect x={x(i) - 16} y={0} width={32} height={h} fill="transparent">
              <title>{`${p.title}: ${p.newVisits.toLocaleString('vi-VN')} mới, ${p.returnVisits.toLocaleString('vi-VN')} tái khám`}</title>
            </rect>
          </g>
        ))}
      </svg>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Bệnh nhân theo nhóm tuổi: một thanh liền nhiều đoạn, chú thích hai cột */

const AGE_META: Record<AdminAgeGroupKey, { label: string; color: string }> = {
  OVER_60: { label: 'Trên 60', color: '#0f172a' },
  '45_60': { label: '45–60', color: '#334155' },
  '30_45': { label: '30–45', color: '#64748b' },
  '18_30': { label: '18–30', color: '#94a3b8' },
  UNDER_18: { label: 'Dưới 18', color: '#cbd5e1' },
};

const AGE_ORDER: AdminAgeGroupKey[] = ['OVER_60', '45_60', '30_45', '18_30', 'UNDER_18'];
const AGE_COLUMNS: AdminAgeGroupKey[][] = [
  ['OVER_60', '45_60', '30_45'],
  ['18_30', 'UNDER_18'],
];

export function AgeGroupsBar({ groups }: { groups: AdminAgeGroupStat[] }) {
  const byKey = new Map(groups.map((g) => [g.group, g]));
  return (
    <>
      <div className="adm-ov-age-bar" role="img" aria-label="Phân bố bệnh nhân theo nhóm tuổi">
        {AGE_ORDER.map((key) => {
          const g = byKey.get(key);
          if (!g || g.percent <= 0) return null;
          return (
            <span
              key={key}
              title={`${AGE_META[key].label}: ${formatDecimalVN(g.percent)}% (${g.count.toLocaleString('vi-VN')} người)`}
              style={{ width: `${g.percent}%`, background: AGE_META[key].color }}
            />
          );
        })}
      </div>
      <div className="adm-ov-age-legend">
        {AGE_COLUMNS.map((col) => (
          <ul key={col[0]} className="adm-ov-age-legend__col">
            {col.map((key) => {
              const g = byKey.get(key);
              if (!g) return null;
              return (
                <li key={key} className="adm-ov-age-legend__row">
                  <span className="adm-ov-age-legend__label">
                    <i style={{ background: AGE_META[key].color }} aria-hidden="true" />
                    {AGE_META[key].label}
                  </span>
                  <span className="adm-ov-age-legend__value tabular-nums">
                    {g.change !== null && (
                      <b data-dir={g.change >= 0 ? 'up' : 'down'}>
                        {formatSignedPercent(g.change)}
                      </b>
                    )}
                    <span>· {g.count.toLocaleString('vi-VN')}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        ))}
      </div>
    </>
  );
}
