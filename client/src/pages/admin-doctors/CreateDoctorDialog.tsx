import { ChevronDown, Eye, EyeOff } from 'lucide-react';
import { type FormEvent, type ReactNode, useId, useRef, useState } from 'react';
import { ApiError } from '../../api/client';
import type { CreateDoctorBody, DoctorTitle } from '../../api/types';
import { useCreateDoctor, useSpecialtyOptions } from '../../api/useAdminDoctors';
import { AdminButton } from '../../components/admin';
import { AdminDialog } from '../../components/admin/AdminDialog';
import { useToast } from '../../components/Toast';
import { DOCTOR_TITLES } from '../../lib/rules';

type FieldName = keyof CreateDoctorBody;
type FieldErrors = Partial<Record<FieldName, string>>;

const EMPTY_FORM = {
  fullName: '',
  title: DOCTOR_TITLES[0] as DoctorTitle,
  email: '',
  tempPassword: '',
  specialtyId: '',
  room: '',
  floor: '',
};

const PASSWORD_HELP = 'Bác sĩ dùng mật khẩu tạm thời để đăng nhập lần đầu.';

const CONTROL =
  'h-12 w-full rounded-[10px] border bg-admin-surface px-4 text-admin-body outline-none focus:border-admin-accent';

interface ControlProps {
  id: string;
  className: string;
  'aria-invalid': boolean;
  'aria-describedby': string | undefined;
}

/** Nhãn, ô nhập, dòng phụ và lỗi của một trường. */
function Field({
  label,
  error,
  help,
  className = '',
  children,
}: {
  label: string;
  error?: string;
  help?: string;
  className?: string;
  children: (props: ControlProps) => ReactNode;
}) {
  const id = useId();
  const messageId = useId();
  const message = error ?? help;

  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-admin-table-medium">
        {label}
      </label>
      {children({
        id,
        className: `${CONTROL} ${error ? 'border-danger-text' : 'border-admin-border-strong'}`,
        'aria-invalid': Boolean(error),
        'aria-describedby': message ? messageId : undefined,
      })}
      {message && (
        <p
          id={messageId}
          className={`text-admin-label ${error ? 'text-danger-text' : 'text-admin-text-secondary'}`}
        >
          {message}
        </p>
      )}
    </div>
  );
}

function SelectArrow() {
  return (
    <ChevronDown
      size={18}
      strokeWidth={1.75}
      aria-hidden="true"
      className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2"
    />
  );
}

/** A2a: tạo tài khoản bác sĩ. Chỉ dựng khi mở nên mỗi lần mở là một biểu mẫu trống. */
export function CreateDoctorDialog({ onClose }: { onClose: () => void }) {
  const { showToast } = useToast();
  const create = useCreateDoctor();
  const specialties = useSpecialtyOptions();
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);

  const bind = (name: keyof typeof EMPTY_FORM) => ({
    name,
    value: form[name],
    onChange: (event: { target: { value: string } }) => {
      setForm((current) => ({ ...current, [name]: event.target.value }));
      setErrors((current) => ({ ...current, [name]: undefined }));
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setErrors({});
    create.mutate(
      { ...form, specialtyId: form.specialtyId ? Number(form.specialtyId) : undefined },
      {
        onSuccess: (doctor) => {
          showToast({
            tone: 'success',
            title: 'Đã tạo tài khoản bác sĩ',
            description: doctor.email,
          });
          onClose();
        },
        onError: (error) => {
          // Máy chủ kiểm tra dữ liệu, giao diện chỉ đặt lỗi vào đúng ô.
          if (error instanceof ApiError && error.code === 'EMAIL_TAKEN') {
            setErrors({ email: error.message });
          } else if (error instanceof ApiError && error.fields) {
            setErrors(error.fields);
          } else {
            showToast({ tone: 'error', title: 'Có lỗi xảy ra', description: error.message });
          }
        },
      },
    );
  };

  const close = create.isPending ? undefined : onClose;
  const PasswordIcon = showPassword ? EyeOff : Eye;

  return (
    <AdminDialog
      title="Tạo tài khoản bác sĩ"
      onClose={close}
      initialFocusRef={nameRef}
      maxWidthClass="max-w-[560px]"
    >
      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        <div className="flex flex-col gap-3.5">
          <div className="flex items-start gap-3">
            <Field label="Họ và tên" error={errors.fullName} className="flex-1">
              {(props) => <input {...props} {...bind('fullName')} ref={nameRef} maxLength={100} />}
            </Field>
            <Field label="Học hàm" error={errors.title} className="w-[156px]">
              {({ className, ...props }) => (
                <div className="relative">
                  <select
                    {...props}
                    {...bind('title')}
                    className={`${className} appearance-none text-admin-text-secondary`}
                  >
                    {DOCTOR_TITLES.map((title) => (
                      <option key={title} value={title}>
                        {title}
                      </option>
                    ))}
                  </select>
                  <SelectArrow />
                </div>
              )}
            </Field>
          </div>
          <Field label="Email đăng nhập" error={errors.email}>
            {(props) => <input {...props} {...bind('email')} type="email" autoComplete="off" />}
          </Field>
          <Field label="Mật khẩu tạm thời" error={errors.tempPassword} help={PASSWORD_HELP}>
            {({ className, ...props }) => (
              <div className="relative">
                <input
                  {...props}
                  {...bind('tempPassword')}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  className={`${className} pr-12`}
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  onClick={() => setShowPassword((shown) => !shown)}
                  className="absolute top-1/2 right-3 flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-pill"
                >
                  <PasswordIcon size={18} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
            )}
          </Field>
          <Field
            label="Chuyên khoa"
            error={
              errors.specialtyId ??
              (specialties.isError ? 'Không tải được danh sách chuyên khoa.' : undefined)
            }
          >
            {({ className, ...props }) => (
              <div className="relative">
                <select
                  {...props}
                  {...bind('specialtyId')}
                  className={`${className} appearance-none text-admin-text-secondary`}
                >
                  <option value="" disabled>
                    Chọn chuyên khoa
                  </option>
                  {specialties.data?.map((specialty) => (
                    <option key={specialty.id} value={specialty.id}>
                      {specialty.name}
                    </option>
                  ))}
                </select>
                <SelectArrow />
              </div>
            )}
          </Field>
          <div className="grid grid-cols-2 items-start gap-3">
            <Field label="Phòng" error={errors.room}>
              {(props) => <input {...props} {...bind('room')} maxLength={50} />}
            </Field>
            <Field label="Tầng" error={errors.floor}>
              {(props) => <input {...props} {...bind('floor')} maxLength={50} />}
            </Field>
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
            isLoading={create.isPending}
          >
            Tạo tài khoản
          </AdminButton>
        </div>
      </form>
    </AdminDialog>
  );
}
