import { X } from 'lucide-react';
import { type ReactNode, useEffect, useRef } from 'react';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  actions?: ReactNode;
  maxWidthClass?: string;
}

export function PatientModal({
  open,
  onClose,
  title,
  children,
  actions,
  maxWidthClass = 'max-w-[520px]',
}: ModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!open) return;
    const element = dialog.current;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    element?.showModal?.();
    return () => {
      element?.close?.();
      document.body.style.overflow = overflow;
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
    };
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={dialog}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none items-center justify-center bg-overlay-scrim p-3 open:flex backdrop:bg-transparent sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={[
          'flex w-full max-h-[calc(100dvh-32px)] flex-col gap-5 overflow-y-auto rounded-xl border border-line bg-surface p-5 sm:p-8 drop-shadow-[0_8px_12px_rgba(30,38,33,0.1)]',
          maxWidthClass,
        ].join(' ')}
      >
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-heading-24 text-forest">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-mist text-ink transition-colors hover:bg-sage cursor-pointer"
          >
            <X size={20} strokeWidth={1.75} />
          </button>
        </div>
        <div className="text-body-14 text-ink">{children}</div>
        {actions && <div className="flex flex-wrap items-center justify-end gap-3">{actions}</div>}
      </div>
    </dialog>
  );
}
