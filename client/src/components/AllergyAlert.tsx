import { AlertTriangle, ShieldCheck } from 'lucide-react';

export type AllergyStatus = 'NONE' | 'HAS' | 'UNDECLARED';

export interface AllergyAlertProps {
  status: AllergyStatus;
  note?: string | null;
  /** Cho phép tùy chỉnh câu hiển thị (ví dụ D6 thêm chú thích "bệnh nhân tự khai trong hồ sơ"). */
  message?: string;
  compact?: boolean;
  className?: string;
}

export function parseClinicalAllergyNote(raw?: string | null): {
  severity: string | null;
  detail: string;
} {
  const trimmed = raw?.trim() ?? '';
  if (!trimmed) return { severity: null, detail: '' };
  const match = /^\[Mức độ:\s*([^\]]+)\]\s*(.*)$/i.exec(trimmed);
  if (!match) return { severity: null, detail: trimmed };
  return {
    severity: match[1].trim(),
    detail: match[2].trim(),
  };
}

export function AllergyAlert({
  status,
  note,
  message,
  compact = false,
  className = '',
}: AllergyAlertProps) {
  if (status === 'HAS') {
    const parsed = parseClinicalAllergyNote(note);
    const displayText = message ?? (parsed.detail || 'Có tiền sử dị ứng');
    return (
      <div
        role="alert"
        className={[
          'flex items-start gap-3 rounded-xl border border-[#fecdca] border-l-4 border-l-[#b42318] bg-[#fef3f2] px-4 py-3 text-[#7a271a]',
          className,
        ].join(' ')}
      >
        <AlertTriangle size={18} strokeWidth={1.9} className="mt-0.5 shrink-0 text-[#b42318]" />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[13px] font-semibold uppercase tracking-[0.02em] text-[#b42318]">
              Cảnh báo dị ứng lâm sàng
            </span>
            {parsed.severity && (
              <span className="inline-flex items-center rounded-full bg-[#fee4e2] px-2.5 py-0.5 text-[12px] font-semibold text-[#912018]">
                Mức độ: {parsed.severity}
              </span>
            )}
          </div>
          <p className="text-[14px] font-semibold leading-snug text-[#4d1812]">{displayText}</p>
          {!compact && (
            <p className="text-[12.5px] leading-relaxed text-[#7a271a]/85">
              Thông tin này được hiển thị nổi bật cho bác sĩ và điều dưỡng trước khi chỉ định thuốc hoặc thủ thuật.
            </p>
          )}
        </div>
      </div>
    );
  }

  if (status === 'NONE') {
    return (
      <div
        className={[
          'flex items-center gap-2.5 rounded-xl border border-[#abefc6] bg-success-bg px-4 py-3 text-[13.5px] font-medium text-success-text',
          className,
        ].join(' ')}
      >
        <ShieldCheck size={18} strokeWidth={1.75} className="shrink-0" />
        <p className="min-w-0 flex-1">{message ?? 'Đã ghi nhận: Không có tiền sử dị ứng'}</p>
      </div>
    );
  }

  return (
    <div
      className={[
        'flex items-start gap-2.5 rounded-xl border border-[#fedf89] bg-warning-bg px-4 py-3 text-[13.5px] font-medium text-warning-text',
        className,
      ].join(' ')}
    >
      <AlertTriangle size={18} strokeWidth={1.75} className="mt-0.5 shrink-0" />
      <p className="min-w-0 flex-1">
        {message ??
          (compact
            ? 'Chưa khai báo tiền sử dị ứng — cần xác minh với người bệnh trước khi kê đơn.'
            : 'Chưa khai báo tiền sử dị ứng. Vui lòng cập nhật để bác sĩ kiểm tra an toàn trước khi kê đơn.')}
      </p>
    </div>
  );
}
