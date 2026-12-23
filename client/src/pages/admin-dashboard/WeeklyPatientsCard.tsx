import { useState } from 'react';
import type { AdminWeekCount } from '../../api/types';
import { usePatientsByWeek } from '../../api/useAdminStats';
import { AdminPeriodSelect } from '../../components/admin';
import { DashboardCard } from './DashboardCard';
import { WeeklyChart } from './WeeklyChart';

const PERIODS = [
  { value: '6', label: '6 tuần qua' },
  { value: '12', label: '12 tuần qua' },
] as const;

export function WeeklyPatientsCard() {
  const [weeks, setWeeks] = useState<AdminWeekCount>(6);
  const query = usePatientsByWeek(weeks);

  return (
    <DashboardCard
      title="Bệnh nhân theo tuần"
      query={query}
      action={
        <AdminPeriodSelect
          ariaLabel="Kỳ của ô Bệnh nhân theo tuần"
          options={PERIODS}
          value={weeks === 6 ? '6' : '12'}
          onChange={(value) => setWeeks(value === '6' ? 6 : 12)}
        />
      }
    >
      {(data) => (
        <>
          <WeeklyChart weeks={data} />
          <div className="flex items-center justify-center gap-4 text-admin-label text-admin-text-secondary">
            <p className="flex items-center gap-1.5">
              <span aria-hidden="true" className="size-[7px] rounded-pill bg-admin-slate-mid" />
              Mới
            </p>
            <p className="flex items-center gap-1.5">
              <span aria-hidden="true" className="size-[7px] rounded-pill bg-admin-chart-2" />
              Tái khám
            </p>
          </div>
        </>
      )}
    </DashboardCard>
  );
}
