// P6/P7 · Xác nhận đặt khám (bước 3): người khám, Bảo hiểm y tế, tạo phiếu chờ thanh toán.
// Lịch đã chọn ở bước 2 được truyền qua query: /dat-lich/xac-nhan?doctorId=1&date=2026-12-04&timeSlot=09:00

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, CalendarX, ChevronLeft, Info } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ApiError, apiClient } from '../api/client';
import type { Appointment, Profile, Specialty } from '../api/types';
import {
  AllergyAlert,
  BookingSummary,
  Button,
  EmptyState,
  RadioCard,
  useToast,
} from '../components';
import { GENDER_LABELS } from '../lib/labels';
import { TIME_SLOTS, type TimeSlot } from '../lib/rules';
import { formatDateVN, formatShortDateVN, formatTimeSlot } from '../lib/time';
import { BookingFrame } from './BookingFrame';

const BOOKING_PATH = '/dat-lich/bac-si';
const NETWORK_ERROR_MESSAGE = 'Không thể kết nối máy chủ. Vui lòng kiểm tra mạng và thử lại.';
const INSURANCE_REQUIRED_MESSAGE = 'Vui lòng chọn một trong hai lựa chọn bảo hiểm y tế.';
const PROFILE_REQUIRED_TOAST = 'Vui lòng tạo hồ sơ bệnh nhân trước khi đặt khám.';

// Lỗi cần đưa bệnh nhân về bước 2 để chọn lại lịch (Quy ước mã nguồn 6.6).
const RESELECT_CODES = new Set(['SLOT_FULL', 'SLOT_PASSED', 'DATE_NOT_ALLOWED']);

interface BookingSelection {
  doctorId: number;
  date: string;
  timeSlot: TimeSlot;
}

interface CreateAppointmentPayload extends BookingSelection {
  hasInsurance: boolean;
}

function readSelection(params: URLSearchParams): BookingSelection | null {
  const doctorId = Number(params.get('doctorId'));
  const date = params.get('date') ?? '';
  const timeSlot = params.get('timeSlot') ?? '';
  const isValid =
    Number.isInteger(doctorId) &&
    doctorId > 0 &&
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    (TIME_SLOTS as readonly string[]).includes(timeSlot);
  return isValid ? { doctorId, date, timeSlot: timeSlot as TimeSlot } : null;
}

/** "0901234567" -> "0901 234 567" */
function formatPhone(phone: string): string {
  return phone.replace(/^(\d{4})(\d{3})(\d{3})$/, '$1 $2 $3');
}

function ReadonlyField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="text-caption-12 text-ink-secondary">{label}</span>
      <span className="break-words text-body-16-medium text-ink">{value}</span>
    </div>
  );
}

function ErrorBox({ message, children }: { message: string; children?: ReactNode }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-md bg-danger-bg px-4 py-3 text-body-14-medium text-danger-text"
    >
      <AlertTriangle size={18} strokeWidth={1.75} className="mt-0.5 shrink-0" />
      <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="min-w-0 flex-1">{message}</p>
        {children}
      </div>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="flex flex-col gap-8" aria-busy="true" aria-label="Đang tải thông tin đặt khám">
      <div className="h-10 animate-pulse rounded-md bg-mist" />
      <div className="flex flex-col gap-8 lg:flex-row">
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <div className="h-[300px] animate-pulse rounded-lg border border-line bg-surface" />
          <div className="h-[200px] animate-pulse rounded-lg border border-line bg-surface" />
        </div>
        <div className="h-[360px] w-full max-w-[360px] shrink-0 animate-pulse rounded-lg border border-line bg-surface" />
      </div>
    </div>
  );
}

