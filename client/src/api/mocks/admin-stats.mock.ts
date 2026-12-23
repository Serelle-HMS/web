import { addDays, mondayOf, nowVN, todayVN } from '../../lib/time';
import type {
  AdminAgeGroupStat,
  AdminCapacityStats,
  AdminPatientProfileStats,
  AdminReturnRate,
  AdminSpecialtyVisits,
  AdminUpcomingSchedule,
  AdminVisitsByMonth,
  AdminWeeklyPatients,
} from '../types';

// Số liệu giả cho màn Tổng quan (A1), dùng khi máy chủ chưa có /api/admin/stats.

function capacity(period: string | null): AdminCapacityStats {
  const month = period === 'MONTH';
  const from = month ? `${todayVN().slice(0, 7)}-01` : mondayOf(todayVN());
  return {
    from,
    to: addDays(from, month ? 29 : 6),
    booked: month ? 5836 : 1350,
    capacity: month ? 11700 : 2700,
    rate: month ? 49.9 : 50,
    bookedChange: month ? 8.2 : 5.1,
    capacityChange: month ? 4.5 : -10,
    acceptingDoctors: 12,
  };
}

const profiles = (days: number): AdminPatientProfileStats => ({
  totalProfiles: 18426,
  newProfiles: days === 7 ? 486 : 2010,
});

const returnRate = (days: number): AdminReturnRate => ({
  returnVisits: days === 7 ? 440 : 1970,
  totalVisits: days === 7 ? 1350 : 5836,
  rate: days === 7 ? 32.6 : 33.8,
  updatedAt: new Date().toISOString(),
});

function visitsByMonth(year: number): AdminVisitsByMonth {
  const completed = [4300, 4050, 4650, 4600, 4800, 4850, 4700, 4950, 5000, 4980, 5100, 3470];
  const current = nowVN();
  const months = completed.map((value, index) => {
    const future = year === current.year() && index > current.month();
    return {
      month: index + 1,
      completed: future ? 0 : value,
      cancelled: future ? 0 : 480 + (index % 3) * 30,
    };
  });
  const total = (key: 'completed' | 'cancelled') =>
    months.reduce((sum, month) => sum + month[key], 0);
  return {
    year,
    months,
    totalCompleted: total('completed'),
    totalCancelled: total('cancelled'),
    completedChange: 12.4,
    cancelledChange: -8.5,
  };
}

function specialtyVisits(days: number): AdminSpecialtyVisits[] {
  const factor = days === 7 ? 1 : 4;
  const rows: [string, number, number][] = [
    ['Tiêu hóa', 330, 291],
    ['Nội tiết', 220, 193],
    ['Da liễu', 250, 221],
    ['Tai mũi họng', 190, 166],
    ['Mắt', 140, 123],
    ['Thần kinh', 220, 193],
  ];
  return rows.map(([name, booked, completed], index) => ({
    specialtyId: index + 1,
    name,
    booked: booked * factor,
    completed: completed * factor,
  }));
}

function upcoming(period: string | null): AdminUpcomingSchedule[] {
  const start = period === 'NEXT_WEEK' ? addDays(mondayOf(todayVN()), 7) : todayVN();
  return [
    {
      doctor: { id: 1, fullName: 'Nguyễn Văn An', title: 'BS.' },
      specialty: { id: 1, name: 'Tiêu hóa' },
      date: start,
      count: 52,
    },
    {
      doctor: { id: 11, fullName: 'Trịnh Minh Khôi', title: 'ThS. BS.' },
      specialty: { id: 6, name: 'Thần kinh' },
      date: start,
      count: 38,
    },
    {
      doctor: { id: 5, fullName: 'Hoàng Minh Đức', title: 'BS.' },
      specialty: { id: 3, name: 'Da liễu' },
      date: addDays(start, 1),
      count: 47,
    },
  ];
}

const patientsByWeek = (count: number): AdminWeeklyPatients[] =>
  Array.from({ length: count }, (_, index) => ({
    weekStart: addDays(mondayOf(todayVN()), (index - count + 1) * 7),
    newVisits: 830 + index * 12 + (index % 3) * 20,
    returnVisits: 355 + index * 14,
  }));

const AGE_GROUPS: AdminAgeGroupStat[] = [
  { group: 'OVER_60', count: 3317, percent: 18, change: 4.1 },
  { group: '45_60', count: 4422, percent: 24, change: 6.3 },
  { group: '30_45', count: 4975, percent: 27, change: 8.2 },
  { group: '18_30', count: 4054, percent: 22, change: 11.5 },
  { group: 'UNDER_18', count: 1658, percent: 9, change: 2.7 },
];

export function getAdminStatsMock(name: string, params: URLSearchParams): unknown {
  const period = params.get('period');
  const days = period === 'LAST_30_DAYS' ? 30 : 7;
  switch (name) {
    case 'capacity':
      return capacity(period);
    case 'patients':
      return profiles(days);
    case 'return-rate':
      return returnRate(days);
    case 'visits-by-month':
      return visitsByMonth(Number(params.get('year') ?? nowVN().year()));
    case 'visits-by-specialty':
      return specialtyVisits(days);
    case 'upcoming':
      return upcoming(period);
    case 'patients-by-week':
      return patientsByWeek(params.get('weeks') === '12' ? 12 : 6);
    case 'age-groups':
      return AGE_GROUPS;
    default:
      return undefined;
  }
}
