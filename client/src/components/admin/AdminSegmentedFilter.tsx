import type { ReactNode } from 'react';

export interface AdminSegmentedFilterProps<T extends string> {
  /** Ghi trước nhóm nút, ví dụ "Trạng thái". */
  label: string;
  /** icon hiện sau chữ, ví dụ mũi tên của nút mở hộp chọn. */
  options: readonly { value: T; label: string; icon?: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
  /** Khung Figma không ghi nhãn trước nhóm nút; label vẫn là tên nhóm cho trình đọc màn hình. */
  hideLabel?: boolean;
}

export function AdminSegmentedFilter<T extends string>({
  label,
  options,
  value,
  onChange,
  hideLabel = false,
}: AdminSegmentedFilterProps<T>) {
  return (
    <div className="flex items-center gap-2">
      {!hideLabel && (
        <span aria-hidden="true" className="text-admin-table-medium text-admin-text-secondary">
          {label}:
        </span>
      )}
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
                option.icon ? 'flex items-center gap-1 pr-[9px]' : '',
                selected
                  ? 'border-admin-border bg-admin-surface text-admin-table font-semibold text-admin-text'
                  : 'border-transparent text-admin-table text-admin-text-secondary hover:text-admin-text',
              ].join(' ')}
            >
              {option.label}
              {option.icon}
            </button>
          );
        })}
      </div>
    </div>
  );
}
