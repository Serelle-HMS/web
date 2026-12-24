import { Check, ChevronDown } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import './BookingControls.css';

export interface BookingSelectOption {
  value: string;
  label: string;
}

export function BookingSelect({
  id,
  name,
  value,
  options,
  placeholder,
  disabled,
  onChange,
  ariaLabel,
  size = 'default',
  align = 'left',
  className = '',
}: {
  id?: string;
  name?: string;
  value: string;
  options: BookingSelectOption[];
  placeholder?: string;
  disabled?: boolean;
  onChange: (nextValue: string) => void;
  ariaLabel?: string;
  size?: 'default' | 'compact' | 'xs';
  align?: 'left' | 'right';
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [openAbove, setOpenAbove] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const selected = options.find((opt) => opt.value === value);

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

  const rootClass = [
    'booking-ctrl',
    size === 'compact' ? 'booking-ctrl--compact' : '',
    size === 'xs' ? 'booking-ctrl--xs' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const menuClass = [
    'booking-ctrl__menu',
    openAbove ? 'booking-ctrl__menu--top' : '',
    align === 'right' ? 'booking-ctrl__menu--align-right' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={rootClass} ref={rootRef}>
      {name && <input type="hidden" name={name} value={value} />}
      <button
        id={id}
        type="button"
        className="booking-ctrl__trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => {
          setOpen((prev) => {
            const next = !prev;
            if (next && rootRef.current) {
              const rect = rootRef.current.getBoundingClientRect();
              const spaceBelow = window.innerHeight - rect.bottom;
              setOpenAbove(spaceBelow < 260 && rect.top > spaceBelow);
            }
            return next;
          });
        }}
        onKeyDown={(e) => {
          if (disabled) return;
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            if (!open) {
              setOpen(true);
              return;
            }
            const curIndex = options.findIndex((o) => o.value === value);
            const delta = e.key === 'ArrowDown' ? 1 : -1;
            const nextIdx = (curIndex + delta + options.length) % options.length;
            if (options[nextIdx]) onChange(options[nextIdx].value);
          }
        }}
      >
        <span
          className={
            selected
              ? 'booking-ctrl__value'
              : 'booking-ctrl__value booking-ctrl__value--placeholder'
          }
        >
          {selected ? selected.label : (placeholder ?? 'Chọn')}
        </span>
        <ChevronDown
          size={size === 'xs' ? 15 : 17}
          strokeWidth={2}
          className="booking-ctrl__icon booking-ctrl__icon--chevron"
          aria-hidden="true"
        />
      </button>

      {open && (
        <div className={menuClass} role="listbox" id={listId}>
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                className="booking-ctrl__option"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
              >
                <span>{opt.label}</span>
                {isSelected && <Check size={15} strokeWidth={2.2} aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
