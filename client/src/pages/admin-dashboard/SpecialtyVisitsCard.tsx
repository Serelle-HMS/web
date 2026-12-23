import { useId, useState } from 'react';
import type { AdminRecentPeriod, AdminSpecialtyVisits } from '../../api/types';
import { useVisitsBySpecialty } from '../../api/useAdminStats';
import { AdminPeriodSelect } from '../../components/admin';
import { niceAxis } from '../../lib/chart';
import { formatNumberVN } from '../../lib/numbers';
import { DashboardCard } from './DashboardCard';

const PERIODS = [
  { value: 'LAST_7_DAYS', label: '7 ngày qua' },
  { value: 'LAST_30_DAYS', label: '30 ngày qua' },
] as const;

function SpecialtyBars({ rows }: { rows: AdminSpecialtyVisits[] }) {
  const gradientId = useId();
  const axis = niceAxis(Math.max(0, ...rows.map((row) => row.booked)));
  const share = (value: number) => `${Math.round((value / axis.max) * 10000) / 100}%`;

  return (
    <div className="flex flex-1 flex-col gap-3">
      <div className="flex flex-col items-start gap-1 self-end text-[12px] leading-[15px] font-medium text-admin-slate-mid">
        <p className="flex items-center gap-1.5">
          <span aria-hidden="true" className="size-[7px] rounded-pill bg-admin-accent" />
          Đã khám
        </p>
        <p className="flex items-center gap-1.5">
          <span aria-hidden="true" className="size-[7px] rounded-pill bg-admin-chart-3" />
          Lịch đặt
        </p>
      </div>
      <div>
        <div className="relative">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-3 left-24"
          >
            {axis.ticks.map((tick) => (
              <span
                key={tick}
                className="absolute inset-y-0 w-px bg-admin-border-soft"
                style={{ left: share(tick) }}
              />
            ))}
          </div>
          <div className="relative pr-3">
            {rows.map((row) => (
              <div key={row.specialtyId} data-testid="specialty-row" className="flex h-[31px] pt-1">
                <span className="w-24 shrink-0 truncate pr-1 text-[12.5px] leading-[18px] font-medium">
                  {row.name}
                </span>
                <svg height={18} className="min-w-0 flex-1">
                  <title>
                    {`${row.name}: ${formatNumberVN(row.booked)} lịch đặt, ${formatNumberVN(row.completed)} đã khám`}
                  </title>
                  <defs>
                    <linearGradient id={gradientId + row.specialtyId}>
                      <stop offset="0" stopColor="var(--color-admin-accent)" />
                      <stop offset="1" stopColor="var(--color-admin-slate-light)" />
                    </linearGradient>
                  </defs>
                  <rect
                    data-series="booked"
                    width={share(row.booked)}
                    height={18}
                    rx={5}
                    className="fill-admin-chart-3"
                  />
                  <rect
                    data-series="completed"
                    width={share(row.completed)}
                    height={18}
                    rx={5}
                    fill={`url(#${gradientId + row.specialtyId})`}
                  />
                </svg>
              </div>
            ))}
          </div>
        </div>
        <div aria-hidden="true" className="relative mt-2 mr-3 ml-24 h-4">
          {axis.ticks.map((tick) => (
            <span
              key={tick}
              className="absolute -translate-x-1/2 text-[12px] leading-4 text-admin-text-secondary"
              style={{ left: share(tick) }}
            >
              {formatNumberVN(tick)}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function SpecialtyVisitsCard({ className }: { className?: string }) {
  const [period, setPeriod] = useState<AdminRecentPeriod>('LAST_7_DAYS');
  const query = useVisitsBySpecialty(period);

  return (
    <DashboardCard
      title="Lượt khám theo chuyên khoa"
      to="/admin/chuyen-khoa"
      query={query}
      className={className}
      action={
        <AdminPeriodSelect
          ariaLabel="Kỳ của ô Lượt khám theo chuyên khoa"
          options={PERIODS}
          value={period}
          onChange={setPeriod}
        />
      }
    >
      {(rows) => <SpecialtyBars rows={rows} />}
    </DashboardCard>
  );
}
