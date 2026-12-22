import { type FormEvent, useRef, useState } from 'react';
import { ApiError } from '../../api/client';
import type { AdminSpecialty, UpdateSpecialtyBody } from '../../api/types';
import { useUpdateSpecialty } from '../../api/useAdminSpecialties';
import { AdminButton } from '../../components/admin';
import { AdminDialog } from '../../components/admin/AdminDialog';
import { AdminField } from '../../components/admin/AdminField';
import { useToast } from '../../components/Toast';
import { Toggle } from '../../components/Toggle';
import { formatNumberVN } from '../../lib/numbers';

type FieldErrors = Partial<Record<keyof UpdateSpecialtyBody, string>>;
type TextField = 'name' | 'shortDescription' | 'note' | 'price';

const PRICE_HELP = 'Giá mới chỉ áp dụng cho lịch đặt sau khi lưu.';
const TEXTAREA = 'resize-none px-3.5 py-2.5';

/** A3b: sửa một chuyên khoa. Chỉ dựng khi mở nên mỗi lần mở lấy lại thông tin đã lưu. */
export function EditSpecialtyDialog({
  specialty,
  onClose,
}: {
  specialty: AdminSpecialty;
  onClose: () => void;
}) {
  const { showToast } = useToast();
  const update = useUpdateSpecialty();
  const [form, setForm] = useState({
    name: specialty.name,
    shortDescription: specialty.shortDescription,
    note: specialty.note,
    // Chỉ giữ chữ số, dấu chấm ngăn nghìn thêm lúc hiển thị.
    price: String(specialty.price),
  });
  const [isActive, setIsActive] = useState(specialty.isActive);
  const [typingPrice, setTypingPrice] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const nameRef = useRef<HTMLInputElement>(null);

  const set = (name: TextField, value: string) => {
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };
  const bind = (name: Exclude<TextField, 'price'>) => ({
    name,
    value: form[name],
    onChange: (event: { target: { value: string } }) => set(name, event.target.value),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setErrors({});
    update.mutate(
      {
        id: specialty.id,
        body: { ...form, price: form.price ? Number(form.price) : null, isActive },
      },
      {
        onSuccess: (saved) => {
          showToast({ tone: 'success', title: 'Đã lưu chuyên khoa', description: saved.name });
          onClose();
        },
        onError: (error) => {
          // Máy chủ kiểm tra dữ liệu, giao diện chỉ đặt lỗi vào đúng ô.
          if (error instanceof ApiError && error.fields) {
            setErrors(error.fields);
          } else {
            showToast({ tone: 'error', title: 'Có lỗi xảy ra', description: error.message });
          }
        },
      },
    );
  };

  const close = update.isPending ? undefined : onClose;

  return (
    <AdminDialog
      title={`Sửa chuyên khoa · ${specialty.name}`}
      onClose={close}
      initialFocusRef={nameRef}
      maxWidthClass="max-w-[560px]"
    >
      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        <div className="flex flex-col gap-3.5">
          <AdminField label="Tên chuyên khoa" error={errors.name}>
            {(props) => <input {...props} {...bind('name')} ref={nameRef} maxLength={100} />}
          </AdminField>
          <AdminField
            label="Phạm vi khám"
            error={errors.shortDescription}
            controlClass={`h-[76px] ${TEXTAREA}`}
          >
            {(props) => <textarea {...props} {...bind('shortDescription')} maxLength={500} />}
          </AdminField>
          <AdminField
            label="Lưu ý trước khi khám"
            error={errors.note}
            controlClass={`h-[68px] ${TEXTAREA}`}
          >
            {(props) => <textarea {...props} {...bind('note')} maxLength={1000} />}
          </AdminField>
          <AdminField
            label="Giá khám"
            error={errors.price}
            help={PRICE_HELP}
            controlClass="h-12 pr-10 pl-3.5"
          >
            {(props) => (
              <div className="relative">
                <input
                  {...props}
                  name="price"
                  inputMode="numeric"
                  autoComplete="off"
                  // Chỉ bỏ dấu chấm khi bắt đầu gõ: đổi giá trị ngay lúc nhận con trỏ làm mất phần
                  // đang bôi đen, còn giữ dấu chấm khi gõ thì con trỏ nhảy.
                  value={
                    typingPrice || !form.price ? form.price : formatNumberVN(Number(form.price))
                  }
                  onBlur={() => setTypingPrice(false)}
                  onChange={(event) => {
                    setTypingPrice(true);
                    set('price', event.target.value.replace(/\D/g, '').slice(0, 9));
                  }}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-admin-nav text-admin-text-secondary"
                >
                  đ
                </span>
              </div>
            )}
          </AdminField>
          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-admin-nav">Đang nhận khám</span>
            <Toggle
              tone="admin"
              checked={isActive}
              onChange={setIsActive}
              ariaLabel="Đang nhận khám"
            />
          </div>
        </div>
        <div className="flex items-center justify-end gap-3">
          <AdminButton size="lg" className="font-medium" disabled={!close} onClick={onClose}>
            Hủy
          </AdminButton>
          <AdminButton
            type="submit"
            variant="primary"
            size="lg"
            className="font-medium"
            isLoading={update.isPending}
          >
            Lưu thay đổi
          </AdminButton>
        </div>
      </form>
    </AdminDialog>
  );
}
