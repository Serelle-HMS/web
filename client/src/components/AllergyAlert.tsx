import { AlertTriangle, Info, ShieldCheck } from 'lucide-react';

export type AllergyStatus = 'NONE' | 'HAS' | 'UNDECLARED';

export interface AllergyAlertProps {
  status: AllergyStatus;
  note?: string | null;
  className?: string;
}

export function AllergyAlert({ status, note, className = '' }: AllergyAlertProps) {
  if (status === 'HAS') {
    return (
      <div
        className={[
          'flex items-center gap-2.5 rounded-md bg-danger-bg px-4 py-3 text-[14px] leading-[22px] text-danger-text',
          className,
        ].join(' ')}
      >
        <AlertTriangle size={18} strokeWidth={1.75} className="shrink-0" />
        <p>
          <span className="font-semibold">Tiền sử dị ứng:</span> {note || 'Có dị ứng'}
        </p>
      </div>
    );
  }

  if (status === 'NONE') {
    return (
      <div
        className={[
          'flex items-center gap-2.5 rounded-md bg-success-bg px-4 py-3 text-[14px] leading-[22px] text-success-text',
          className,
        ].join(' ')}
      >
        <ShieldCheck size={18} strokeWidth={1.75} className="shrink-0" />
        <p>Không có tiền sử dị ứng.</p>
      </div>
    );
  }

  return (
    <div
      className={[
        'flex items-center gap-2.5 rounded-md bg-warning-bg px-4 py-3 text-[14px] leading-[22px] text-warning-text',
        className,
      ].join(' ')}
    >
      <Info size={18} strokeWidth={1.75} className="shrink-0" />
      <p>Chưa khai báo tiền sử dị ứng.</p>
    </div>
  );
}
