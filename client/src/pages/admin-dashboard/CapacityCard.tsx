import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { useState } from 'react';
import type { AdminCapacityPeriod, AdminCapacityStats } from '../../api/types';
import { useCapacityStats } from '../../api/useAdminStats';
import { AdminPeriodSelect } from '../../components/admin';
import { formatNumberVN, formatRate } from '../../lib/numbers';
import { ChangeChip } from './ChangeChip';
import { DashboardCard } from './DashboardCard';

const PERIODS = [
  { value: 'WEEK', label: 'Tuần này' },
  { value: 'MONTH', label: 'Tháng này' },
] as const;

/** Tỷ lệ lấp đầy tăng khi số đã đặt tăng nhanh hơn sức chứa. */
function RateDirection({ data }: { data: AdminCapacityStats }) {
  const { bookedChange, capacityChange } = data;
  if (bookedChange === null || capacityChange === null || bookedChange === capacityChange) {
    return null;
  }
  const up = bookedChange > capacityChange;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      role="img"
      aria-label={`Tỷ lệ lấp đầy ${up ? 'tăng' : 'giảm'} so với kỳ trước`}
      className={up ? 'text-admin-trend-up-text' : 'text-admin-trend-down-text'}
    >
      <Icon size={20} strokeWidth={2} aria-hidden="true" />
    </span>
  );
}

function SubTile({
  label,
  dot,
  value,
  change,
}: {
  label: string;
  dot: string;
  value: number;
  change: number | null;
}) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1 rounded-md border border-admin-border-soft bg-admin-bg py-2.5 pr-1 pl-2 min-[1440px]:pr-1.5 min-[1440px]:pl-3">
      <p className="flex items-center gap-[5px] text-admin-label font-medium text-admin-text-secondary">
        <span aria-hidden="true" className={`size-[5px] rounded-pill ${dot}`} />
        {label}
      </p>
      <div className="flex flex-wrap items-center gap-x-1 gap-y-1 min-[1440px]:gap-x-1.5">
        <p className="text-admin-sub-metric">{formatNumberVN(value)}</p>
        <ChangeChip value={change} />
      </div>
    </div>
  );
}

export function CapacityCard() {
  const [period, setPeriod] = useState<AdminCapacityPeriod>('WEEK');
  const query = useCapacityStats(period);

  return (
    <DashboardCard
      title="Sức chứa phòng khám"
      query={query}
      action={
        <AdminPeriodSelect
          ariaLabel="Kỳ của ô Sức chứa phòng khám"
          options={PERIODS}
          value={period}
          onChange={setPeriod}
        />
      }
    >
      {(data) => (
        <>
          <div className="flex items-center gap-2">
            <p className="text-admin-hero">{formatRate(data.rate)}</p>
            <RateDirection data={data} />
          </div>
          <div
            role="progressbar"
            aria-label="Tỷ lệ lấp đầy"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={data.rate}
            className="h-1.5 shrink-0 overflow-hidden rounded-pill bg-admin-slate-track"
          >
            <div
              className="h-full rounded-pill bg-linear-to-r from-admin-accent to-admin-slate-light"
              style={{ width: `${Math.min(data.rate, 100)}%` }}
            />
          </div>
          <div className="flex gap-2 min-[1440px]:gap-2.5">
            <SubTile
              label="ĐÃ ĐẶT"
              dot="bg-admin-slate-mid"
              value={data.booked}
              change={data.bookedChange}
            />
            <SubTile
              label="SỨC CHỨA"
              dot="bg-admin-slate-light"
              value={data.capacity}
              change={data.capacityChange}
            />
          </div>
        </>
      )}
    </DashboardCard>
  );
}
