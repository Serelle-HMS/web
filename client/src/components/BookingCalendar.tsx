import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import {
  addDays,
  dayjs,
  formatShortDateVN,
  isWeekday,
  isWithinBookingWindow,
  todayVN,
} from '../lib/time';

interface BookingCalendarProps {
  value: string | null;
  onChange: (date: string) => void;
}

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

export function BookingCalendar({ value, onChange }: BookingCalendarProps) {
  const today = todayVN();
  const maxDate = addDays(today, 30);
  const [month, setMonth] = useState(() =>
    (value && isWithinBookingWindow(value) ? value : today).slice(0, 7),
  );
  const first = dayjs(`${month}-01`);
  const offset = (first.day() + 6) % 7;
  const days = Array.from({ length: first.daysInMonth() }, (_, index) =>
    first.date(index + 1).format('YYYY-MM-DD'),
  );
  const previousMonth = first.subtract(1, 'month').format('YYYY-MM');
  const nextMonth = first.add(1, 'month').format('YYYY-MM');

  return (
    <section aria-label="Chọn ngày khám" className="rounded-lg border border-line bg-surface p-6">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-title-18 text-forest">Tháng {first.format('MM/YYYY')}</h2>
        <div className="flex gap-2">
          <button
            type="button"
            aria-label="Tháng trước"
            disabled={previousMonth < today.slice(0, 7)}
            onClick={() => setMonth(previousMonth)}
            className="rounded-full p-2 text-forest hover:bg-sage disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            type="button"
            aria-label="Tháng sau"
            disabled={nextMonth > maxDate.slice(0, 7)}
            onClick={() => setMonth(nextMonth)}
            className="rounded-full p-2 text-forest hover:bg-sage disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-2 text-center">
        {WEEKDAYS.map((weekday) => (
          <div key={weekday} className="py-2 text-caption-12-medium text-ink-secondary">
            {weekday}
          </div>
        ))}
        {Array.from({ length: offset }, (_, index) => (
          <span aria-hidden="true" key={`empty-${index}`} />
        ))}
        {days.map((date) => {
          const selectable = isWithinBookingWindow(date) && isWeekday(date);
          const selected = value === date;
          return (
            <button
              key={date}
              type="button"
              aria-label={`${formatShortDateVN(date)}${date === today ? ' (hôm nay)' : ''}`}
              aria-pressed={selected}
              disabled={!selectable}
              onClick={() => onChange(date)}
              className={`min-h-12 rounded-md border text-body-14-medium transition-colors ${selected ? 'border-forest bg-sage text-forest' : date === today ? 'border-forest bg-surface text-forest' : 'border-line bg-surface text-ink'} disabled:cursor-not-allowed disabled:border-transparent disabled:bg-mist disabled:text-ink-muted`}
            >
              {Number(date.slice(-2))}
            </button>
          );
        })}
      </div>
    </section>
  );
}
