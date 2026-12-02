import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { createContext, type ReactNode, useCallback, useContext, useState } from 'react';

export type ToastTone = 'success' | 'info' | 'error';

export interface ToastItem {
  id: number;
  title: string;
  description?: string;
  tone: ToastTone;
}

interface ToastContextValue {
  showToast: (toast: Omit<ToastItem, 'id'>) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const TONE_STYLES: Record<ToastTone, { border: string; icon: ReactNode }> = {
  success: {
    border: 'border-success-text/30',
    icon: <CheckCircle2 size={20} strokeWidth={1.75} className="shrink-0 text-success-text" />,
  },
  info: {
    border: 'border-jade/30',
    icon: <Info size={20} strokeWidth={1.75} className="shrink-0 text-jade" />,
  },
  error: {
    border: 'border-danger-text/30',
    icon: <XCircle size={20} strokeWidth={1.75} className="shrink-0 text-danger-text" />,
  },
};

export function Toast({ item, onClose }: { item: ToastItem; onClose: (id: number) => void }) {
  const style = TONE_STYLES[item.tone];
  return (
    <div
      role="status"
      className={[
        'flex w-[380px] items-start gap-3 rounded-lg border bg-surface p-4 shadow-md',
        style.border,
      ].join(' ')}
    >
      {style.icon}
      <div className="min-w-0 flex-1">
        <p className="text-[14px] leading-[22px] font-semibold text-ink">{item.title}</p>
        {item.description && (
          <p className="mt-0.5 text-[14px] leading-[22px] text-ink-secondary">{item.description}</p>
        )}
      </div>
      <button
        type="button"
        onClick={() => onClose(item.id)}
        aria-label="Đóng thông báo"
        className="text-ink-muted hover:text-ink cursor-pointer"
      >
        <X size={16} strokeWidth={1.75} />
      </button>
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setItems((prev) => [...prev, { ...toast, id }]);
      window.setTimeout(() => dismiss(id), 4000);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed right-6 top-6 z-50 flex flex-col gap-3">
        {items.map((item) => (
          <Toast key={item.id} item={item} onClose={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast phải được gọi bên trong ToastProvider');
  }
  return ctx;
}
