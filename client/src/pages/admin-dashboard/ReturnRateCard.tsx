import { useState } from 'react';
import type { AdminRecentPeriod } from '../../api/types';
import { useReturnRate } from '../../api/useAdminStats';
import { AdminPeriodSelect } from '../../components/admin';
import { formatNumberVN } from '../../lib/numbers';
import { nowVN } from '../../lib/time';
import { DashboardCard } from './DashboardCard';
import { ReturnRateGauge } from './ReturnRateGauge';

const PERIODS = [
  { value: 'LAST_7_DAYS', label: '7 ngày qua' },
  { value: 'LAST_30_DAYS', label: '30 ngày qua' },
] as const;

export function ReturnRateCard({ className }: { className?: string }) {
  const [period, setPeriod] = useState<AdminRecentPeriod>('LAST_7_DAYS');
  const query = useReturnRate(period);

  return (
    <DashboardCard
      title="Tỷ lệ tái khám"
      query={query}
      className={className}
      action={
        <AdminPeriodSelect
          ariaLabel="Kỳ của ô Tỷ lệ tái khám"
          options={PERIODS}
          value={period}
          onChange={setPeriod}
        />
      }
    >
      {(data) => (
        <div className="flex flex-1 flex-col items-center justify-center gap-1.5 text-center">
          <ReturnRateGauge rate={data.rate} />
          <p className="text-[14px] leading-5 font-medium">
            {`${formatNumberVN(data.returnVisits)} trên ${formatNumberVN(data.totalVisits)} lượt khám là tái khám`}
          </p>
          <p className="text-admin-body text-admin-text-secondary">
            {`Cập nhật lúc ${nowVN(data.updatedAt).format('HH:mm, DD/MM/YYYY')}`}
          </p>
        </div>
      )}
    </DashboardCard>
  );
}
