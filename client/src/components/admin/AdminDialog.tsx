import { X } from 'lucide-react';
import { type ReactNode, type RefObject, useEffect, useId, useRef } from 'react';

export interface AdminDialogProps {
  title: string;
  /** Bỏ trống khi đang gửi yêu cầu, tránh người dùng tưởng đã hủy được. */
  onClose?: () => void;
  /** Phần tử nhận con trỏ khi hộp mở. */
  initialFocusRef?: RefObject<HTMLElement | null>;
  /** Bề rộng theo khung Figma. */
  maxWidthClass?: string;
  children: ReactNode;
}

/** Khung hộp thoại của cổng quản trị: nền mờ, tiêu đề, nút đóng, phím Esc. */
export function AdminDialog({
  title,
  onClose,
  initialFocusRef,
  maxWidthClass = 'max-w-[480px]',
  children,
}: AdminDialogProps) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    (initialFocusRef?.current ?? closeRef.current)?.focus();
  }, [initialFocusRef]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 font-admin text-admin-text">
      <div
        data-testid="admin-dialog-scrim"
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-overlay-scrim"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`relative flex max-h-full w-full flex-col gap-5 overflow-y-auto rounded-lg border border-admin-border bg-admin-surface p-8 drop-shadow-admin-dialog ${maxWidthClass}`}
      >
        <div className="flex items-center justify-between gap-4">
          <h2 id={titleId} className="text-admin-greeting">
            {title}
          </h2>
          <button
            ref={closeRef}
            type="button"
            aria-label="Đóng hộp thoại"
            disabled={!onClose}
            onClick={onClose}
            className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-pill bg-mist disabled:opacity-50"
          >
            <X size={20} strokeWidth={1.75} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
