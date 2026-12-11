import { useQueries, useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, UserRound } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import type { DateInfo, DoctorCard, SlotInfo, Specialty } from '../api/types';
import { BookingSummary, TimeSlot, type TimeSlotVisualState } from '../components';
import { dayjs, formatDateVN, formatTimeSlot, todayVN } from '../lib/time';
import { BookingBack, BookingFrame, BookingMessage } from './BookingFrame';

const slotStates: Record<SlotInfo['state'], TimeSlotVisualState> = {
  AVAILABLE: 'available',
  ALMOST_FULL: 'almost-full',
  FULL: 'full',
  PASSED: 'passed',
};
const weekdays = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

function BookingCalendar({
  dates,
  date,
  onSelect,
}: {
  dates: Map<string, DateInfo>;
  date: string;
  onSelect: (value: string) => void;
}) {
  const [month, setMonth] = useState(() => dayjs(date || todayVN()).startOf('month'));
  const start = month.subtract((month.day() + 6) % 7, 'day');
  const days = Array.from(
    { length: Math.ceil((((month.day() + 6) % 7) + month.daysInMonth()) / 7) * 7 },
    (_, i) => start.add(i, 'day'),
  );
  const keys = [...dates.keys()].sort();
  const monthKey = month.format('YYYY-MM');
  return (
    <div className="booking-panel booking-schedule-glass booking-calendar-panel">
      <h2>Chọn ngày khám</h2>
      <div className="booking-calendar-month flex items-center justify-between">
        <button
          type="button"
          className="booking-day px-2"
          aria-label="Tháng trước"
          disabled={!keys[0] || keys[0].slice(0, 7) >= monthKey}
          onClick={() => setMonth(month.subtract(1, 'month'))}
        >
          <ChevronLeft size={18} />
        </button>
        <p className="text-center font-semibold">Tháng {month.format('M, YYYY')}</p>
        <button
          type="button"
          className="booking-day px-2"
          aria-label="Tháng sau"
          disabled={!keys.at(-1) || keys.at(-1)!.slice(0, 7) <= monthKey}
          onClick={() => setMonth(month.add(1, 'month'))}
        >
          <ChevronRight size={18} />
        </button>
      </div>
      <div className="booking-dates">
        {weekdays.map((label) => (
          <span className="booking-muted text-center" key={label}>
            {label}
          </span>
        ))}
        {days.map((day) => {
          const key = day.format('YYYY-MM-DD');
          return (
            <button
              type="button"
              className="booking-day"
              key={key}
              aria-label={formatDateVN(key)}
              aria-pressed={date === key}
              disabled={day.month() !== month.month() || !dates.get(key)?.selectable}
              onClick={() => onSelect(key)}
            >
              {day.date()}
            </button>
          );
        })}
      </div>
      <p className="booking-muted mt-3">Chọn ngày còn lịch để xem bác sĩ và khung giờ.</p>
    </div>
  );
}

