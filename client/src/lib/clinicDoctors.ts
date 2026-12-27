import { queryOptions, useQueries, useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import type { Specialty, DoctorCard, DateInfo } from '../api/types';
import { BOOKING_WINDOW_DAYS } from './rules';
import { addDays, isWeekday, todayVN, TIME_SLOTS, isSlotEnded } from './time';

export const specialtiesQuery = queryOptions({
  queryKey: ['specialties'],
  queryFn: async ({ signal }) => {
    const list = await api.get<Specialty[]>('/api/specialties', { signal });
    if (!Array.isArray(list)) throw new Error('Invalid specialties');
    return list;
  },
  staleTime: 60000,
});

export function clinicDoctorsQuery(id: number, date?: string) {
  return queryOptions({
    queryKey: ['specialties', id, 'doctors', ...(date ? [date] : [])],
    queryFn: ({ signal }) =>
      api.get<DoctorCard[]>(
        '/api/specialties/' + id + '/doctors' + (date ? '?date=' + encodeURIComponent(date) : ''),
        { signal },
      ),
    staleTime: date ? 0 : 60000,
    enabled: Number.isSafeInteger(id) && id > 0,
  });
}

// P4: lịch chỉ giới hạn ngày làm việc. API P5 quyết định bác sĩ nào còn chỗ.
export function bookingDates() {
  const today = todayVN();
  const dates = new Map<string, DateInfo>();
  for (let day = 0; day <= BOOKING_WINDOW_DAYS; day++) {
    const date = addDays(today, day);
    if (isWeekday(date)) {
      const selectable = TIME_SLOTS.some((slot) => !isSlotEnded(date, slot));
      const reason = selectable ? null : ('ALL_SLOTS_PASSED' as const);
      dates.set(date, { date, selectable, reason });
    }
  }
  return dates;
}

export function upcomingDates() {
  return [...bookingDates().values()].filter((item) => item.selectable).map((item) => item.date);
}

export function schedulePath(
  specialtyId: number,
  doctorId?: number,
  date?: string,
  extra?: { followUpFrom?: number; reason?: string },
) {
  const params = new URLSearchParams({ specialtyId: String(specialtyId) });
  if (doctorId) {
    params.set('doctorId', String(doctorId));
    params.set('preferredDoctorId', String(doctorId));
  }
  if (date) params.set('date', date);
  if (extra?.followUpFrom) params.set('followUpFrom', String(extra.followUpFrom));
  if (extra?.reason) params.set('reason', extra.reason);
  return '/dat-lich/bac-si?' + params;
}

export function profilePath(specialtyId: number, doctorId: number) {
  return '/doi-ngu-bac-si/' + specialtyId + '/' + doctorId;
}

export type ClinicEntry = { doctor: DoctorCard; specialty: Specialty };

export function useClinicDirectory(specialtyId?: number) {
  const specialties = useQuery(specialtiesQuery);
  const list = (specialties.data ?? []).filter((item) => !specialtyId || item.id === specialtyId);
  const groups = useQueries({
    queries: list.map((item) => clinicDoctorsQuery(item.id)),
  });
  const entries = groups.flatMap(({ data }, index) =>
    (data ?? []).map((doctor) => ({ doctor, specialty: list[index] })),
  );
  return {
    entries: entries.sort(
      (a, b) =>
        Number(Boolean(b.doctor.avatarUrl)) - Number(Boolean(a.doctor.avatarUrl)) ||
        a.doctor.fullName.localeCompare(b.doctor.fullName, 'vi'),
    ),
    pending: specialties.isPending || groups.some((group) => group.isPending),
    failed: specialties.isError || groups.some((group) => group.isError),
    retry: () => {
      if (specialties.isError) void specialties.refetch();
      groups.forEach((group) => {
        if (group.isError) void group.refetch();
      });
    },
  };
}
