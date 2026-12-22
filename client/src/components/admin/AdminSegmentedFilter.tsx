export interface AdminSegmentedFilterProps<T extends string> {
  /** Ghi trước nhóm nút, ví dụ "Trạng thái". */
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

export function AdminSegmentedFilter<T extends string>({
  label,
  options,
  value,
  onChange,
}: AdminSegmentedFilterProps<T>) {
  return (
    <div className="flex items-center gap-2">
      <span aria-hidden="true" className="text-admin-table-medium text-admin-text-secondary">
        {label}:
      </span>
      <div
        role="group"
        aria-label={label}
        className="flex gap-0.5 rounded-pill border border-admin-border-soft bg-admin-bg p-[3px]"
      >
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(option.value)}
              className={[
                'cursor-pointer rounded-pill border px-[11px] py-[5px] whitespace-nowrap transition-colors',
                selected
                  ? 'border-admin-border bg-admin-surface text-admin-table font-semibold text-admin-text'
                  : 'border-transparent text-admin-table text-admin-text-secondary hover:text-admin-text',
              ].join(' ')}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
