import { PatientModal as Modal } from '../components/PatientModal';
import { PatientAllergyAlert } from '../components/PatientAllergyAlert';
// P6/P7 · Xác nhận đặt khám (bước 3): người khám, Bảo hiểm y tế, tạo phiếu chờ thanh toán.
// Lịch đã chọn ở bước 2 được truyền qua query: /dat-lich/xac-nhan?doctorId=1&date=2026-12-04&timeSlot=09:00

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, CalendarX, ChevronLeft, Info } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { ApiError, apiClient } from '../api/client';
import type { Appointment, Profile, Specialty } from '../api/types';
import { BookingSummary, Button, EmptyState, RadioCard, useToast } from '../components';
import { GENDER_LABELS } from '../lib/labels';
import { TIME_SLOTS, type TimeSlot } from '../lib/rules';
import { dayjs, formatDateVN, formatShortDateVN, formatTimeSlot } from '../lib/time';
import { BookingFrame } from './BookingFrame';

const BOOKING_PATH = '/dat-lich/bac-si';
const NETWORK_ERROR_MESSAGE = 'Không thể kết nối máy chủ. Vui lòng kiểm tra mạng và thử lại.';
const INSURANCE_REQUIRED_MESSAGE = 'Cho biết bạn có thẻ bảo hiểm y tế hay không.';
const PROFILE_REQUIRED_TOAST = 'Vui lòng hoàn tất hồ sơ bệnh nhân trước khi đặt lịch.';

// Lỗi cần đưa bệnh nhân về bước 2 để chọn lại lịch (Quy ước mã nguồn 6.6).
const RESELECT_CODES = new Set([
  'SLOT_FULL',
  'SLOT_PASSED',
  'DATE_NOT_ALLOWED',
  'DUPLICATE_BOOKING',
]);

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
    Number.isSafeInteger(doctorId) &&
    doctorId > 0 &&
    dayjs(date, 'YYYY-MM-DD', true).isValid() &&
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

