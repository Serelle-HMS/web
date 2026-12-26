import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { dayjs, formatDateVN, formatShortDateVN, isWeekday } from '../lib/time';
import './BookingControls.css';

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

type CalView = 'days' | 'months' | 'years';

export function BookingDatePicker({
  name,
  value,
  selectableDates,
  enableYearMonthSelect = false,
  weekdaysOnly = false,
  minDate,
  maxDate,
  disabled,
  placeholder = 'Chọn ngày',
  ariaLabel,
  onChange,
}: {
  name?: string;
  value: string;
  selectableDates?: string[];
  enableYearMonthSelect?: boolean;
  weekdaysOnly?: boolean;
  minDate?: string;
  maxDate?: string;
  disabled?: boolean;
  placeholder?: string;
  ariaLabel?: string;
  onChange: (nextDate: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [openAbove, setOpenAbove] = useState(false);
  const [calView, setCalView] = useState<CalView>('days');
  const availableSet = selectableDates ? new Set(selectableDates) : null;
  const initialMonth = dayjs(value || selectableDates?.[0] || '1995-01-01').startOf('month');
  const [viewMonth, setViewMonth] = useState(initialMonth);
  const [previousValue, setPreviousValue] = useState(value);
  const rootRef = useRef<HTMLDivElement>(null);

  if (previousValue !== value) {
    setPreviousValue(value);
    if (value) setViewMonth(dayjs(value).startOf('month'));
  }

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (e.target instanceof Node && !rootRef.current?.contains(e.target)) setOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const startOfMonth = viewMonth.startOf('month');
  const daysInMonth = viewMonth.daysInMonth();
  const startOffset = (startOfMonth.day() + 6) % 7;

  const cells: (string | null)[] = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(startOfMonth.date(d).format('YYYY-MM-DD'));
  }

  const currentYear = dayjs().year();
  const minYear = minDate ? dayjs(minDate).year() : 1930;
  const maxYear = maxDate
    ? Math.max(currentYear, dayjs(maxDate).year())
    : Math.max(currentYear, value ? dayjs(value).year() : currentYear);
  const years = Array.from({ length: Math.max(1, maxYear - minYear + 1) }, (_, idx) => maxYear - idx);

  return (
    <div className="booking-ctrl" ref={rootRef}>
      {name && <input type="hidden" name={name} value={value} />}
      <button
        type="button"
        className="booking-ctrl__trigger"
        aria-expanded={open}
        aria-label={ariaLabel ?? (enableYearMonthSelect ? 'Chọn ngày sinh' : 'Chọn ngày khám')}
        disabled={disabled}
        onClick={() => {
          if (!open && rootRef.current) {
            const rect = rootRef.current.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;
            setOpenAbove(spaceBelow < 340 && rect.top > spaceBelow);
            setCalView('days');
          }
          setOpen(!open);
        }}
      >
        <span
          className={
            value ? 'booking-ctrl__value' : 'booking-ctrl__value booking-ctrl__value--placeholder'
          }
        >
          {value ? (enableYearMonthSelect ? formatShortDateVN(value) : formatDateVN(value)) : placeholder}
        </span>
        <CalendarDays size={17} strokeWidth={1.85} className="booking-ctrl__icon" aria-hidden="true" />
      </button>

      {open && (
        <div
          className={openAbove ? 'booking-cal booking-cal--top' : 'booking-cal'}
          role="dialog"
          aria-label="Lịch chọn ngày"
        >
          <div className="booking-cal__head">
            <button
              type="button"
              className="booking-cal__nav"
              aria-label="Tháng trước"
              onClick={() => setViewMonth((m) => m.subtract(1, calView === 'years' ? 'year' : 'month'))}
            >
              <ChevronLeft size={17} />
            </button>

            {enableYearMonthSelect ? (
              <div className="booking-cal__pickers">
                <button
                  type="button"
                  className="booking-cal__pill"
                  aria-pressed={calView === 'months'}
                  onClick={() => setCalView(calView === 'months' ? 'days' : 'months')}
                >
                  <span>Tháng {viewMonth.format('M')}</span>
                  <ChevronDown size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="booking-cal__pill"
                  aria-pressed={calView === 'years'}
                  onClick={() => setCalView(calView === 'years' ? 'days' : 'years')}
                >
                  <span>{viewMonth.format('YYYY')}</span>
                  <ChevronDown size={14} aria-hidden="true" />
                </button>
              </div>
            ) : (
              <span className="booking-cal__title">
                Tháng {viewMonth.format('M')}, {viewMonth.format('YYYY')}
              </span>
            )}

            <button
              type="button"
              className="booking-cal__nav"
              aria-label="Tháng sau"
              onClick={() => setViewMonth((m) => m.add(1, calView === 'years' ? 'year' : 'month'))}
            >
              <ChevronRight size={17} />
            </button>
          </div>

          {calView === 'months' ? (
            <div className="booking-cal__grid-3">
              {Array.from({ length: 12 }, (_, m) => (
                <button
                  key={m}
                  type="button"
                  aria-selected={viewMonth.month() === m}
                  className="booking-cal__cell-btn"
                  onClick={() => {
                    setViewMonth((cur) => cur.month(m));
                    setCalView('days');
                  }}
                >
                  Tháng {m + 1}
                </button>
              ))}
            </div>
          ) : calView === 'years' ? (
            <div className="booking-cal__grid-3 booking-cal__grid-scroll">
              {years.map((y) => (
                <button
                  key={y}
                  type="button"
                  aria-selected={viewMonth.year() === y}
                  className="booking-cal__cell-btn"
                  onClick={() => {
                    setViewMonth((cur) => cur.year(y));
                    setCalView('days');
                  }}
                >
                  {y}
                </button>
              ))}
            </div>
          ) : (
            <>
              <div className="booking-cal__weekdays" aria-hidden="true">
                {WEEKDAYS.map((w) => (
                  <span key={w}>{w}</span>
                ))}
              </div>
              <div className="booking-cal__days">
                {cells.map((dateStr, idx) => {
                  if (!dateStr) return <span key={`empty-${idx}`} />;
                  const isSelectable = availableSet
                    ? availableSet.has(dateStr)
                    : (!minDate || dateStr >= minDate) &&
                      (!maxDate || dateStr <= maxDate) &&
                      (!weekdaysOnly || isWeekday(dateStr));
                  const isSelected = dateStr === value;
                  return (
                    <button
                      key={dateStr}
                      type="button"
                      disabled={!isSelectable}
                      aria-selected={isSelected}
                      className="booking-cal__day"
                      onClick={() => {
                        onChange(dateStr);
                        setOpen(false);
                      }}
                    >
                      {dayjs(dateStr).date()}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
