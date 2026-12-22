import { Search } from 'lucide-react';

export interface AdminSearchInputProps {
  /** Vừa là chữ gợi ý vừa là tên cho trình đọc màn hình. */
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Bề rộng theo khung Figma. */
  widthClass?: string;
}

/** Ô tìm gọn trên thanh công cụ của bảng quản trị. */
export function AdminSearchInput({
  label,
  value,
  onChange,
  widthClass = 'w-[236px]',
}: AdminSearchInputProps) {
  return (
    <div
      className={`flex h-[34px] ${widthClass} items-center gap-2 rounded-pill border border-admin-border bg-admin-surface pr-3 pl-3.5 focus-within:border-admin-accent`}
    >
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        maxLength={100}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-w-0 flex-1 bg-transparent text-admin-table outline-none placeholder:text-admin-text-secondary [&::-webkit-search-cancel-button]:hidden"
      />
      <Search size={15} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
    </div>
  );
}
