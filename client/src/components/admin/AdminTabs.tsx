import { type KeyboardEvent, useRef } from 'react';

export interface AdminTabsProps<T extends string> {
  /** Tên nhóm tab cho trình đọc màn hình. */
  label: string;
  tabs: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  /** id của vùng nội dung đi kèm. */
  panelId: string;
}

/** Nhóm tab dạng viên thuốc ở đầu trang quản trị, đổi tab được bằng phím mũi tên. */
export function AdminTabs<T extends string>({
  label,
  tabs,
  value,
  onChange,
  panelId,
}: AdminTabsProps<T>) {
  const buttons = useRef(new Map<T, HTMLButtonElement>());

  const onKeyDown = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (step === 0) return;
    event.preventDefault();
    const index = tabs.findIndex((tab) => tab.value === value);
    const next = tabs[(index + step + tabs.length) % tabs.length].value;
    onChange(next);
    buttons.current.get(next)?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      className="flex h-10 gap-1 self-start rounded-pill border border-admin-border bg-admin-surface p-1"
    >
      {tabs.map((tab) => {
        const selected = tab.value === value;
        return (
          <button
            key={tab.value}
            ref={(node) => {
              if (node) buttons.current.set(tab.value, node);
              else buttons.current.delete(tab.value);
            }}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={panelId}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.value)}
            className={[
              'flex cursor-pointer items-center rounded-pill px-4 text-admin-nav whitespace-nowrap transition-colors',
              selected
                ? 'bg-admin-accent font-semibold text-admin-on-accent'
                : 'text-admin-text-secondary hover:text-admin-text',
            ].join(' ')}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
