import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ApiError, apiClient } from '../api/client';
import type { AllergyStatus, Gender, Profile, Province } from '../api/types';
import { Button, DateField, Input, RadioCard, Select, useToast } from '../components';
import { useAuth } from '../contexts/AuthContext';
import { todayVN } from '../lib/time';

type ProfileForm = {
  fullName: string;
  dateOfBirth: string;
  gender: Gender | '';
  phone: string;
  provinceCode: string;
  ward: string;
  street: string;
  allergyStatus: AllergyStatus;
  allergyNote: string;
};

type FieldErrors = Partial<Record<keyof ProfileForm, string>>;

function validate(form: ProfileForm): FieldErrors {
  const errors: FieldErrors = {};
  if (!form.fullName.trim()) errors.fullName = 'Vui lòng nhập họ và tên.';
  if (!form.dateOfBirth) errors.dateOfBirth = 'Vui lòng nhập ngày sinh.';
  else if (form.dateOfBirth > todayVN())
    errors.dateOfBirth = 'Ngày sinh không được ở trong tương lai.';
  if (!form.gender) errors.gender = 'Vui lòng chọn giới tính.';
  if (!/^0\d{9}$/.test(form.phone.trim()))
    errors.phone = 'Số điện thoại phải có 10 chữ số và bắt đầu bằng số 0.';
  if (!form.provinceCode) errors.provinceCode = 'Vui lòng chọn tỉnh hoặc thành phố.';
  if (!form.ward.trim()) errors.ward = 'Vui lòng nhập phường hoặc xã.';
  if (!form.street.trim()) errors.street = 'Vui lòng nhập số nhà và tên đường.';
  if (form.allergyStatus === 'HAS' && !form.allergyNote.trim())
    errors.allergyNote = 'Vui lòng nhập thông tin dị ứng.';
  return errors;
}

