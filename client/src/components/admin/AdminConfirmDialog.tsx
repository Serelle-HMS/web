import { X } from 'lucide-react';
import { type ReactNode, useEffect, useId, useRef } from 'react';
import { AdminButton } from './AdminButton';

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

export function AdminConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  tone = 'danger',
  isLoading = false,
  onConfirm,
  onCancel,
}: AdminConfirmDialogProps) {
  const titleId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  // Đang gửi yêu cầu thì không cho đóng, tránh người dùng tưởng đã hủy được.
  const close = isLoading ? undefined : onCancel;

  useEffect(() => {
    if (open) cancelRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, close]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 font-admin text-admin-text">
      <div
        data-testid="admin-dialog-scrim"
        aria-hidden="true"
        onClick={close}
        className="absolute inset-0 bg-overlay-scrim"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex w-full max-w-[480px] flex-col gap-5 rounded-lg border border-admin-border bg-admin-surface p-8 drop-shadow-admin-dialog"
      >
        <div className="flex items-center justify-between gap-4">
          <h2 id={titleId} className="text-admin-greeting">
            {title}
          </h2>
          <button
            type="button"
            aria-label="Đóng hộp thoại"
            disabled={isLoading}
            onClick={close}
            className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-pill bg-mist disabled:opacity-50"
          >
            <X size={20} strokeWidth={1.75} />
          </button>
        </div>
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
      </div>
    </div>
  );
}
