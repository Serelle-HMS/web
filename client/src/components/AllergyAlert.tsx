import { AlertTriangle, ShieldCheck } from 'lucide-react';

export type AllergyStatus = 'NONE' | 'HAS' | 'UNDECLARED';

export interface AllergyAlertProps {
  status: AllergyStatus;
  note?: string | null;
  /** Cho phép tùy chỉnh câu hiển thị (ví dụ D6 thêm chú thích "bệnh nhân tự khai trong hồ sơ"). */
  message?: string;
  className?: string;
}

export function AllergyAlert({ status, note, message, className = '' }: AllergyAlertProps) {
  if (status === 'HAS') {
    const text = message ?? (note?.trim() || 'Có dị ứng');
    return (
      <div
        className={[
          'flex items-center gap-2.5 rounded-md bg-danger-bg px-4 py-3 text-body-14-medium text-danger-text',
          className,
        ].join(' ')}
      >
        <AlertTriangle size={18} strokeWidth={1.75} className="shrink-0" />
        <p className="min-w-0 flex-1">{text}</p>
      </div>
    );
  }

  if (status === 'NONE') {
    return (
      <div
        className={[
          'flex items-center gap-2.5 rounded-md bg-success-bg px-4 py-3 text-body-14-medium text-success-text',
          className,
        ].join(' ')}
      >
        <ShieldCheck size={18} strokeWidth={1.75} className="shrink-0" />
        <p className="min-w-0 flex-1">{message ?? 'Không có tiền sử dị ứng'}</p>
      </div>
    );
  }

  return (
    <div
      className={[
        'flex items-center gap-2.5 rounded-md bg-warning-bg px-4 py-3 text-body-14-medium text-warning-text',
        className,
      ].join(' ')}
    >
      <AlertTriangle size={18} strokeWidth={1.75} className="shrink-0" />
      <p className="min-w-0 flex-1">{message ?? 'Chưa khai tiền sử dị ứng'}</p>
    </div>
  );
}
