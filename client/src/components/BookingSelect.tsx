import { Check, ChevronDown } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import './BookingControls.css';

export interface BookingSelectOption {
  value: string;
  label: string;
}

export function BookingSelect({
  name,
  value,
  options,
  placeholder,
  disabled,
  onChange,
  ariaLabel,
}: {
  name?: string;
  value: string;
  options: BookingSelectOption[];
  placeholder: string;
  disabled?: boolean;
  onChange: (nextValue: string) => void;
  ariaLabel?: string;
}) {
  const [open, setOpen] = useState(false);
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

  return (
    <div className="booking-ctrl" ref={rootRef}>
      {name && <input type="hidden" name={name} value={value} />}
      <button
        type="button"
        className="booking-ctrl__trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span
          className={
            selected
              ? 'booking-ctrl__value'
              : 'booking-ctrl__value booking-ctrl__value--placeholder'
          }
        >
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          size={17}
          strokeWidth={2}
          className="booking-ctrl__icon booking-ctrl__icon--chevron"
          aria-hidden="true"
        />
      </button>

      {open && (
        <div className="booking-ctrl__menu" role="listbox" id={listId}>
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
                {isSelected && <Check size={16} strokeWidth={2.2} aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