export function BookingConfirmPage() {
  const [params] = useSearchParams();
  const returnTo = `/dat-lich/xac-nhan?${params.toString()}`;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const selection = readSelection(params);

  const { state } = useLocation();
  const [hasInsurance, setHasInsurance] = useState<boolean | null>(() => {
    if (typeof state?.hasInsurance === 'boolean') return state.hasInsurance;
    const paramIns = params.get('insurance');
    if (paramIns === 'yes') return true;
    if (paramIns === 'no') return false;
    return null;
  });
  const [slotFullOpen, setSlotFullOpen] = useState(false);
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
      navigate('/ho-so', { replace: true, state: { returnTo, hasInsurance } });
    }
  }, [profileMissing, showToast, navigate, returnTo, hasInsurance]);

  const specialty = specialtiesQuery.data?.find(
    (item) =>
      (!params.has('specialtyId') || item.id === Number(params.get('specialtyId'))) &&
      item.doctors.some((doctor) => doctor.id === selection?.doctorId),
  );
  const doctor = specialty?.doctors.find((item) => item.id === selection?.doctorId);

  const createMutation = useMutation<Appointment, unknown, CreateAppointmentPayload>({
    mutationFn: (payload) => apiClient.post<Appointment>('/api/appointments', payload),
    onSuccess: (appointment) => {
      void queryClient.invalidateQueries({ queryKey: ['appointments'] });
      void queryClient.invalidateQueries({ queryKey: ['doctors', appointment.doctor.id] });
      queryClient.setQueryData(['appointments', appointment.id], appointment);
      navigate('/dat-lich/thanh-toan/' + appointment.id);
    },
    onError: (err) => {
      if (!(err instanceof ApiError)) {
        setSubmitError({ message: NETWORK_ERROR_MESSAGE });
        return;
      }
      if (err.code === 'PROFILE_REQUIRED') {
        showToast({ tone: 'info', title: PROFILE_REQUIRED_TOAST });
        navigate('/ho-so', { state: { returnTo, hasInsurance } });
        return;
      }
      if (RESELECT_CODES.has(err.code)) {
        void queryClient.invalidateQueries({ queryKey: ['specialties'] });
        void queryClient.invalidateQueries({ queryKey: ['doctors', selection?.doctorId] });
      }
      setSubmitError({ code: err.code, message: err.message });
      if (err.code === 'SLOT_FULL') setSlotFullOpen(true);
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
              ...(!RESELECT_CODES.has(submitError?.code ?? '') && {
                doctorId: String(selection.doctorId),
              }),
              ...(params.get('preferredDoctorId') && {
                preferredDoctorId: params.get('preferredDoctorId')!,
              }),
              ...(submitError?.code !== 'DATE_NOT_ALLOWED' && { date: selection.date }),
              ...(!RESELECT_CODES.has(submitError?.code ?? '') && { timeSlot: selection.timeSlot }),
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
          <p className="text-title-16">Chưa tải được thông tin lịch khám</p>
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
        <p className="booking-muted" role="status">
          Đang tải thông tin lịch khám…
        </p>
      </BookingFrame>
    );
  }

  return (
    <BookingFrame
      title="Xác nhận thông tin khám"
      subtitle="Kiểm tra thông tin người khám, bảo hiểm y tế và chi tiết buổi khám trước khi thanh toán."
      step={3}
    >
      <div className="booking-columns">
        <div className="booking-stack">
          <section className="booking-panel flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h2 className="text-heading-20 text-forest">Người khám</h2>
              <Link
                to="/ho-so"
                state={{ returnTo, hasInsurance }}
                className="text-body-14-medium text-forest underline"
              >
                Sửa hồ sơ
              </Link>
            </div>
            <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <ReadonlyField label="Họ và tên" value={profile.fullName} />
              <ReadonlyField label="Mã bệnh nhân" value={profile.patientCode} />
              <ReadonlyField label="Ngày sinh" value={formatShortDateVN(profile.dateOfBirth)} />
              <ReadonlyField label="Giới tính" value={GENDER_LABELS[profile.gender]} />
              <ReadonlyField label="Số điện thoại" value={formatPhone(profile.phone)} />
              <ReadonlyField label="Email" value={profile.email} />
            </div>
            <PatientAllergyAlert status={profile.allergyStatus} note={profile.allergyNote} />
          </section>

          <section className="booking-panel flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h2 className="text-heading-20 text-forest">Chi tiết buổi khám</h2>
              <button
                type="button"
                onClick={goToBooking}
                disabled={createMutation.isPending}
                className="text-body-14-medium text-forest underline cursor-pointer"
              >
                Chỉnh sửa
              </button>
            </div>
            <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <ReadonlyField label="Chuyên khoa" value={specialty.name} />
              <ReadonlyField
                label="Bác sĩ phụ trách"
                value={`${doctor.title} ${doctor.fullName}`}
              />
              <ReadonlyField label="Ngày khám" value={formatDateVN(selection.date)} />
              <ReadonlyField label="Khung giờ" value={formatTimeSlot(selection.timeSlot)} />
            </div>
          </section>

          <section className="booking-panel flex flex-col gap-3">
            <h2 className="text-heading-20 text-forest">Bảo hiểm y tế</h2>
            <p className="text-body-14 text-ink-secondary">
              Lựa chọn này không làm thay đổi giá khám hiển thị.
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

          <div className="flex items-start gap-2 text-ink-secondary">
            <Info size={18} strokeWidth={1.75} className="mt-0.5 shrink-0 text-ink-secondary" />
            <p className="text-body-14 text-ink-secondary">
              Sau khi xác nhận, lịch hẹn được giữ chỗ cho đến khi bạn thanh toán hoặc hủy phiếu.
            </p>
          </div>

          <Modal
            open={slotFullOpen}
            title="Khung giờ này đã hết chỗ"
            onClose={() => setSlotFullOpen(false)}
            actions={
              <>
                <Button variant="ghost" onClick={() => setSlotFullOpen(false)}>
                  Đóng
                </Button>
                <Button onClick={goToBooking}>Chọn giờ khác</Button>
              </>
            }
          >
            <p>Có người vừa đặt kịp trước bạn. Vui lòng chọn khung giờ khác.</p>
          </Modal>
          {submitError && (
            <ErrorBox message={submitError.message}>
              {(submitError.code === 'TOO_MANY_PENDING' ||
                submitError.code === 'DUPLICATE_BOOKING') && (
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
        </div>

        <BookingSummary
          className="visit-review lg:sticky lg:top-24"
          specialtyName={specialty.name}
          doctorName={`${doctor.title} ${doctor.fullName}`}
          dateLabel={formatDateVN(selection.date)}
          timeSlotLabel={formatTimeSlot(selection.timeSlot)}
          hideRoom
          hasInsurance={hasInsurance}
          price={specialty.price}
          footer={
            <div className="flex flex-col gap-2.5 pt-2">
              <Button
                size="lg"
                className="booking-button w-full"
                onClick={handleConfirm}
                disabled={
                  RESELECT_CODES.has(submitError?.code ?? '') ||
                  submitError?.code === 'TOO_MANY_PENDING'
                }
                isLoading={createMutation.isPending}
              >
                Xác nhận và thanh toán
              </Button>
              <Button
                variant="ghost"
                size="md"
                className="w-full"
                leftIcon={<ChevronLeft size={18} strokeWidth={1.75} />}
                onClick={goToBooking}
                disabled={createMutation.isPending}
              >
                Quay lại
              </Button>
            </div>
          }
        />
      </div>
    </BookingFrame>
  );
}
