import type { AdminAgeGroup, AdminAgeGroupStat } from '../../api/types';
import { useAgeGroups } from '../../api/useAdminStats';
import { AdminPeriodSelect } from '../../components/admin';
import { formatNumberVN, formatPercentChange, formatRate } from '../../lib/numbers';
import { DashboardCard } from './DashboardCard';

const GROUPS: Record<AdminAgeGroup, { label: string; color: string }> = {
  OVER_60: { label: 'Trên 60', color: 'bg-admin-age-1' },
  '45_60': { label: '45–60', color: 'bg-admin-age-2' },
  '30_45': { label: '30–45', color: 'bg-admin-age-3' },
  '18_30': { label: '18–30', color: 'bg-admin-age-4' },
  UNDER_18: { label: 'Dưới 18', color: 'bg-admin-age-5' },
};

// API không có tham số kỳ cho ô này: chỉ so với cuối tháng trước.
const PERIODS = [{ value: 'MONTH', label: 'Tháng này' }] as const;

function changeColor(change: number) {
  if (change > 0) return 'text-admin-trend-up-text';
  return change < 0 ? 'text-admin-trend-down-text' : 'text-admin-text-secondary';
}

function AgeBreakdown({ groups }: { groups: AdminAgeGroupStat[] }) {
  return (
    <>
      <div className="flex h-2.5 shrink-0 overflow-hidden rounded-pill bg-admin-accent-soft">
        {groups.map(({ group, percent }) => (
          <div
            key={group}
            data-testid="age-segment"
            title={`${GROUPS[group].label}: ${formatRate(percent)}`}
            className={GROUPS[group].color}
            style={{ width: `${percent}%` }}
          />
        ))}
      </div>
      <ul className="grid grid-flow-col grid-cols-2 grid-rows-3 gap-x-2.5 gap-y-[9px] text-[11.5px] leading-4">
        {groups.map(({ group, count, change }) => (
          <li key={group} className="flex flex-wrap items-center justify-between gap-x-1.5">
            <span className="flex items-center gap-1.5 whitespace-nowrap text-admin-text-secondary">
              <span aria-hidden="true" className={`size-1.5 rounded-pill ${GROUPS[group].color}`} />
              {GROUPS[group].label}
            </span>
            <span className="flex gap-1 whitespace-nowrap">
              {change !== null && (
                <span className={`font-medium ${changeColor(change)}`}>
                  {formatPercentChange(change)}
                </span>
              )}
              <span>{`· ${formatNumberVN(count)}`}</span>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

export function AgeGroupsCard({ className }: { className?: string }) {
  const query = useAgeGroups();

  return (
    <DashboardCard
      title="Bệnh nhân theo nhóm tuổi"
      query={query}
      className={className}
      action={
        <AdminPeriodSelect
          ariaLabel="Kỳ của ô Bệnh nhân theo nhóm tuổi"
          options={PERIODS}
          value="MONTH"
          onChange={() => {}}
        />
      }
    >
      {(groups) => <AgeBreakdown groups={groups} />}
    </DashboardCard>
  );
}
