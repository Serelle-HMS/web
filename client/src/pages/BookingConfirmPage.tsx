import { useMutation, useQuery } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ApiError, apiClient } from '../api/client';
import type { Appointment, Profile, Specialty } from '../api/types';
import {
  AllergyAlert,
  BookingSummary,
  Button,
  EmptyState,
  RadioCard,
  Stepper,
} from '../components';
import { GENDER_LABELS } from '../lib/labels';
import { TIME_SLOTS, type TimeSlot } from '../lib/rules';
import { formatDateVN, formatShortDateVN, formatTimeSlot } from '../lib/time';

function readSelection(params: URLSearchParams) {
  const doctorId = Number(params.get('doctorId'));
  const date = params.get('date') ?? '';
  const timeSlot = TIME_SLOTS.find((slot) => slot === params.get('timeSlot'));

  if (
    !Number.isSafeInteger(doctorId) ||
    doctorId <= 0 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !timeSlot
  ) {
    return null;
  }
  return { doctorId, date, timeSlot };
}

function PatientField({ label, children }: { label: string; children: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-caption-12 text-ink-secondary">{label}</dt>
      <dd className="break-words text-body-16-medium">{children}</dd>
    </div>
  );
}

export function BookingConfirmPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const selection = readSelection(params);
  const [hasInsurance, setHasInsurance] = useState<boolean | null>(null);
  const [insuranceError, setInsuranceError] = useState(false);
  const profileQuery = useQuery({
    queryKey: ['me', 'profile'],
    queryFn: ({ signal }) =>
      apiClient.get<{ profile: Profile | null }>('/api/me/profile', { signal }),
    enabled: selection !== null,
    retry: false,
  });
  const specialtiesQuery = useQuery({
    queryKey: ['specialties'],
    queryFn: ({ signal }) => apiClient.get<Specialty[]>('/api/specialties', { signal }),
    enabled: selection !== null,
    retry: false,
  });
  const create = useMutation({
    mutationFn: (payload: {
      doctorId: number;
      date: string;
      timeSlot: TimeSlot;
      hasInsurance: boolean;
    }) => apiClient.post<Appointment>('/api/appointments', payload),
    onSuccess: (appointment) =>
      navigate(`/dat-lich/thanh-toan/${appointment.id}`, { replace: true, state: { appointment } }),
  });

  const profile = profileQuery.data?.profile;
  const specialty = specialtiesQuery.data?.find((item) =>
    item.doctors.some((doctor) => doctor.id === selection?.doctorId),
  );
  const doctor = specialty?.doctors.find((item) => item.id === selection?.doctorId);
  const error = profileQuery.error ?? specialtiesQuery.error;
  const returnTo = `/dat-lich/xac-nhan?${params.toString()}`;
  const scheduleUrl =
    specialty && selection
      ? `/dat-lich/bac-si?${new URLSearchParams({
          specialtyId: String(specialty.id),
          doctorId: String(selection.doctorId),
          date: selection.date,
          timeSlot: selection.timeSlot,
        })}`
      : '/dat-lich/chuyen-khoa';

  function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selection || create.isPending) return;
    if (hasInsurance === null) {
      setInsuranceError(true);
      return;
    }
    create.mutate({ ...selection, hasInsurance });
  }

  function updateInsurance(answer: string) {
    setHasInsurance(answer === 'yes');
    setInsuranceError(false);
  }

  return (
    <section aria-labelledby="booking-confirm-title" className="min-[1250px]:-mx-6">
      <Stepper currentStep={3} scheduleLabel="Lịch khám" className="hidden sm:flex" />
      <p className="text-body-14-medium sm:hidden">Bước 3/4 · Xác nhận</p>
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          <h1 id="booking-confirm-title" className="text-heading-32">
            Xác nhận thông tin đặt khám
          </h1>
          {!selection ? (
            <EmptyState
              title="Chưa chọn lịch khám"
              description="Hãy chọn chuyên khoa, bác sĩ và khung giờ khám trước khi xác nhận."
              action={
                <Link className="underline" to="/dat-lich/chuyen-khoa">
                  Chọn chuyên khoa
                </Link>
              }
            />
          ) : error ? (
            <div role="alert" className="space-y-3 rounded-lg border border-line p-6">
              <p>
                {error instanceof ApiError ? error.message : 'Chưa tải được thông tin đặt khám.'}
              </p>
              <Button
                variant="secondary"
                onClick={() => {
                  void profileQuery.refetch();
                  void specialtiesQuery.refetch();
                }}
              >
                Thử lại
              </Button>
            </div>
          ) : profileQuery.isPending || specialtiesQuery.isPending ? (
            <p role="status" className="text-ink-secondary">
              Đang tải thông tin đặt khám…
            </p>
          ) : !profile ? (
            <EmptyState
              title="Chưa có hồ sơ bệnh nhân"
              description="Bạn cần điền hồ sơ trước khi đặt khám."
              action={
                <Link className="underline" to="/ho-so" state={{ returnTo }}>
                  Mở hồ sơ
                </Link>
              }
            />
          ) : !specialty || !doctor ? (
            <EmptyState
              title="Bác sĩ đã chọn không còn trong danh sách"
              description="Vui lòng chọn lại chuyên khoa và bác sĩ."
              action={
                <Link className="underline" to="/dat-lich/chuyen-khoa">
                  Chọn lại
                </Link>
              }
            />
          ) : (
            <form className="flex flex-col gap-6" onSubmit={confirm}>
              <section className="flex flex-col gap-5 rounded-lg border border-line bg-surface p-6">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-heading-20">Người khám</h2>
                  <Link
                    to="/ho-so"
                    state={{ returnTo }}
                    className="text-body-14-medium hover:underline"
                  >
                    Sửa hồ sơ
                  </Link>
                </div>
                <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                  <PatientField label="Họ và tên">{profile.fullName}</PatientField>
                  <PatientField label="Mã người bệnh">{profile.patientCode}</PatientField>
                  <PatientField label="Ngày sinh, giới tính">{`${formatShortDateVN(profile.dateOfBirth)}, ${GENDER_LABELS[profile.gender].toLowerCase()}`}</PatientField>
                  <PatientField label="Số điện thoại">
                    {profile.phone.replace(/^(\d{4})(\d{3})(\d{3})$/, '$1 $2 $3')}
                  </PatientField>
                  <PatientField label="Email nhận phiếu">{profile.email}</PatientField>
                </dl>
                <AllergyAlert status={profile.allergyStatus} note={profile.allergyNote} />
              </section>
              <section className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-6">
                <h2 className="text-heading-20">Bảo hiểm y tế</h2>
                <p className="text-body-14 text-ink-secondary">
                  Phòng khám cần biết để chuẩn bị giấy tờ khi bạn đến. Giá khám đặt trước không thay
                  đổi.
                </p>
                <fieldset className="grid gap-4 sm:grid-cols-2">
                  <legend className="sr-only">Bảo hiểm y tế</legend>
                  <RadioCard
                    name="hasInsurance"
                    value="yes"
                    title="Có thẻ BHYT"
                    checked={hasInsurance === true}
                    onChange={updateInsurance}
                    description="Mang thẻ BHYT hoặc ứng dụng VssID khi đến khám"
                    disabled={create.isPending}
                    className="has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-line-strong"
                  />
                  <RadioCard
                    name="hasInsurance"
                    value="no"
                    title="Không có thẻ BHYT"
                    checked={hasInsurance === false}
                    onChange={updateInsurance}
                    description="Khám dịch vụ theo giá niêm yết"
                    disabled={create.isPending}
                    className="has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-line-strong"
                  />
                </fieldset>
                {insuranceError && (
                  <p className="text-body-14 text-danger-text" role="alert">
                    Vui lòng chọn một trong hai lựa chọn bảo hiểm y tế.
                  </p>
                )}
              </section>
              <p className="flex items-start gap-3 rounded-md border border-line px-4 py-3 text-body-14 text-ink-secondary">
                <img
                  src="/images/booking/confirmation-info.svg"
                  alt=""
                  className="mt-0.5 shrink-0"
                />
                Sau khi xác nhận, phiếu chuyển sang Chờ thanh toán và vẫn giữ chỗ cho đến khi bạn
                thanh toán hoặc hủy.
              </p>
              {create.error && (
                <div
                  role="alert"
                  className="space-y-2 rounded-md bg-danger-bg p-4 text-body-14 text-danger-text"
                >
                  <p>
                    {create.error instanceof ApiError
                      ? create.error.message
                      : 'Không thể kết nối máy chủ. Vui lòng thử lại.'}
                  </p>
                  {create.error instanceof ApiError && create.error.code === 'PROFILE_REQUIRED' && (
                    <Link className="underline" to="/ho-so" state={{ returnTo }}>
                      Mở hồ sơ
                    </Link>
                  )}
                  {create.error instanceof ApiError &&
                    ['SLOT_FULL', 'SLOT_PASSED', 'DATE_NOT_ALLOWED', 'DUPLICATE_BOOKING'].includes(
                      create.error.code,
                    ) && (
                      <Link className="underline" to={scheduleUrl}>
                        Chọn lại lịch
                      </Link>
                    )}
                  {create.error instanceof ApiError && create.error.code === 'TOO_MANY_PENDING' && (
                    <Link className="underline" to="/lich-hen">
                      Xem lịch hẹn
                    </Link>
                  )}
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Link
                  className="flex min-h-12 items-center gap-2 rounded-full px-6 text-body-16-medium hover:bg-sage"
                  to={scheduleUrl}
                >
                  <img src="/images/booking/back.svg" alt="" />
                  Quay lại
                </Link>
                <Button
                  type="submit"
                  size="lg"
                  className="min-h-[52px]"
                  isLoading={create.isPending}
                >
                  Xác nhận và thanh toán
                </Button>
              </div>
            </form>
          )}
        </div>
        <BookingSummary
          specialtyName={specialty?.name}
          doctorName={doctor ? `${doctor.title} ${doctor.fullName}` : null}
          dateLabel={selection ? formatDateVN(selection.date) : null}
          timeSlotLabel={selection ? formatTimeSlot(selection.timeSlot) : null}
          room={doctor?.room}
          hasInsurance={hasInsurance}
          price={specialty?.price}
        />
      </div>
    </section>
  );
}
