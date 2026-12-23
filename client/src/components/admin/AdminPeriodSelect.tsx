import { ChevronDown } from 'lucide-react';

export interface AdminPeriodSelectProps<T extends string> {
  /** Tên đọc cho trình đọc màn hình, vì ô chỉ hiện giá trị. */
  ariaLabel: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** "Admin/Period select" trong Figma: ô chọn kỳ nhỏ ở góc thẻ, bấm vào mở ô chọn của trình duyệt. */
export function AdminPeriodSelect<T extends string>({
  ariaLabel,
  options,
  value,
  onChange,
}: AdminPeriodSelectProps<T>) {
  const current = options.find((option) => option.value === value) ?? options[0];

  return (
    <div className="relative flex h-[26px] shrink-0 items-center gap-1.5 rounded-pill border border-admin-border bg-admin-surface pr-2 pl-2.5 focus-within:border-admin-accent">
      <span
        aria-hidden="true"
        className="text-admin-label whitespace-nowrap text-admin-text-secondary"
      >
        {current?.label}
      </span>
      <ChevronDown size={14} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        className="absolute inset-0 w-full cursor-pointer appearance-none opacity-0"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
