import { X } from 'lucide-react';
import { type ReactNode, useEffect } from 'react';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  hideTitle?: boolean;
  children: ReactNode;
  actions?: ReactNode;
  maxWidthClass?: string;
}

export function Modal({
  open,
  onClose,
  title,
  hideTitle = false,
  children,
  actions,
  maxWidthClass = 'max-w-[520px]',
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-overlay-scrim p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={[
          'flex max-h-[calc(100dvh-3rem)] w-full flex-col gap-5 overflow-y-auto rounded-xl border border-line bg-surface p-5 drop-shadow-[0_8px_12px_rgba(30,38,33,0.1)] sm:p-8',
          maxWidthClass,
        ].join(' ')}
      >
        <div className="flex items-center justify-between gap-4">
          <h2 className={hideTitle ? 'sr-only' : 'text-heading-24 text-forest'}>{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="ml-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-mist text-ink transition-colors hover:bg-sage cursor-pointer"
          >
            <X size={20} strokeWidth={1.75} />
          </button>
        </div>
        <div className="text-body-14 text-ink">{children}</div>
        {actions && <div className="flex items-center justify-end gap-3">{actions}</div>}
      </div>
    </div>
  );
}
