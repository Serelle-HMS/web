import { ChevronDown } from 'lucide-react';

export interface AdminSelectFilterProps {
  /** Ghi trước giá trị đang chọn, ví dụ "Chuyên khoa". */
  label: string;
  options: readonly { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  /** Chữ hiện trên nút khi khung Figma không ghi theo dạng "Nhãn: giá trị". */
  text?: string;
}

/** Bộ lọc thả xuống trên thanh công cụ: hiện "Nhãn: giá trị", bấm vào mở ô chọn của trình duyệt. */
export function AdminSelectFilter({
  label,
  options,
  value,
  onChange,
  text,
}: AdminSelectFilterProps) {
  const current = options.find((option) => option.value === value) ?? options[0];

  return (
    <div className="relative flex h-[34px] items-center gap-2 rounded-pill border border-admin-border bg-admin-surface pr-3 pl-3.5 focus-within:border-admin-accent">
      <span
        aria-hidden="true"
        className="max-w-[180px] truncate text-admin-table text-admin-text-secondary"
      >
        {text ?? `${label}: ${current?.label}`}
      </span>
      <ChevronDown size={14} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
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
