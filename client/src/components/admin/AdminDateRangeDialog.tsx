import { type FormEvent, useRef, useState } from 'react';
import { type DateRangeErrors, dateRangeErrors } from '../../lib/dateRange';
import { AdminButton } from './AdminButton';
import { AdminDialog } from './AdminDialog';
import { AdminField } from './AdminField';

export interface AdminDateRangeDialogProps {
  /** Khoảng đang lọc, để trống nếu chưa chọn. */
  initialFrom?: string;
  initialTo?: string;
  onApply: (from: string, to: string) => void;
  onClose: () => void;
}

/** Chọn khoảng ngày cho kỳ "Tùy chọn". Chỉ dựng khi mở nên mỗi lần mở lấy lại khoảng đang lọc. */
export function AdminDateRangeDialog({
  initialFrom = '',
  initialTo = '',
  onApply,
  onClose,
}: AdminDateRangeDialogProps) {
  const [range, setRange] = useState({ from: initialFrom, to: initialTo });
  const [errors, setErrors] = useState<DateRangeErrors>({});
  const fromRef = useRef<HTMLInputElement>(null);

  const bind = (name: 'from' | 'to') => ({
    type: 'date',
    name,
    value: range[name],
    onChange: (event: { target: { value: string } }) => {
      setRange((current) => ({ ...current, [name]: event.target.value }));
      setErrors((current) => ({ ...current, [name]: undefined }));
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found = dateRangeErrors(range.from, range.to);
    setErrors(found);
    if (!found.from && !found.to) onApply(range.from, range.to);
  };

  return (
    <AdminDialog title="Chọn khoảng ngày" onClose={onClose} initialFocusRef={fromRef}>
      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        <div className="grid grid-cols-2 items-start gap-3.5">
          <AdminField label="Từ ngày" error={errors.from}>
            {(props) => <input {...props} {...bind('from')} ref={fromRef} />}
          </AdminField>
          <AdminField label="Đến ngày" error={errors.to}>
            {(props) => <input {...props} {...bind('to')} />}
          </AdminField>
        </div>
        <div className="flex justify-end gap-3">
          <AdminButton size="lg" onClick={onClose}>
            Hủy
          </AdminButton>
          <AdminButton type="submit" size="lg" variant="primary">
            Áp dụng
          </AdminButton>
        </div>
      </form>
    </AdminDialog>
  );
}
