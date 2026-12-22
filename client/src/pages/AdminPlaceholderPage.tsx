import { Hammer } from 'lucide-react';
import { AdminEmptyState } from '../components/admin/AdminEmptyState';

/** Nội dung tạm cho A1–A7 đến khi ticket giao diện tương ứng được làm. */
export function AdminPlaceholderPage({ ticket }: { ticket: string }) {
  return (
    <AdminEmptyState
      icon={<Hammer size={28} strokeWidth={1.75} />}
      title="Trang đang được xây dựng"
      description={`Nội dung trang này sẽ được hoàn thiện ở ${ticket}.`}
    />
  );
}
