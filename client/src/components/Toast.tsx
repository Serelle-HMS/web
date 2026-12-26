import { AlertTriangle, Check, Info, X } from 'lucide-react';
import { createContext, type ReactNode, useCallback, useContext, useState } from 'react';

export type ToastTone = 'success' | 'info' | 'warning' | 'error' | 'danger';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastItem {
  id: number;
  title: string;
  description?: string;
  tone: ToastTone;
  action?: ToastAction;
}

interface ToastContextValue {
  showToast: (toast: Omit<ToastItem, 'id'>) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const TONE_BADGES: Record<ToastTone, { bg: string; icon: ReactNode }> = {
  success: {
    bg: 'bg-success-bg text-success-text',
    icon: <Check size={18} strokeWidth={1.75} />,
  },
  info: {
    bg: 'bg-sage text-forest',
    icon: <Info size={18} strokeWidth={1.75} />,
  },
  warning: {
    bg: 'bg-warning-bg text-warning-text',
    icon: <AlertTriangle size={18} strokeWidth={1.75} />,
  },
  error: {
    bg: 'bg-danger-bg text-danger-text',
    icon: <AlertTriangle size={18} strokeWidth={1.75} />,
  },
  danger: {
    bg: 'bg-danger-bg text-danger-text',
    icon: <AlertTriangle size={18} strokeWidth={1.75} />,
  },
};

export function Toast({ item, onClose }: { item: ToastItem; onClose: (id: number) => void }) {
  const badge = TONE_BADGES[item.tone];
  return (
    <div
      role="status"
      className="flex w-full items-start gap-3 rounded-lg border border-line bg-surface p-4 drop-shadow-[0_8px_12px_rgba(30,38,33,0.1)]"
    >
      <div
        className={[
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
          badge.bg,
        ].join(' ')}
      >
        {badge.icon}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <p className="text-title-16 text-ink">{item.title}</p>
        {item.description && <p className="text-body-14 text-ink-secondary">{item.description}</p>}
        {item.action && (
          <button
            type="button"
            onClick={() => {
              item.action?.onClick();
              onClose(item.id);
            }}
            className="inline-flex h-8 w-fit items-center pr-1 text-body-14-medium text-forest hover:underline cursor-pointer"
          >
            {item.action.label}
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={() => onClose(item.id)}
        aria-label="Đóng thông báo"
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink-secondary transition-colors hover:bg-mist hover:text-ink cursor-pointer"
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
      window.setTimeout(() => dismiss(id), 4500);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed right-3 top-3 z-50 flex w-[min(420px,calc(100vw-24px))] flex-col gap-3 sm:right-6 sm:top-6">
        {items.map((item) => (
          <Toast key={item.id} item={item} onClose={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// Hook useToast đặt cùng ToastProvider để gom toàn bộ ngữ cảnh thông báo nổi vào một module.
// eslint-disable-next-line react-refresh/only-export-components
export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast phải được gọi bên trong ToastProvider');
  }
  return ctx;
}
