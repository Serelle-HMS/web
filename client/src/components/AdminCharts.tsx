import { ChevronLeft, ChevronRight, TrendingDown, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import type { AdminAgeGroupKey, AdminAgeGroupStat, AdminSpecialtyVisitStat } from '../api/types';
import { pageWindow } from '../lib/pagination';

export function formatDecimalVN(val: number): string {
  return val.toFixed(1).replace('.', ',');
}

export function TrendChip({ value }: { value: number | null }) {
  if (value === null || Number.isNaN(value)) return null;
  const up = value >= 0;
  return (
    <span className="adm-trend" data-dir={up ? 'up' : 'down'}>
      {up ? (
        <TrendingUp size={12} strokeWidth={2.2} aria-hidden="true" />
      ) : (
        <TrendingDown size={12} strokeWidth={2.2} aria-hidden="true" />
      )}
      {up ? '+' : ''}
      {formatDecimalVN(value)}%
    </span>
  );
}

export function SemiGaugeChart({ rate, label }: { rate: number; label: string }) {
  const clamped = Math.max(0, Math.min(100, rate));
  const radius = 64;
  const circumference = Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="adm-gauge">
      <svg viewBox="0 0 164 96" className="adm-gauge__svg" role="img" aria-label={label}>
        <path
          d="M 18 82 A 64 64 0 0 1 146 82"
          fill="none"
          stroke="#e2ecef"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M 18 82 A 64 64 0 0 1 146 82"
          fill="none"
          stroke="#007889"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
        />
      </svg>
      <div className="adm-gauge__val tabular-nums">{formatDecimalVN(rate)}%</div>
    </div>
  );
}

export interface LineSeriesPoint {
  label: string;
  primary: number;
  secondary: number;
  highlight?: boolean;
}