export function BookingConfirmPage() {
  const [params] = useSearchParams();
  const returnTo = `/dat-lich/xac-nhan?${params.toString()}`;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const selection = readSelection(params);

  const [hasInsurance, setHasInsurance] = useState<boolean | null>(null);
  const [insuranceError, setInsuranceError] = useState(false);
  const [submitError, setSubmitError] = useState<{ code?: string; message: string } | null>(null);

  const profileQuery = useQuery<{ profile: Profile | null }, ApiError>({
    queryKey: ['me', 'profile'],
    queryFn: () => apiClient.get<{ profile: Profile | null }>('/api/me/profile'),
    enabled: selection !== null,
  });
  const specialtiesQuery = useQuery<Specialty[], ApiError>({
    queryKey: ['specialties'],
    queryFn: () => apiClient.get<Specialty[]>('/api/specialties'),
    enabled: selection !== null,
  });

  const profile = profileQuery.data?.profile ?? null;
  const profileMissing = profileQuery.isSuccess && profile === null;

  // Chưa có hồ sơ thì không đặt khám được: chuyển sang P2 (cùng cách xử lý PROFILE_REQUIRED).
  useEffect(() => {
    if (profileMissing) {
      showToast({ tone: 'info', title: PROFILE_REQUIRED_TOAST });
      navigate('/ho-so', { replace: true, state: { returnTo } });
    }
  }, [profileMissing, showToast, navigate, returnTo]);

  const specialty = specialtiesQuery.data?.find((item) =>
    item.doctors.some((doctor) => doctor.id === selection?.doctorId),
  );
  const doctor = specialty?.doctors.find((item) => item.id === selection?.doctorId);

  const createMutation = useMutation<Appointment, unknown, CreateAppointmentPayload>({
    mutationFn: (payload) => apiClient.post<Appointment>('/api/appointments', payload),
    onSuccess: (appointment) => {
      void queryClient.invalidateQueries({ queryKey: ['appointments'] });
      void queryClient.invalidateQueries({ queryKey: ['doctors', appointment.doctor.id] });
      navigate(`/dat-lich/thanh-toan/${appointment.id}`);
    },
    onError: (err) => {
      if (!(err instanceof ApiError)) {
        setSubmitError({ message: NETWORK_ERROR_MESSAGE });
        return;
      }
      if (err.code === 'PROFILE_REQUIRED') {
        showToast({ tone: 'info', title: PROFILE_REQUIRED_TOAST });
        navigate('/ho-so', { state: { returnTo } });
        return;
      }
      if (RESELECT_CODES.has(err.code)) {
        void queryClient.invalidateQueries({ queryKey: ['doctors', selection?.doctorId] });
      }
      setSubmitError({ code: err.code, message: err.message });
    },
  });

  const handleConfirm = () => {
    if (!selection) return;
    if (hasInsurance === null) {
      setInsuranceError(true);
      return;
    }
    setSubmitError(null);
    createMutation.mutate({ ...selection, hasInsurance });
  };

  const handleInsuranceChange = (value: string) => {
    setHasInsurance(value === 'yes');
    setInsuranceError(false);
  };

  const goToBooking = () =>
    navigate({
      pathname: BOOKING_PATH,
      search:
        selection && specialty
          ? new URLSearchParams({
              specialtyId: String(specialty.id),
              doctorId: String(selection.doctorId),
              date: selection.date,
              timeSlot: selection.timeSlot,
            }).toString()
          : '',
    });

  // Trạng thái trống: chưa chọn lịch khám ở bước 2, hoặc bác sĩ không còn trong danh sách.
  const showEmpty = selection === null || (specialtiesQuery.isSuccess && (!specialty || !doctor));
  const isLoading =
    !showEmpty && (profileQuery.isPending || specialtiesQuery.isPending || profileMissing);
  const loadError = profileQuery.error ?? specialtiesQuery.error;

  const refetchAll = () => {
    void profileQuery.refetch();
    void specialtiesQuery.refetch();
  };

  if (showEmpty) {
    return (
      <BookingFrame title="Xác nhận thông tin khám" step={3}>
        <EmptyState
          icon={<CalendarX size={28} strokeWidth={1.75} />}
          title="Chưa có lịch khám để xác nhận"
          description="Hãy chọn chuyên khoa, bác sĩ, ngày và khung giờ khám trước khi xác nhận."
          action={<Button onClick={() => navigate('/dat-lich/chuyen-khoa')}>Đặt lịch khám</Button>}
        />
      </BookingFrame>
    );
  }

  if (loadError && !isLoading) {
    return (
      <BookingFrame title="Xác nhận thông tin khám" step={3}>
        <div
          role="alert"
          className="rounded-lg border border-line bg-danger-bg p-6 text-danger-text"
        >
          <p className="text-title-16">Không thể tải thông tin đặt khám</p>
          <p className="mt-1 text-body-14">{loadError.message}</p>
          <Button variant="secondary" size="sm" className="mt-4" onClick={refetchAll}>
            Thử lại
          </Button>
        </div>
      </BookingFrame>
    );
  }

  if (isLoading || !selection || !profile || !specialty || !doctor) {
    return (
      <BookingFrame title="Xác nhận thông tin khám" step={3}>
        <LoadingSkeleton />
      </BookingFrame>
    );
  }

  return (
    <BookingFrame
      title="Xác nhận thông tin khám"
      subtitle="Kiểm tra thông tin trước khi giữ chỗ."
      step={3}
    >
      <div className="booking-columns">
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <section className="booking-panel flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <h2 className="text-heading-20 text-forest">Người khám</h2>
              <Link
                to="/ho-so"
                state={{ returnTo }}
                className="text-body-14-medium text-forest underline"
              >
                Sửa hồ sơ
              </Link>
            </div>
            <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <ReadonlyField label="Họ và tên" value={profile.fullName} />
              <ReadonlyField label="Mã người bệnh" value={profile.patientCode} />
              <ReadonlyField label="Ngày sinh" value={formatShortDateVN(profile.dateOfBirth)} />
              <ReadonlyField label="Giới tính" value={GENDER_LABELS[profile.gender]} />
              <ReadonlyField label="Số điện thoại" value={formatPhone(profile.phone)} />
              <ReadonlyField label="Email nhận phiếu" value={profile.email} />
            </div>
            <AllergyAlert status={profile.allergyStatus} note={profile.allergyNote} />
          </section>

          <section className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-6">
            <h2 className="text-heading-20 text-forest">Bảo hiểm y tế</h2>
            <p className="text-body-14 text-ink-secondary">
              Phòng khám cần biết để chuẩn bị giấy tờ khi bạn đến. Giá khám đặt trước không thay
              đổi.
            </p>
            <div role="radiogroup" aria-label="Bảo hiểm y tế" className="grid gap-3 sm:grid-cols-2">
              <RadioCard
                name="hasInsurance"
                value="yes"
                checked={hasInsurance === true}
                onChange={handleInsuranceChange}
                title="Có thẻ BHYT"
                description="Mang thẻ BHYT hoặc ứng dụng VssID khi đến khám"
                className="flex-1"
              />
              <RadioCard
                name="hasInsurance"
                value="no"
                checked={hasInsurance === false}
                onChange={handleInsuranceChange}
                title="Không có thẻ BHYT"
                description="Khám dịch vụ theo giá niêm yết"
                className="flex-1"
              />
            </div>
            {insuranceError && (
              <p role="alert" className="text-body-14 text-danger-text">
                {INSURANCE_REQUIRED_MESSAGE}
              </p>
            )}
          </section>

          <div className="flex items-center gap-3 rounded-md bg-mist p-4">
            <Info size={18} strokeWidth={1.75} className="shrink-0 text-ink-secondary" />
            <p className="text-body-14 text-ink-secondary">
              Sau khi xác nhận, phiếu chuyển sang Chờ thanh toán và vẫn giữ chỗ cho đến khi bạn
              thanh toán hoặc hủy.
            </p>
          </div>

          {submitError && (
            <ErrorBox message={submitError.message}>
              {submitError.code === 'TOO_MANY_PENDING' && (
                <Link to="/lich-hen" className="shrink-0 text-body-14-medium underline">
                  Xem lịch hẹn
                </Link>
              )}
              {submitError.code && RESELECT_CODES.has(submitError.code) && (
                <Button variant="danger-soft" size="sm" className="shrink-0" onClick={goToBooking}>
                  {submitError.code === 'DATE_NOT_ALLOWED'
                    ? 'Chọn ngày khác'
                    : 'Chọn khung giờ khác'}
                </Button>
              )}
            </ErrorBox>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button
              variant="ghost"
              size="lg"
              leftIcon={<ChevronLeft size={20} strokeWidth={1.75} />}
              onClick={goToBooking}
              disabled={createMutation.isPending}
            >
              Quay lại
            </Button>
            <Button
              size="lg"
              className="booking-button"
              onClick={handleConfirm}
              isLoading={createMutation.isPending}
            >
              Xác nhận và thanh toán
            </Button>
          </div>
        </div>

        <BookingSummary
          className="shrink-0"
          specialtyName={specialty.name}
          doctorName={`${doctor.title} ${doctor.fullName}`}
          dateLabel={formatDateVN(selection.date)}
          timeSlotLabel={formatTimeSlot(selection.timeSlot)}
          hideRoom
          hasInsurance={hasInsurance}
          price={specialty.price}
        />
      </div>
    </BookingFrame>
  );
}
