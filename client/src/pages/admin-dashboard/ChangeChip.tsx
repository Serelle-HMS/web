import { AdminChangeChip } from '../../components/admin';
import { formatPercentChange } from '../../lib/numbers';

/** Chip thay đổi so với kỳ trước: tăng xanh ▲, giảm đỏ ▼, không có số để so thì ẩn. */
export function ChangeChip({ value }: { value: number | null }) {
  if (value === null) return null;
  return (
    <AdminChangeChip tone={value > 0 ? 'up' : value < 0 ? 'down' : 'neutral'}>
      {formatPercentChange(value)}
    </AdminChangeChip>
  );
}
