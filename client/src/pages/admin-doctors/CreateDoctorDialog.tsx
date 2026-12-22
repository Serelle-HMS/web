import { ChevronDown, Eye, EyeOff } from 'lucide-react';
import { type FormEvent, useRef, useState } from 'react';
import { ApiError } from '../../api/client';
import type { CreateDoctorBody, DoctorTitle } from '../../api/types';
import { useCreateDoctor, useSpecialtyOptions } from '../../api/useAdminDoctors';
import { AdminButton } from '../../components/admin';
import { AdminDialog } from '../../components/admin/AdminDialog';
import { AdminField } from '../../components/admin/AdminField';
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
            <AdminField label="Họ và tên" error={errors.fullName} className="flex-1">
              {(props) => <input {...props} {...bind('fullName')} ref={nameRef} maxLength={100} />}
            </AdminField>
            <AdminField label="Học hàm" error={errors.title} className="w-[156px]">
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
            </AdminField>
          </div>
          <AdminField label="Email đăng nhập" error={errors.email}>
            {(props) => <input {...props} {...bind('email')} type="email" autoComplete="off" />}
          </AdminField>
          <AdminField label="Mật khẩu tạm thời" error={errors.tempPassword} help={PASSWORD_HELP}>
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
          </AdminField>
          <AdminField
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
          </AdminField>
          <div className="grid grid-cols-2 items-start gap-3">
            <AdminField label="Phòng" error={errors.room}>
              {(props) => <input {...props} {...bind('room')} maxLength={50} />}
            </AdminField>
            <AdminField label="Tầng" error={errors.floor}>
              {(props) => <input {...props} {...bind('floor')} maxLength={50} />}
            </AdminField>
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
