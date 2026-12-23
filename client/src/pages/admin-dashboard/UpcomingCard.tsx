import { useState } from 'react';
import type { AdminUpcomingPeriod } from '../../api/types';
import { useUpcomingSchedules } from '../../api/useAdminStats';
import { AdminPeriodSelect } from '../../components/admin';
import { formatNumberVN } from '../../lib/numbers';
import { formatShortDateVN } from '../../lib/time';
import { doctorName } from '../admin-doctors/doctorDisplay';
import { DashboardCard } from './DashboardCard';

const PERIODS = [
  { value: 'WEEK', label: 'Tuần này' },
  { value: 'NEXT_WEEK', label: 'Tuần sau' },
] as const;

export function UpcomingCard() {
  const [period, setPeriod] = useState<AdminUpcomingPeriod>('WEEK');
  const query = useUpcomingSchedules(period);

  return (
    <DashboardCard
      title="Lịch khám sắp tới"
      to="/admin/lich-dat-kham"
      query={query}
      action={
        <AdminPeriodSelect
          ariaLabel="Kỳ của ô Lịch khám sắp tới"
          options={PERIODS}
          value={period}
          onChange={setPeriod}
        />
      }
    >
      {(rows) =>
        rows.length === 0 ? (
          <p className="py-6 text-center text-admin-text-secondary">Chưa có lịch khám sắp tới.</p>
        ) : (
          <table className="w-full border-separate border-spacing-0 text-left text-[10.5px] leading-[15px]">
            <thead>
              <tr className="h-[34px] bg-admin-bg whitespace-nowrap">
                <th scope="col" className="rounded-l-md pl-1.5 font-normal min-[1440px]:pl-2">
                  Bác sĩ
                </th>
                <th scope="col" className="px-0.5 font-normal">
                  Chuyên khoa
                </th>
                <th scope="col" aria-sort="ascending" className="px-0.5 font-normal">
                  Ngày <span aria-hidden="true">▲</span>
                </th>
                <th
                  scope="col"
                  className="rounded-r-md pr-1.5 text-right font-normal min-[1440px]:pr-2"
                >
                  Số phiếu
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={`${row.doctor.id}-${row.date}`}
                  className="h-[46px] [&:not(:last-child)>td]:border-b [&>td]:border-admin-border-soft"
                >
                  <td className="pl-1.5 min-[1440px]:pl-2">{doctorName(row.doctor)}</td>
                  <td className="px-0.5 text-admin-text-secondary">{row.specialty.name}</td>
                  <td className="px-0.5 whitespace-nowrap text-admin-text-secondary">
                    {formatShortDateVN(row.date)}
                  </td>
                  <td className="pr-1.5 text-right min-[1440px]:pr-2">
                    {formatNumberVN(row.count)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )
      }
    </DashboardCard>
  );
}
