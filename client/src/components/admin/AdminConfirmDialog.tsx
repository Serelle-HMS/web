import { type ReactNode, useRef } from 'react';
import { AdminButton } from './AdminButton';
import { AdminDialog } from './AdminDialog';

export interface AdminConfirmDialogProps {
  open: boolean;
  title: string;
  /** Câu giải thích hệ quả của thao tác. */
  children: ReactNode;
  confirmLabel: string;
  /** danger cho thao tác khóa; primary cho thao tác không gây mất quyền. */
  tone?: 'danger' | 'primary';
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function AdminConfirmDialog({ open, ...props }: AdminConfirmDialogProps) {
  // Chỉ dựng nội dung khi mở để con trỏ vào nút Hủy mỗi lần hộp hiện ra.
  return open ? <ConfirmContent {...props} /> : null;
}

function ConfirmContent({
  title,
  children,
  confirmLabel,
  tone = 'danger',
  isLoading = false,
  onConfirm,
  onCancel,
}: Omit<AdminConfirmDialogProps, 'open'>) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  return (
    <AdminDialog
      title={title}
      onClose={isLoading ? undefined : onCancel}
      initialFocusRef={cancelRef}
    >
      <div className="text-admin-body text-admin-text-secondary">{children}</div>
      <div className="flex items-center justify-end gap-3">
        <AdminButton
          ref={cancelRef}
          size="lg"
          className="font-medium"
          disabled={isLoading}
          onClick={onCancel}
        >
          Hủy
        </AdminButton>
        <AdminButton
          size="lg"
          className="font-medium"
          variant={tone === 'danger' ? 'danger-soft' : 'primary'}
          isLoading={isLoading}
          onClick={onConfirm}
        >
          {confirmLabel}
        </AdminButton>
      </div>
    </AdminDialog>
  );
}
