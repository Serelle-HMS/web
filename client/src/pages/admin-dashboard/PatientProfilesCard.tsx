import { Info } from 'lucide-react';
import { useId, useState } from 'react';
import type { AdminRecentPeriod } from '../../api/types';
import { usePatientProfileStats } from '../../api/useAdminStats';
import { AdminChangeChip, AdminPeriodSelect } from '../../components/admin';
import { formatNumberVN } from '../../lib/numbers';
import { DashboardCard } from './DashboardCard';

const PERIODS = [
  { value: 'LAST_7_DAYS', label: '7 ngày' },
  { value: 'LAST_30_DAYS', label: '30 ngày' },
] as const;

const HINT = 'Số người bệnh đã khai hồ sơ, tính đến hôm nay. Chip là số hồ sơ mới trong kỳ.';

/** Icon ⓘ: rê chuột hoặc đưa tiêu điểm bàn phím vào thì hiện lời giải thích. */
function InfoHint() {
  const id = useId();
  return (
    <span className="group relative flex shrink-0">
      <button
        type="button"
        aria-label="Cách tính"
        aria-describedby={id}
        className="flex rounded-pill text-admin-text-secondary"
      >
        <Info size={15} strokeWidth={1.75} aria-hidden="true" />
      </button>
      <span
        id={id}
        role="tooltip"
        className="pointer-events-none invisible absolute top-full left-1/2 z-10 mt-2 w-56 -translate-x-1/2 rounded-md bg-admin-accent px-3 py-2 text-admin-label text-admin-on-accent group-focus-within:visible group-hover:visible"
      >
        {HINT}
      </span>
    </span>
  );
}

export function PatientProfilesCard() {
  const [period, setPeriod] = useState<AdminRecentPeriod>('LAST_7_DAYS');
  const query = usePatientProfileStats(period);

  return (
    <DashboardCard
      title="Tổng số hồ sơ bệnh nhân"
      to="/admin/benh-nhan"
      hint={<InfoHint />}
      query={query}
      className="pb-[22px]"
      action={
        <AdminPeriodSelect
          ariaLabel="Kỳ của ô Tổng số hồ sơ bệnh nhân"
          options={PERIODS}
          value={period}
          onChange={setPeriod}
        />
      }
    >
      {(data) => (
        <div className="flex flex-wrap items-end gap-x-2 gap-y-1">
          <p className="text-admin-hero">{formatNumberVN(data.totalProfiles)}</p>
          <span className="pb-1.5">
            <AdminChangeChip tone={data.newProfiles > 0 ? 'up' : 'neutral'} arrow={false}>
              {`+${formatNumberVN(data.newProfiles)} trong ${data.period === 'LAST_7_DAYS' ? 7 : 30} ngày`}
            </AdminChangeChip>
          </span>
        </div>
      )}
    </DashboardCard>
  );
}
