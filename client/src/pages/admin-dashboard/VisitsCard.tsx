import { useState } from 'react';
import { useVisitsByMonth } from '../../api/useAdminStats';
import { AdminPeriodSelect } from '../../components/admin';
import { formatNumberVN } from '../../lib/numbers';
import { nowVN } from '../../lib/time';
import { ChangeChip } from './ChangeChip';
import { DashboardCard } from './DashboardCard';
import { VisitsChart } from './VisitsChart';

const PERIODS = [
  { value: 'THIS_YEAR', label: 'Năm nay' },
  { value: 'LAST_YEAR', label: 'Năm trước' },
] as const;
type YearPeriod = (typeof PERIODS)[number]['value'];

function TotalRow({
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
    <div className="flex items-center justify-between gap-2">
      <p className="flex items-center gap-2 text-admin-label">
        <span aria-hidden="true" className={`size-[7px] rounded-pill ${dot}`} />
        {label}
      </p>
      <div className="flex items-center gap-2">
        <p className="text-admin-nav-active">{formatNumberVN(value)}</p>
        <ChangeChip value={change} />
      </div>
    </div>
  );
}

export function VisitsCard() {
  const [period, setPeriod] = useState<YearPeriod>('THIS_YEAR');
  const now = nowVN();
  const query = useVisitsByMonth(period === 'THIS_YEAR' ? now.year() : now.year() - 1);

  return (
    <DashboardCard
      title="Lượt khám"
      query={query}
      action={
        <AdminPeriodSelect
          ariaLabel="Kỳ của ô Lượt khám"
          options={PERIODS}
          value={period}
          onChange={setPeriod}
        />
      }
    >
      {(data) => (
        <>
          <VisitsChart
            data={data}
            currentMonth={data.year === now.year() ? now.month() + 1 : null}
          />
          <div className="flex flex-col gap-2.5 pt-1">
            <div className="flex items-center gap-2">
              <p className="text-admin-metric">{formatNumberVN(data.totalCompleted)}</p>
              <ChangeChip value={data.completedChange} />
            </div>
            <TotalRow
              label="Đã khám"
              dot="bg-admin-slate-mid"
              value={data.totalCompleted}
              change={data.completedChange}
            />
            <TotalRow
              label="Đã hủy"
              dot="bg-admin-chart-2"
              value={data.totalCancelled}
              change={data.cancelledChange}
            />
          </div>
        </>
      )}
    </DashboardCard>
  );
}
