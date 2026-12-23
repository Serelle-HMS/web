import { Check, ChevronDown, Stethoscope } from 'lucide-react';
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import './DirectorySearch.css';

type SpecialtyOption = { id: number; name: string };

interface SpecialtySelectProps {
  specialties: SpecialtyOption[];
  name?: string;
  defaultValue?: string;
  value?: string;
  onChange?: (value: string) => void;
}

export function SpecialtySelect({ specialties, ...props }: SpecialtySelectProps) {
  return (
    <DirectorySelect
      {...props}
      label="Chuyên khoa"
      icon={<Stethoscope size={19} aria-hidden="true" />}
      options={[
        { value: '', label: 'Tất cả chuyên khoa' },
        ...specialties.map(({ id, name }) => ({ value: String(id), label: name })),
      ]}
    />
  );
}

interface DirectorySelectProps extends Omit<SpecialtySelectProps, 'specialties'> {
  options: readonly { value: string; label: string }[];
  label: string;
  icon: ReactNode;
}

export function DirectorySelect({
  options,
  label,
  icon,
  name,
  defaultValue = '',
  value,
  onChange,
}: DirectorySelectProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLUListElement>(null);
  const [localValue, setLocalValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [menuHeight, setMenuHeight] = useState(300);
  const selected = Math.max(
    0,
    options.findIndex((item) => item.value === (value ?? localValue)),
  );

  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const list = menu.current;
    const option = list?.children[active];
    if (!list || !(option instanceof HTMLElement)) return;
    const top = option.offsetTop;
    const bottom = top + option.offsetHeight;
    if (top < list.scrollTop) list.scrollTop = top;
    else if (bottom > list.scrollTop + list.clientHeight)
      list.scrollTop = bottom - list.clientHeight;
  }, [open, active]);

  function openMenu(index: number) {
    const field = root.current;
    if (field) {
      const viewport = document.documentElement;
      const preferredHeight = Math.min(314, options.length * 43 + 12);
      const rect = field.getBoundingClientRect();
      const available = viewport.clientHeight - rect.bottom - 16;
      const topInset = parseFloat(getComputedStyle(viewport).scrollPaddingTop) || 0;

      if (available < preferredHeight && rect.top > topInset) {
        window.scrollBy({
          top: Math.min(preferredHeight - available, rect.top - topInset),
          behavior: 'instant',
        });
      }

      const remaining = viewport.clientHeight - field.getBoundingClientRect().bottom - 16;
      setMenuHeight(Math.max(48, Math.min(preferredHeight, remaining)));
    }
    setActive(index);
    setOpen(true);
  }

  function choose(index: number) {
    const option = options[index];
    if (option) {
      if (value === undefined) setLocalValue(option.value);
      onChange?.(option.value);
    }
    setOpen(false);
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'Tab') {
      setOpen(false);
      return;
    }
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      return;
    }
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        event.preventDefault();
        if (!open) openMenu(selected);
        else
          setActive((index) =>
            Math.max(0, Math.min(options.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1))),
          );
        break;
      case 'Home':
      case 'End': {
        event.preventDefault();
        const endpoint = event.key === 'Home' ? 0 : options.length - 1;
        if (open) setActive(endpoint);
        else openMenu(endpoint);
        break;
      }
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (open) choose(active);
        else openMenu(selected);
        break;
    }
  }

  return (
    <div className="directory-field specialty-select" ref={root}>
      <span className="directory-field__label" id={id + '-label'}>
        {label}
      </span>
      {name && <input type="hidden" name={name} value={options[selected].value} />}
      <button
        type="button"
        role="combobox"
        className="directory-field__control specialty-select__trigger"
        aria-labelledby={id + '-label ' + id + '-value'}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? id + '-options' : undefined}
        aria-activedescendant={open ? id + '-option-' + active : undefined}
        onClick={() => (open ? setOpen(false) : openMenu(selected))}
        onKeyDown={onKeyDown}
        onBlur={(event) => {
          if (event.relatedTarget && !root.current?.contains(event.relatedTarget)) setOpen(false);
        }}
      >
        {icon}
        <span id={id + '-value'}>{options[selected].label}</span>
        <ChevronDown className="specialty-select__chevron" size={17} aria-hidden="true" />
      </button>
      {open && (
        <ul
          ref={menu}
          className="specialty-select__menu"
          id={id + '-options'}
          role="listbox"
          aria-labelledby={id + '-label'}
          style={{ maxHeight: menuHeight }}
        >
          {options.map((item, index) => (
            <li
              key={item.value}
              role="option"
              id={id + '-option-' + index}
              aria-selected={index === selected}
              data-active={index === active}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(index)}
              onMouseMove={() => setActive(index)}
            >
              <span>{item.label}</span>
              {index === selected && <Check size={17} aria-hidden="true" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