function ProfileFormView({
  profile,
  provinces,
  returnTo,
}: {
  profile: Profile | null;
  provinces: Province[];
  returnTo: string | null;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, setUser } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState<ProfileForm>({
    fullName: profile?.fullName ?? '',
    dateOfBirth: profile?.dateOfBirth ?? '',
    gender: profile?.gender ?? '',
    phone: profile?.phone ?? '',
    provinceCode: profile?.provinceCode ?? '',
    ward: profile?.ward ?? '',
    street: profile?.street ?? '',
    allergyStatus: profile?.allergyStatus ?? 'UNDECLARED',
    allergyNote: profile?.allergyNote ?? '',
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const save = useMutation({
    mutationFn: (body: ProfileForm) =>
      apiClient.put<{ profile: Profile }>('/api/me/profile', {
        ...body,
        allergyNote: body.allergyStatus === 'HAS' ? body.allergyNote.trim() : null,
      }),
    onSuccess: ({ profile: saved }) => {
      queryClient.setQueryData(['me', 'profile'], { profile: saved });
      if (user) setUser({ ...user, hasProfile: true, fullName: saved.fullName });
      showToast({ tone: 'success', title: 'Đã lưu hồ sơ' });
      if (returnTo) void navigate(returnTo, { replace: true });
    },
    onError: (error) => {
      if (error instanceof ApiError && error.fields) setErrors(error.fields as FieldErrors);
    },
  });
  function update<K extends keyof ProfileForm>(key: K, value: ProfileForm[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => ({ ...previous, [key]: undefined }));
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (!Object.keys(nextErrors).length && !save.isPending) save.mutate(form);
  }
  const initials = (profile?.fullName || form.fullName)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
  return (
    <div className="mx-auto max-w-[1200px] px-6 py-10">
      <h1 className="text-heading-32 text-ink">Hồ sơ bệnh nhân</h1>
      <p className="mt-2 text-body-16 text-ink-secondary">
        Quản lý thông tin cá nhân và hồ sơ sức khỏe của bạn.
      </p>
      <div className="mt-8 grid gap-6 lg:grid-cols-[320px_1fr] lg:items-start">
        <aside className="rounded-lg border border-line bg-surface p-6">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-sage text-title-16 text-forest">
            {initials || 'BN'}
          </div>
          <h2 className="mt-4 text-title-16 text-ink">{profile?.fullName || 'Hồ sơ bệnh nhân'}</h2>
          <p className="mt-1 text-body-14 text-ink-secondary">
            {profile?.patientCode || 'Chưa có mã người bệnh'}
          </p>
          <p className="mt-4 break-all text-body-14 text-ink">{profile?.email ?? user?.email}</p>
          <p className="mt-2 text-body-14 text-ink-secondary">
            Email được dùng để đăng nhập và không thể thay đổi tại đây.
          </p>
        </aside>
        <form onSubmit={submit} noValidate>
          <fieldset disabled={save.isPending} className="space-y-6">
            <section className="space-y-5 rounded-lg border border-line bg-surface p-6">
              <h2 className="text-title-16 text-ink">Thông tin cá nhân</h2>
              <Input
                label="Họ và tên"
                required
                maxLength={120}
                value={form.fullName}
                error={errors.fullName}
                onChange={(e) => update('fullName', e.target.value)}
              />
              <div className="grid gap-5 sm:grid-cols-2">
                <DateField
                  label="Ngày sinh *"
                  required
                  max={todayVN()}
                  value={form.dateOfBirth}
                  error={errors.dateOfBirth}
                  onChange={(e) => update('dateOfBirth', e.target.value)}
                />
                <Select
                  label="Giới tính"
                  required
                  placeholder="Chọn giới tính"
                  options={[
                    { value: 'MALE', label: 'Nam' },
                    { value: 'FEMALE', label: 'Nữ' },
                  ]}
                  value={form.gender}
                  error={errors.gender}
                  onChange={(e) => update('gender', e.target.value as Gender)}
                />
                <Input
                  label="Số điện thoại"
                  required
                  type="tel"
                  maxLength={10}
                  value={form.phone}
                  error={errors.phone}
                  onChange={(e) => update('phone', e.target.value)}
                />
                <Input label="Email" value={profile?.email ?? user?.email ?? ''} readOnly />
                <Input
                  label="Mã người bệnh"
                  value={profile?.patientCode ?? 'Được cấp sau khi lưu hồ sơ'}
                  readOnly
                />
              </div>
            </section>
            <section className="space-y-5 rounded-lg border border-line bg-surface p-6">
              <h2 className="text-title-16 text-ink">Địa chỉ liên hệ</h2>
              <div className="grid gap-5 sm:grid-cols-2">
                <Select
                  label="Tỉnh / Thành phố"
                  required
                  placeholder="Chọn tỉnh / thành phố"
                  options={provinces.map((province) => ({
                    value: province.code,
                    label: province.name,
                  }))}
                  value={form.provinceCode}
                  error={errors.provinceCode}
                  onChange={(e) => update('provinceCode', e.target.value)}
                />
                <Input
                  label="Phường / Xã"
                  required
                  maxLength={120}
                  value={form.ward}
                  error={errors.ward}
                  onChange={(e) => update('ward', e.target.value)}
                />
              </div>
              <Input
                label="Số nhà và tên đường"
                required
                maxLength={200}
                value={form.street}
                error={errors.street}
                onChange={(e) => update('street', e.target.value)}
              />
            </section>
            <section className="space-y-5 rounded-lg border border-line bg-surface p-6">
              <h2 className="text-title-16 text-ink">Tiền sử dị ứng</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <RadioCard
                  name="allergy"
                  value="NONE"
                  title="Tôi không có dị ứng"
                  checked={form.allergyStatus === 'NONE'}
                  onChange={() => update('allergyStatus', 'NONE')}
                />
                <RadioCard
                  name="allergy"
                  value="HAS"
                  title="Tôi có dị ứng"
                  checked={form.allergyStatus === 'HAS'}
                  onChange={() => update('allergyStatus', 'HAS')}
                />
              </div>
              {form.allergyStatus === 'HAS' && (
                <Input
                  label="Thông tin dị ứng"
                  required
                  maxLength={500}
                  value={form.allergyNote}
                  error={errors.allergyNote}
                  onChange={(e) => update('allergyNote', e.target.value)}
                />
              )}
            </section>
            {save.isError && (
              <p role="alert" className="text-body-14 text-danger-text">
                {save.error instanceof ApiError
                  ? save.error.message
                  : 'Không thể lưu hồ sơ. Vui lòng kiểm tra kết nối và thử lại.'}
              </p>
            )}
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => void navigate(-1)}>
                Hủy thay đổi
              </Button>
              <Button type="submit" isLoading={save.isPending}>
                {returnTo ? 'Lưu và quay lại đặt khám' : 'Lưu hồ sơ'}
              </Button>
            </div>
          </fieldset>
        </form>
      </div>
    </div>
  );
}

export function ProfilePage() {
  const location = useLocation();
  const state = location.state as { returnTo?: unknown } | null;
  const returnTo =
    typeof state?.returnTo === 'string' && /^\/dat-lich(?:\/|\?|$)/.test(state.returnTo)
      ? state.returnTo
      : null;
  const profile = useQuery({
    queryKey: ['me', 'profile'],
    queryFn: ({ signal }) =>
      apiClient.get<{ profile: Profile | null }>('/api/me/profile', { signal }),
    retry: false,
  });
  const provinces = useQuery({
    queryKey: ['locations', 'provinces'],
    queryFn: ({ signal }) => apiClient.get<Province[]>('/api/locations/provinces', { signal }),
    retry: false,
  });
  if (profile.isPending || provinces.isPending)
    return <p className="p-8 text-ink-secondary">Đang tải hồ sơ...</p>;
  if (profile.isError || provinces.isError)
    return (
      <div className="p-8">
        <p role="alert" className="text-danger-text">
          {profile.error instanceof ApiError
            ? profile.error.message
            : provinces.error instanceof ApiError
              ? provinces.error.message
              : 'Không thể tải hồ sơ. Vui lòng kiểm tra kết nối và thử lại.'}
        </p>
        <Button
          className="mt-4"
          onClick={() => {
            void profile.refetch();
            void provinces.refetch();
          }}
        >
          Thử lại
        </Button>
      </div>
    );
  return (
    <ProfileFormView
      profile={profile.data.profile}
      provinces={provinces.data}
      returnTo={returnTo}
    />
  );
}
