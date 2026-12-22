import { useAuth } from '../contexts/AuthContext';
import { formatDateVN, nowVN, todayVN } from '../lib/time';
import { AgeGroupsCard } from './admin-dashboard/AgeGroupsCard';
import { CapacityCard } from './admin-dashboard/CapacityCard';
import { PatientProfilesCard } from './admin-dashboard/PatientProfilesCard';
import { ReturnRateCard } from './admin-dashboard/ReturnRateCard';
import { SpecialtyVisitsCard } from './admin-dashboard/SpecialtyVisitsCard';
import { UpcomingCard } from './admin-dashboard/UpcomingCard';
import { VisitsCard } from './admin-dashboard/VisitsCard';
import { WeeklyPatientsCard } from './admin-dashboard/WeeklyPatientsCard';

function greeting(hour: number) {
  if (hour < 12) return 'Chào buổi sáng';
  return hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
}

/** A1 · Tổng quan: lời chào và tám ô số liệu xếp ba cột. */
export function AdminDashboardPage() {
  const { user } = useAuth();

  return (
    <>
      <div className="flex flex-col gap-[3px] font-admin">
        <p className="text-[20px] leading-[26px] font-semibold">
          {`${greeting(nowVN().hour())}, ${user?.fullName ?? 'Quản trị viên'}!`}
        </p>
        <p className="text-[15px] leading-[21px] text-admin-text-secondary">
          {formatDateVN(todayVN())}
        </p>
      </div>
      {/* Ba cột theo Figma (326/426/368) ở 1440 px; ở 1280 px chia lại để tiêu đề thẻ không bị cắt. */}
      <div className="grid flex-1 grid-cols-[minmax(306px,306fr)_minmax(0,337fr)_minmax(0,317fr)] gap-3.5 min-[1440px]:grid-cols-[minmax(0,326fr)_minmax(0,426fr)_minmax(0,368fr)]">
        <div className="flex min-w-0 flex-col gap-3.5">
          <CapacityCard />
          <PatientProfilesCard />
          <ReturnRateCard className="flex-1" />
        </div>
        <div className="flex min-w-0 flex-col gap-3.5">
          <VisitsCard />
          <SpecialtyVisitsCard className="flex-1" />
        </div>
        <div className="flex min-w-0 flex-col gap-3.5">
          <UpcomingCard />
          <WeeklyPatientsCard />
          <AgeGroupsCard className="flex-1" />
        </div>
      </div>
    </>
  );
}