export function BookingSchedulePage() {
  const [params, setParams] = useSearchParams();
  const specialtyId = Number(params.get('specialtyId'));
  const date = params.get('date') ?? '';
  const doctorId = Number(params.get('doctorId'));
  const timeSlot = params.get('timeSlot') ?? '';
  const validId = Number.isSafeInteger(specialtyId) && specialtyId > 0;
  const specialties = useQuery({
    queryKey: ['specialties'],
    queryFn: () => api.get<Specialty[]>('/api/specialties'),
    enabled: validId,
    retry: false,
  });
  const specialty = specialties.data?.find((item) => item.id === specialtyId);
  const doctors = useQuery({
    queryKey: ['specialties', specialtyId, 'doctors'],
    queryFn: () => api.get<DoctorCard[]>(`/api/specialties/${specialtyId}/doctors`),
    enabled: Boolean(specialty),
    retry: false,
  });
  const doctorList = doctors.data ?? [];
  const availability = useQueries({
    queries: doctorList.map((doctor) => ({
      queryKey: ['doctors', doctor.id, 'dates'],
      queryFn: () => api.get<DateInfo[]>(`/api/doctors/${doctor.id}/dates`),
      retry: false,
    })),
  });
  const dates = new Map<string, DateInfo>();
  for (const query of availability)
    for (const item of query.data ?? []) {
      if (!dates.get(item.date)?.selectable) dates.set(item.date, item);
    }
  const onDate = doctorList.filter((_, i) =>
    availability[i].data?.some((item) => item.date === date && item.selectable),
  );
  const doctor = onDate.find((item) => item.id === doctorId);
  const slots = useQuery({
    queryKey: ['doctors', doctorId, 'slots', date],
    queryFn: () =>
      api.get<SlotInfo[]>(`/api/doctors/${doctorId}/slots?date=${encodeURIComponent(date)}`),
    enabled: Boolean(doctor),
    retry: false,
  });
  const selected = slots.data?.find(
    (slot) =>
      slot.timeSlot === timeSlot && (slot.state === 'AVAILABLE' || slot.state === 'ALMOST_FULL'),
  );
  const set = (values: Record<string, string>) =>
    setParams({ specialtyId: String(specialtyId), ...values }, { replace: true });
  const waiting =
    validId &&
    (specialties.isPending ||
      (Boolean(specialty) && doctors.isPending) ||
      availability.some((query) => query.isPending));
  const failed =
    specialties.error ?? doctors.error ?? availability.find((query) => query.isError)?.error;
  return (
    <BookingFrame title="Chọn lịch khám" subtitle={specialty?.name} step={2}>
      {!validId || (!waiting && !failed && !specialty) ? (
        <div className="booking-panel">
          <p>Vui lòng chọn chuyên khoa trước.</p>
          <div className="booking-actions">
            <BookingBack to="/dat-lich/chuyen-khoa">Chọn chuyên khoa</BookingBack>
          </div>
        </div>
      ) : waiting || failed ? (
        <BookingMessage
          loading={waiting}
          error={failed}
          onRetry={() => {
            if (specialties.isError) void specialties.refetch();
            if (doctors.isError) void doctors.refetch();
            availability.filter((q) => q.isError).forEach((q) => void q.refetch());
          }}
        />
      ) : (
        <div className="booking-columns">
          <div className="booking-schedule-board">
            <BookingCalendar dates={dates} date={date} onSelect={(value) => set({ date: value })} />
            <div className="booking-panel booking-stack booking-schedule-doctors">
              <h2>Bác sĩ</h2>
              {!date ? (
                <p className="booking-muted">Chọn ngày khám để xem bác sĩ còn lịch.</p>
              ) : onDate.length === 0 ? (
                <p className="booking-muted">Ngày này hiện không có bác sĩ khả dụng.</p>
              ) : (
                onDate.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="booking-choice"
                    aria-pressed={doctor?.id === item.id}
                    onClick={() => set({ date, doctorId: String(item.id) })}
                  >
                    {item.avatarUrl ? (
                      <img src={item.avatarUrl} alt="" width={48} height={54} loading="lazy" />
                    ) : (
                      <UserRound size={22} aria-hidden="true" />
                    )}
                    <span>
                      <strong>
                        {item.title} {item.fullName}
                      </strong>
                      <span className="booking-muted block">{specialty?.name}</span>
                    </span>
                  </button>
                ))
              )}
            </div>
            <div className="booking-panel booking-stack booking-schedule-glass booking-time-panel">
              <h2>Chọn khung giờ</h2>
              {!doctor ? (
                <p className="booking-muted">Chọn ngày và bác sĩ để xem các khung giờ còn chỗ.</p>
              ) : slots.isPending || slots.isError ? (
                <BookingMessage
                  loading={slots.isPending}
                  error={slots.error}
                  onRetry={() => void slots.refetch()}
                />
              ) : slots.data?.length ? (
                <div className="booking-time">
                  {slots.data.map((slot) => (
                    <TimeSlot
                      key={slot.timeSlot}
                      timeRange={formatTimeSlot(slot.timeSlot)}
                      state={selected === slot ? 'selected' : slotStates[slot.state]}
                      subtitle={
                        slot.state === 'AVAILABLE' || slot.state === 'ALMOST_FULL'
                          ? `Còn ${slot.remaining} chỗ`
                          : undefined
                      }
                      onClick={() =>
                        set({ date, doctorId: String(doctor.id), timeSlot: slot.timeSlot })
                      }
                    />
                  ))}
                </div>
              ) : (
                <p className="booking-muted">Bác sĩ chưa có khung giờ cho ngày này.</p>
              )}
              {doctor && selected ? (
                <Link
                  className="booking-button"
                  to={`/dat-lich/xac-nhan?${new URLSearchParams({ specialtyId: String(specialtyId), doctorId: String(doctor.id), date, timeSlot: selected.timeSlot })}`}
                >
                  Tiếp tục
                </Link>
              ) : (
                <button type="button" className="booking-button" disabled>
                  Tiếp tục
                </button>
              )}
            </div>
            <div className="booking-actions booking-schedule-back">
              <BookingBack to={`/dat-lich/chuyen-khoa?specialtyId=${specialtyId}`} />
            </div>
          </div>
          <BookingSummary
            specialtyName={specialty?.name}
            doctorName={doctor && `${doctor.title} ${doctor.fullName}`}
            dateLabel={date && dates.get(date)?.selectable ? formatDateVN(date) : null}
            timeSlotLabel={selected && formatTimeSlot(selected.timeSlot)}
            hideRoom
            price={specialty?.price}
          />
        </div>
      )}
    </BookingFrame>
  );
}
