import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient, ApiError } from '../api/client';
import type { DoctorSchedule, DoctorScheduleDay } from '../api/types';
import { useDoctorMe } from '../api/useDoctorMe';
import { Button, EmptyState, StatusChip } from '../components';
import { SLOT_STATE_LABELS } from '../lib/labels';
import { SLOT_CAPACITY } from '../lib/rules';
import {
  addDays,
  formatDateVN,
  formatShortDateVN,
  formatTimeSlot,
  mondayOf,
  todayVN,
} from '../lib/time';

const slotColors = {
  AVAILABLE: 'bg-forest',
  ALMOST_FULL: 'bg-warning-text',
  FULL: 'bg-danger-text',
  PASSED: 'bg-line-strong',
};

function ScheduleDay({ day, today }: { day: DoctorScheduleDay; today: string }) {
  const isToday = day.date === today;
  const passed = day.date < today;
  return (
    <li>
      <Link
        to={`/bac-si/lich-hen?date=${day.date}`}
        aria-label={`Xem lịch hẹn ${formatDateVN(day.date)}`}
        aria-current={isToday ? 'date' : undefined}
        className={`flex flex-col gap-4 rounded-lg border bg-surface p-4 transition-colors hover:bg-sage-50 min-[1440px]:p-5 ${isToday ? 'border-ink ring-1 ring-ink' : 'border-line'} ${passed ? 'text-ink-secondary' : 'text-ink'}`}
      >
        <div className="flex flex-col gap-1 border-b border-line pb-4">
          <div className="flex items-center justify-between gap-1 whitespace-nowrap text-body-14 text-ink-secondary">
            <span>{formatDateVN(day.date).split(',')[0]}</span>
            {isToday && (
              <span className="rounded-full bg-sage px-2 text-caption-12-medium text-ink">
                Hôm nay
              </span>
            )}
            {passed && (
              <StatusChip status="PASSED" className="h-[18px] border-0 bg-transparent px-0" />
            )}
          </div>
          <span className="text-heading-40 tabular-nums">
            {formatShortDateVN(day.date).slice(0, 5)}
          </span>
          <span className="text-caption-12 text-ink-secondary">Tổng: {day.total} bệnh nhân</span>
        </div>
        {day.slots.length ? (
          <ul aria-label="Khung giờ khám" className="space-y-4" role="list">
            {day.slots.map((slot) => {
              const used =
                slot.capacity > 0 ? Math.min(100, (slot.booked / slot.capacity) * 100) : 0;
              const alert = slot.state === 'FULL' || slot.state === 'ALMOST_FULL';
              return (
                <li key={slot.timeSlot} className="flex flex-col gap-1">
                  <span className="whitespace-nowrap text-body-16-medium">
                    {formatTimeSlot(slot.timeSlot)}
                  </span>
                  <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-mist">
                    <div
                      className={`h-full rounded-full ${passed ? 'bg-line-strong' : slotColors[slot.state]}`}
                      style={{ width: `${used}%` }}
                    />
                  </div>
                  <span
                    className={`text-caption-12 tabular-nums ${passed ? 'text-ink-secondary' : slot.state === 'FULL' ? 'text-danger-text' : slot.state === 'ALMOST_FULL' ? 'text-warning-text' : 'text-ink-secondary'}`}
                  >
                    {slot.booked}/{slot.capacity}
                    {!passed && alert ? `, ${SLOT_STATE_LABELS[slot.state].toLowerCase()}` : ''}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-caption-12 text-ink-secondary">Chưa có khung giờ.</p>
        )}
        {isToday && <span className="text-body-14 text-ink underline">Xem lịch hôm nay</span>}
      </Link>
    </li>
  );
}

export function DoctorSchedulePage() {
  const today = todayVN();
  const [weekStart, setWeekStart] = useState(() => mondayOf(today));
  const { data: doctor } = useDoctorMe();
  const room = doctor?.room.trim().replace(/^phòng\s+/i, '');
  const weekEnd = addDays(weekStart, 4);
  const weekEndYear = weekEnd.slice(0, 4);
  const weekStartLabel = weekStart.startsWith(weekEndYear)
    ? formatShortDateVN(weekStart).slice(0, 5)
    : formatShortDateVN(weekStart);
  const { data, error, isPending, isFetching, refetch } = useQuery({
    queryKey: ['doctor', 'schedule', weekStart],
    queryFn: ({ signal }) =>
      apiClient.get<DoctorSchedule>(`/api/doctor/schedule?weekStart=${weekStart}`, { signal }),
    retry: false,
  });

  return (
    <section
      aria-labelledby="schedule-title"
      className="mx-auto flex max-w-[1280px] flex-col gap-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 id="schedule-title" className="text-heading-32">
              Lịch làm việc
            </h1>
            <span className="rounded-full bg-mist px-3 py-1 text-caption-12 text-ink-secondary">
              Lịch cố định, chỉ xem
            </span>
          </div>
          <p className="text-body-14 text-ink-secondary">
            {room && `Phòng ${room}, `}
            Thứ 2 – Thứ 6, tối đa {SLOT_CAPACITY} bệnh nhân mỗi khung
          </p>
          <p className="text-body-14">Bấm vào một ngày để xem danh sách bệnh nhân.</p>
        </div>
        <div
          aria-label="Chuyển tuần"
          className="flex h-10 items-center rounded-md border border-line bg-surface px-1"
        >
          <button
            type="button"
            aria-label="Tuần trước"
            onClick={() => setWeekStart((start) => addDays(start, -7))}
            className="grid size-8 place-items-center rounded-sm hover:bg-mist"
          >
            <img src="/images/schedule/previous.svg" alt="" />
          </button>
          <span aria-live="polite" className="px-1 text-body-14-medium tabular-nums">
            {weekStartLabel} – {formatShortDateVN(weekEnd)}
          </span>
          <button
            type="button"
            aria-label="Tuần sau"
            onClick={() => setWeekStart((start) => addDays(start, 7))}
            className="grid size-8 place-items-center rounded-sm hover:bg-mist"
          >
            <img src="/images/schedule/next.svg" alt="" />
          </button>
        </div>
      </div>
      {isPending ? (
        <p
          role="status"
          className="rounded-lg border border-line bg-surface p-12 text-center text-body-14 text-ink-secondary"
        >
          Đang tải lịch làm việc…
        </p>
      ) : error ? (
        <div role="alert">
          <EmptyState
            title="Chưa tải được lịch làm việc"
            description={
              error instanceof ApiError ? error.message : 'Không thể kết nối. Vui lòng thử lại.'
            }
            action={
              <Button variant="secondary" isLoading={isFetching} onClick={() => void refetch()}>
                Thử lại
              </Button>
            }
          />
        </div>
      ) : data?.days.length ? (
        <ul
          aria-label="Lịch làm việc trong tuần"
          role="list"
          className="grid grid-cols-5 items-start gap-4"
        >
          {data.days.map((day) => (
            <ScheduleDay key={day.date} day={day} today={today} />
          ))}
        </ul>
      ) : (
        <EmptyState
          title="Chưa có lịch làm việc"
          description="Tuần này chưa có dữ liệu lịch làm việc. Bạn có thể xem tuần khác."
        />
      )}
    </section>
  );
}
