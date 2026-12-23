import { ChevronDown, ChevronsUpDown, ChevronUp } from 'lucide-react';
import type { Key, ReactNode } from 'react';

export interface AdminColumn<T> {
  key: string;
  header: string;
  /** Bề rộng nội dung theo Figma (px). Bỏ trống cho cột chiếm phần còn lại. */
  width?: number;
  sortable?: boolean;
  align?: 'right';
  /** Đệm thêm bên phải (px) cho cột mà khung Figma chừa lề riêng, ví dụ cột tiền. */
  endPadding?: number;
  /** Ẩn chữ tiêu đề trên màn hình (cột nút thao tác) nhưng vẫn đọc được bằng trình đọc màn hình. */
  hideHeader?: boolean;
  render: (row: T) => ReactNode;
}

export interface AdminSort {
  key: string;
  direction: 'asc' | 'desc';
}

export interface AdminTableProps<T> {
  /** Tên bảng cho trình đọc màn hình. */
  label: string;
  columns: AdminColumn<T>[];
  rows: T[];
  rowKey: (row: T) => Key;
  sort?: AdminSort;
  onSortChange?: (key: string) => void;
  /** Chiều cao dòng theo khung Figma (px). */
  rowHeight?: number;
}

// Figma: hai cột cách nhau 14 px, mép bảng 20 px.
const CELL_PADDING = 7;
const EDGE_PADDING = 20;

export function AdminTable<T>({
  label,
  columns,
  rows,
  rowKey,
  sort,
  onSortChange,
  rowHeight = 68,
}: AdminTableProps<T>) {
  const cellStyle = (index: number) => ({
    paddingLeft: index === 0 ? EDGE_PADDING : CELL_PADDING,
    paddingRight: index === columns.length - 1 ? EDGE_PADDING : CELL_PADDING,
  });
  // Bề rộng cột theo Figma đã gồm phần đệm thêm nên chỉ cộng vào ô, không cộng vào cột.
  const paddedStyle = (index: number) => {
    const style = cellStyle(index);
    return { ...style, paddingRight: style.paddingRight + (columns[index]?.endPadding ?? 0) };
  };
  const alignClass = (column: AdminColumn<T>) =>
    column.align === 'right' ? 'text-right' : 'text-left';

  return (
    <table aria-label={label} className="w-full table-fixed border-collapse">
      <colgroup>
        {columns.map((column, index) => {
          const { paddingLeft, paddingRight } = cellStyle(index);
          return (
            <col
              key={column.key}
              style={
                column.width === undefined
                  ? undefined
                  : { width: column.width + paddingLeft + paddingRight }
              }
            />
          );
        })}
      </colgroup>
      <thead>
        <tr className="h-10 border-y border-admin-border-soft bg-admin-bg">
          {columns.map((column, index) => {
            const direction = sort?.key === column.key ? sort.direction : undefined;
            const SortIcon =
              direction === 'asc' ? ChevronUp : direction === 'desc' ? ChevronDown : ChevronsUpDown;
            return (
              <th
                key={column.key}
                scope="col"
                aria-sort={
                  direction === 'asc'
                    ? 'ascending'
                    : direction === 'desc'
                      ? 'descending'
                      : undefined
                }
                style={paddedStyle(index)}
                className={`text-admin-table-medium text-admin-text-secondary ${alignClass(column)}`}
              >
                {column.hideHeader ? (
                  <span className="sr-only">{column.header}</span>
                ) : column.sortable && onSortChange ? (
                  <button
                    type="button"
                    onClick={() => onSortChange(column.key)}
                    className="inline-flex cursor-pointer items-center gap-[5px] whitespace-nowrap hover:text-admin-text"
                  >
                    {column.header}
                    <SortIcon
                      size={12}
                      strokeWidth={1.75}
                      aria-hidden="true"
                      className={direction ? '' : 'opacity-50'}
                    />
                  </button>
                ) : (
                  column.header
                )}
              </th>
            );
          })}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr
            key={rowKey(row)}
            style={{ height: rowHeight }}
            className="border-b border-admin-border-soft last:border-b-0"
          >
            {columns.map((column, index) => (
              <td
                key={column.key}
                style={paddedStyle(index)}
                className={`truncate text-admin-body ${alignClass(column)}`}
              >
                {column.render(row)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
