import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Fragment, type CSSProperties } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiClient, ApiError } from '../api/client';
import type { DoctorSchedule } from '../api/types';
import { useDoctorMe } from '../api/useDoctorMe';
import { Button, EmptyState } from '../components';
import { BookingDatePicker } from '../components/BookingDatePicker';
import {
  addDays,
  formatDateVN,
  formatShortDateVN,
  formatTimeSlot,
  mondayOf,
  todayVN,
  TIME_SLOTS,
} from '../lib/time';
import './DoctorSchedulePage.css';

function safeWeek(value: string | null, today: string) {
  try {
    return mondayOf(value ?? today);
  } catch {
    return mondayOf(today);
  }
}
export function DoctorSchedulePage() {
  const [params, setParams] = useSearchParams();
  const today = todayVN();
  const week = safeWeek(params.get('weekStart'), today);
  const currentWeek = mondayOf(today);
  const { data: doctor } = useDoctorMe();
  const room = doctor?.room.trim().replace(/^phòng\s+/i, '');
  const query = useQuery({
    queryKey: ['doctor', 'schedule', week],
    queryFn: ({ signal }) =>
      apiClient.get<DoctorSchedule>(`/api/doctor/schedule?weekStart=${week}`, { signal }),
    retry: false,
  });
  const days = query.data?.days ?? [];
  const booked = days.reduce((total, day) => total + day.total, 0);
  const capacity = days.reduce(
    (total, day) => total + day.slots.reduce((sum, slot) => sum + slot.capacity, 0),
    0,
  );
  const setWeek = (value: string) => setParams({ weekStart: safeWeek(value, today) });
  return (
    <section className="ds-page" aria-labelledby="schedule-title">
      <div className="ds-head">
        <div>
          <h1 id="schedule-title" className="ds-head__title">
            Lịch làm việc theo tuần
          </h1>
          <p className="ds-head__sub">
            Lịch cố định, chỉ xem. {room && `Phòng ${room}, `}Thứ 2 – Thứ 6. Bấm một ngày hoặc ca để
            xem lịch hẹn của ngày đó.
          </p>
        </div>
        {capacity > 0 && (
          <div className="ds-head__right">
            <span className="ds-head__date">
              Đã đặt {booked}/{capacity} chỗ
            </span>
          </div>
        )}
      </div>
      <div className="ds-toolbar">
        <div className="ds-toolbar__group">
          <div className="w-[230px]">
            <BookingDatePicker
              value={week}
              enableYearMonthSelect
              ariaLabel="Chọn ngày để nhảy tới tuần"
              onChange={setWeek}
            />
          </div>
        </div>
        <div className="ds-legend" aria-label="Chú thích trạng thái ca khám">
          {(
            [
              ['#007889', 'Còn chỗ'],
              ['#c77d12', 'Sắp đầy'],
              ['#b43b2a', 'Hết chỗ'],
              ['#83969c', 'Đã qua'],
            ] as const
          ).map(([color, label]) => (
            <span key={label} className="ds-legend__item">
              <span className="ds-legend__dot" style={{ background: color }} aria-hidden="true" />
              {label}
            </span>
          ))}
        </div>
      </div>
      <div className="ds-gcal">
        <div className="ds-gcal__topbar">
          <button
            type="button"
            className="ds-gcal__navbtn ds-gcal__navbtn--prev"
            onClick={() => setWeek(addDays(week, -7))}
          >
            <ChevronLeft size={16} aria-hidden="true" />
            Tuần trước
          </button>
          <div className="ds-gcal__center">
            <span aria-live="polite" className="ds-gcal__range">
              Tuần {formatShortDateVN(week).slice(0, 5)} – {formatShortDateVN(addDays(week, 4))}
            </span>
            {week !== currentWeek && (
              <button type="button" className="ds-gcal__todaylink" onClick={() => setParams({})}>
                Về tuần này
              </button>
            )}
          </div>
          <button
            type="button"
            className="ds-gcal__navbtn ds-gcal__navbtn--next"
            onClick={() => setWeek(addDays(week, 7))}
          >
            Tuần sau
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
        {query.isPending ? (
          <p role="status" className="p-10 text-center text-ink-secondary">
            Đang tải lịch làm việc…
          </p>
        ) : query.error ? (
          <div role="alert" className="p-4">
            <EmptyState
              title="Chưa tải được lịch làm việc"
              description={
                query.error instanceof ApiError
                  ? query.error.message
                  : 'Không thể kết nối. Vui lòng thử lại.'
              }
              action={
                <Button
                  variant="secondary"
                  isLoading={query.isFetching}
                  onClick={() => void query.refetch()}
                >
                  Thử lại
                </Button>
              }
            />
          </div>
        ) : !days.length ? (
          <div className="p-4">
            <EmptyState
              title="Chưa có lịch làm việc"
              description="Tuần này chưa có dữ liệu lịch làm việc. Bạn có thể xem tuần khác."
            />
          </div>
        ) : (
          <div
            className="ds-gcal__grid"
            style={{ '--days': days.length } as CSSProperties}
            role="region"
            aria-label="Lịch làm việc trong tuần"
          >
            <div className="ds-gcal__corner">Khung giờ</div>
            {days.map((day) => (
              <Link
                key={day.date}
                to={`/bac-si/lich-hen?date=${day.date}`}
                aria-label={`Xem lịch hẹn ${formatDateVN(day.date)}`}
                aria-current={day.date === today ? 'date' : undefined}
                className="ds-gcal__dayhead"
                data-today={day.date === today}
              >
                <div>
                  <span className="ds-gcal__dow">{formatDateVN(day.date).split(',')[0]}</span>
                  <span className="ds-gcal__dom">{formatShortDateVN(day.date).slice(0, 5)}</span>
                  {day.date < today && <span className="block text-caption-12">Đã qua</span>}
                </div>
                <span className="ds-pill" data-tone={day.date === today ? 'ARRIVED' : 'MUTED'}>
                  Tổng: {day.total} BN
                </span>
              </Link>
            ))}
            {TIME_SLOTS.map((slot) => (
              <Fragment key={slot}>
                <div className="ds-gcal__time">
                  <span>{slot}</span>
                  <span>{formatTimeSlot(slot)}</span>
                </div>
                {days.map((day) => {
                  const data = day.slots.find((s) => s.timeSlot === slot);
                  if (!data)
                    return (
                      <div key={day.date} className="ds-gcal__cell text-caption-12 text-ink-muted">
                        Không có khung giờ
                      </div>
                    );
                  const state = day.date < today ? 'PASSED' : data.state;
                  const remaining = Math.max(0, data.capacity - data.booked);
                  const pct =
                    data.capacity > 0
                      ? Math.max(0, Math.min(100, Math.round((data.booked / data.capacity) * 100)))
                      : 0;
                  return (
                    <div key={day.date} className="ds-gcal__cell" data-today={day.date === today}>
                      <Link
                        to={`/bac-si/lich-hen?date=${day.date}`}
                        className="ds-gcal__event"
                        data-state={state}
                        data-empty={data.booked === 0}
                        aria-label={`${formatDateVN(day.date)}, khung ${formatTimeSlot(slot)}: ${data.booked} trên ${data.capacity} lượt`}
                      >
                        <div className="ds-gcal__event-top">
                          <span className="ds-gcal__ratio">
                            <span className="ds-gcal__dot" aria-hidden="true" />
                            {data.booked}/{data.capacity}
                          </span>
                          <span className="ds-gcal__state-text">
                            {state === 'PASSED'
                              ? 'Đã qua'
                              : state === 'FULL'
                                ? 'Đã đầy'
                                : `Còn ${remaining} chỗ`}
                          </span>
                        </div>
                        <div className="ds-cap-bar" aria-hidden="true">
                          <div
                            className="ds-cap-bar__fill"
                            data-state={state}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="ds-gcal__event-foot">
                          <span>{data.booked} người bệnh</span>
                          <span className="font-semibold text-brand-ink">Chi tiết →</span>
                        </div>
                      </Link>
                    </div>
                  );
                })}
              </Fragment>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