export function DualLineChart({
  points,
  primaryLabel,
  secondaryLabel,
  primaryColor = '#007889',
  secondaryColor = '#d92d20',
}: {
  points: LineSeriesPoint[];
  primaryLabel: string;
  secondaryLabel: string;
  primaryColor?: string;
  secondaryColor?: string;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const w = 540;
  const h = 190;
  const padL = 36;
  const padR = 14;
  const padT = 16;
  const padB = 28;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;

  const maxVal = Math.max(10, ...points.flatMap((p) => [p.primary, p.secondary]));
  const niceMax = Math.ceil(maxVal / 5) * 5;

  const coords = points.map((p, idx) => {
    const x = points.length <= 1 ? padL + innerW / 2 : padL + (idx / (points.length - 1)) * innerW;
    const y1 = padT + innerH - (p.primary / niceMax) * innerH;
    const y2 = padT + innerH - (p.secondary / niceMax) * innerH;
    return { x, y1, y2, point: p };
  });

  const primaryPath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y1}`).join(' ');
  const secondaryPath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y2}`).join(' ');
  const ticks = [0, 0.5, 1];
  const hovered = hoverIdx !== null ? coords[hoverIdx] : null;

  return (
    <div className="adm-chart-wrap">
      <div className="adm-chart-legend">
        <span>
          <i style={{ background: primaryColor }} />
          {primaryLabel}
        </span>
        <span>
          <i style={{ background: secondaryColor }} />
          {secondaryLabel}
        </span>
        {hovered && (
          <span className="ml-auto font-semibold text-brand-ink tabular-nums">
            {hovered.point.label}: {hovered.point.primary.toLocaleString('vi-VN')} /{' '}
            {hovered.point.secondary.toLocaleString('vi-VN')}
          </span>
        )}
      </div>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="adm-line-svg"
        onMouseLeave={() => setHoverIdx(null)}
      >
        {ticks.map((t) => {
          const y = padT + innerH * (1 - t);
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#e7eff2" strokeDasharray="3 3" />
              <text x={padL - 6} y={y + 4} textAnchor="end" fontSize="10.5" fill="#73878e">
                {Math.round(niceMax * t).toLocaleString('vi-VN')}
              </text>
            </g>
          );
        })}

        {coords.map((c, idx) =>
          c.point.highlight ? (
            <rect
              key={`hl-${idx}`}
              x={c.x - 14}
              y={padT}
              width="28"
              height={innerH}
              rx="6"
              fill="#e9f5f7"
            />
          ) : null,
        )}

        <path d={secondaryPath} fill="none" stroke={secondaryColor} strokeWidth="2.2" />
        <path d={primaryPath} fill="none" stroke={primaryColor} strokeWidth="2.4" />

        {coords.map((c, idx) => (
          <g key={c.point.label} className="cursor-pointer" onMouseEnter={() => setHoverIdx(idx)}>
            <rect
              x={c.x - Math.max(12, innerW / points.length / 2)}
              y={padT}
              width={Math.max(24, innerW / points.length)}
              height={innerH + padB}
              fill="transparent"
            />
            <circle
              cx={c.x}
              cy={c.y1}
              r={hoverIdx === idx ? 5 : 3.2}
              fill={primaryColor}
              stroke="#ffffff"
              strokeWidth="1.5"
            />
            <circle
              cx={c.x}
              cy={c.y2}
              r={hoverIdx === idx ? 4.5 : 2.8}
              fill={secondaryColor}
              stroke="#ffffff"
              strokeWidth="1.5"
            />
            <text
              x={c.x}
              y={h - 6}
              textAnchor="middle"
              fontSize="10.5"
              fontWeight={c.point.highlight || hoverIdx === idx ? 700 : 500}
              fill={c.point.highlight ? '#07556b' : '#647980'}
            >
              {c.point.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export function SpecialtyHorizontalBars({ items }: { items: AdminSpecialtyVisitStat[] }) {
  const maxVal = Math.max(10, ...items.map((i) => i.booked));
  return (
    <div className="grid gap-2.5">
      <div className="adm-chart-legend">
        <span>
          <i style={{ background: '#8ecad2' }} />
          Lịch đặt
        </span>
        <span>
          <i style={{ background: '#007889' }} />
          Đã khám
        </span>
      </div>
      {items.map((item) => {
        const bookedPct = (item.booked / maxVal) * 100;
        const completedPct = (item.completed / maxVal) * 100;
        return (
          <div key={item.specialtyId} className="grid gap-1">
            <div className="flex items-center justify-between text-[13px]">
              <span className="font-medium text-ink">{item.name}</span>
              <span className="text-[12px] text-ink-secondary tabular-nums">
                <strong className="text-brand-ink">{item.completed}</strong> / {item.booked} lượt
              </span>
            </div>
            <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-[#edf3f5]">
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-[#9ad0d7]"
                style={{ width: `${bookedPct}%` }}
              />
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-[#007889]"
                style={{ width: `${completedPct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

const AGE_META: Record<AdminAgeGroupKey, { label: string; color: string }> = {
  OVER_60: { label: 'Trên 60', color: '#07556b' },
  '45_60': { label: '45 – 60', color: '#007889' },
  '30_45': { label: '30 – 45', color: '#2b95a3' },
  '18_30': { label: '18 – 30', color: '#6cbcc6' },
  UNDER_18: { label: 'Dưới 18', color: '#b8dfe4' },
};

export function AgeGroupsStackedBar({ groups }: { groups: AdminAgeGroupStat[] }) {
  return (
    <div className="grid gap-3.5">
      <div
        className="flex h-3.5 w-full overflow-hidden rounded-full bg-[#edf3f5]"
        role="img"
        aria-label="Phân bố độ tuổi người bệnh"
      >
        {groups.map((g) => (
          <div
            key={g.group}
            title={`${AGE_META[g.group].label}: ${g.percent}% (${g.count.toLocaleString('vi-VN')} người)`}
            style={{
              width: `${g.percent}%`,
              background: AGE_META[g.group].color,
            }}
          />
        ))}
      </div>
      <div className="grid gap-2">
        {groups.map((g) => (
          <div
            key={g.group}
            className="flex items-center justify-between gap-2 text-[13px] tabular-nums"
          >
            <span className="inline-flex items-center gap-2 font-medium text-ink">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ background: AGE_META[g.group].color }}
              />
              {AGE_META[g.group].label}
            </span>
            <div className="flex items-center gap-3">
              <span className="text-ink-secondary">
                {g.count.toLocaleString('vi-VN')} ({formatDecimalVN(g.percent)}%)
              </span>
              <TrendChip value={g.change} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminPagination({
  page,
  pageSize,
  total,
  onChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onChange: (nextPage: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (total <= 0) return null;
  const fromIdx = (page - 1) * pageSize + 1;
  const toIdx = Math.min(total, page * pageSize);

  return (
    <div className="adm-pager">
      <span className="tabular-nums">
        Hiển thị <strong>{fromIdx}</strong>–<strong>{toIdx}</strong> trên tổng{' '}
        <strong>{total}</strong> dòng
      </span>
      {totalPages > 1 && (
        <div className="adm-pager__btns" role="navigation" aria-label="Phân trang">
          <button
            type="button"
            className="adm-pager__page inline-flex items-center justify-center"
            disabled={page <= 1}
            aria-label="Trang trước"
            onClick={() => onChange(page - 1)}
          >
            <ChevronLeft size={15} aria-hidden="true" />
          </button>
          {pageWindow(page, totalPages).map((p, idx) =>
            p === 'gap' ? (
              <span key={`gap-${idx}`} className="adm-pager__gap" aria-hidden="true">
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                className="adm-pager__page"
                aria-label={`Trang ${p}`}
                aria-current={p === page ? 'page' : undefined}
                onClick={() => onChange(p)}
              >
                {p}
              </button>
            ),
          )}
          <button
            type="button"
            className="adm-pager__page inline-flex items-center justify-center"
            disabled={page >= totalPages}
            aria-label="Trang sau"
            onClick={() => onChange(page + 1)}
          >
            <ChevronRight size={15} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
