// Trang mẫu — KHÔNG đăng ký vào client/src/routes.tsx.
// Minh họa cách dùng useQuery, useMutation, apiClient, types.ts, component dùng chung,
// xử lý 3 trạng thái (đang tải, lỗi, trống) và hiển thị lỗi fields dưới ô nhập.

import { useMutation, useQuery } from '@tanstack/react-query';
import { RefreshCw, Stethoscope } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { ApiError, apiClient } from '../../api/client';
import type { Profile, Specialty } from '../../api/types';
import { Button, DemoChip, EmptyState, Input, StatusChip, useToast } from '../../components';
import { formatVND } from '../../lib/time';

export function ExamplePage() {
  const { showToast } = useToast();

  // 1. Lấy dữ liệu qua TanStack Query + apiClient + kiểu chuẩn từ types.ts
  const {
    data: specialties = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<Specialty[], ApiError>({
    queryKey: ['specialties'],
    queryFn: () => apiClient.get<Specialty[]>('/api/specialties'),
  });

  // 2. Ví dụ biểu mẫu xử lý lỗi `fields` trả về từ máy chủ (400 VALIDATION_ERROR)
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const updateProfileMutation = useMutation<
    { profile: Profile },
    ApiError,
    { fullName: string; phone: string }
  >({
    mutationFn: (payload) => apiClient.put<{ profile: Profile }>('/api/me/profile', payload),
    onSuccess: () => {
      setFormError(null);
      setFieldErrors({});
      showToast({
        tone: 'success',
        title: 'Đã lưu thông tin',
        description: 'Dữ liệu mẫu đã được gửi thành công.',
      });
    },
    onError: (err) => {
      setFormError(err.message);
      setFieldErrors(err.fields ?? {});
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});
    updateProfileMutation.mutate({ fullName, phone });
  };

  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <StatusChip status="AVAILABLE" />
            <DemoChip />
          </div>
          <h1 className="mt-2 font-display text-[32px] leading-[40px] font-normal text-forest">
            Trang mẫu gọi API
          </h1>
          <p className="mt-1 text-[14px] leading-[22px] text-ink-secondary">
            Dùng để tham khảo cách tổ chức query, trạng thái tải/lỗi/trống và lỗi biểu mẫu.
          </p>
        </div>

        <Button
          variant="secondary"
          leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={1.75} />}
          onClick={() => refetch()}
        >
          Tải lại
        </Button>
      </header>

      {/* Trạng thái 1: Đang tải */}
      {isLoading && (
        <div className="grid grid-cols-3 gap-4" aria-busy="true">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-36 animate-pulse rounded-lg border border-line bg-surface p-6"
            />
          ))}
        </div>
      )}

      {/* Trạng thái 2: Lỗi tải dữ liệu */}
      {!isLoading && isError && (
        <div className="rounded-lg border border-line bg-danger-bg p-6 text-danger-text">
          <p className="text-[16px] leading-[24px] font-semibold">Không thể tải dữ liệu</p>
          <p className="mt-1 text-[14px] leading-[22px]">
            {error?.message ?? 'Đã xảy ra lỗi khi kết nối máy chủ.'}
          </p>
          <Button variant="secondary" size="sm" className="mt-4" onClick={() => refetch()}>
            Thử lại
          </Button>
        </div>
      )}

      {/* Trạng thái 3: Danh sách trống */}
      {!isLoading && !isError && specialties.length === 0 && (
        <EmptyState
          icon={<Stethoscope className="h-6 w-6" strokeWidth={1.75} />}
          title="Chưa có chuyên khoa nào"
          description="Danh sách chuyên khoa hiện đang trống. Hãy thử tải lại hoặc kiểm tra dữ liệu mẫu."
          action={
            <Button variant="primary" onClick={() => refetch()}>
              Tải lại danh sách
            </Button>
          }
        />
      )}

      {/* Trạng thái có dữ liệu */}
      {!isLoading && !isError && specialties.length > 0 && (
        <section className="grid grid-cols-3 gap-4">
          {specialties.map((specialty) => (
            <article
              key={specialty.id}
              className="flex flex-col justify-between rounded-lg border border-line bg-surface p-6"
            >
              <div>
                <h2 className="font-display text-[20px] leading-[28px] font-semibold text-forest">
                  {specialty.name}
                </h2>
                <p className="mt-2 text-[14px] leading-[22px] text-ink-secondary">
                  {specialty.shortDescription || 'Chưa cập nhật mô tả chuyên khoa.'}
                </p>
              </div>
              <p className="mt-4 text-[14px] leading-[22px] font-semibold text-forest">
                {formatVND(specialty.price)}
              </p>
            </article>
          ))}
        </section>
      )}

      {/* Biểu mẫu minh họa hiển thị lỗi từng trường (fields) dưới Input */}
      <section className="max-w-[520px] rounded-lg border border-line bg-surface p-6">
        <h2 className="font-display text-[24px] leading-[32px] font-normal text-forest">
          Biểu mẫu minh họa lỗi fields
        </h2>
        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4" noValidate>
          <Input
            label="Họ và tên"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Nguyễn Thị Hoa"
            error={fieldErrors.fullName}
            required
          />
          <Input
            label="Số điện thoại"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="0901234567"
            helperText="Gồm 10 chữ số, bắt đầu bằng 0."
            error={fieldErrors.phone}
            required
          />

          {formError && (
            <p className="rounded-md bg-danger-bg px-3 py-2 text-[14px] text-danger-text">
              {formError}
            </p>
          )}

          <div>
            <Button type="submit" isLoading={updateProfileMutation.isPending}>
              Lưu thông tin mẫu
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
