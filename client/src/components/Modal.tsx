import { X } from 'lucide-react';
import { type ReactNode, useEffect } from 'react';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  actions?: ReactNode;
  maxWidthClass?: string;
}

export function Modal({
  open,
  onClose,
  title,
  children,
  actions,
  maxWidthClass = 'max-w-[560px]',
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
          'w-full rounded-lg border border-line bg-surface p-8 shadow-lg',
          maxWidthClass,
        ].join(' ')}
      >
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="font-display text-[24px] leading-[32px] font-normal text-forest">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="flex h-10 w-10 items-center justify-center rounded-md text-ink-secondary hover:bg-sage-50 cursor-pointer"
          >
            <X size={20} strokeWidth={1.75} />
          </button>
        </div>
        <div className="text-[14px] leading-[22px] text-ink">{children}</div>
        {actions && <div className="mt-6 flex items-center justify-end gap-3">{actions}</div>}
      </div>
    </div>
  );
}
