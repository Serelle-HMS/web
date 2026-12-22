import { AdminButton } from './AdminButton';

/** Phần thân khung bảng khi chưa có dữ liệu: đang tải, hoặc tải lỗi kèm nút thử lại. */
export function AdminLoadError({ error, onRetry }: { error: Error | null; onRetry: () => void }) {
  if (error) {
    return (
      <div className="flex flex-col items-center gap-3 border-t border-admin-border-soft p-12">
        <p role="alert">{error.message}</p>
        <AdminButton size="lg" onClick={onRetry}>
          Thử lại
        </AdminButton>
      </div>
    );
  }
  return (
    <p
      role="status"
      className="border-t border-admin-border-soft p-12 text-center text-admin-text-secondary"
    >
      Đang tải danh sách…
    </p>
  );
}
