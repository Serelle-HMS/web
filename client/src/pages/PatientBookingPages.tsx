import { PatientModal as Modal } from '../components/PatientModal';
import { PatientInput as Input } from '../components/PatientInput';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { USE_MOCKS } from '../api/mocks';
import type {
  Appointment,
  AppointmentListResponse,
  AppointmentStatusFilter,
  ExamResultDetail,
  ExamResultListItem,
  NotificationsResponse,
  Profile,
  Province,
} from '../api/types';
import { BookingDatePicker } from '../components/BookingDatePicker';
import { BookingSelect } from '../components/BookingSelect';
import { HomeSpecialtyIcon } from '../components/HomeSpecialtyIcon';
import { specialtyIconCode } from '../lib/specialty-paths';
import { formatDateVN, formatIssuedDate, formatTimeSlot, formatVND, todayVN } from '../lib/time';
import { BookingFrame, BookingMessage } from './BookingFrame';
import { BookingInvoice, CancelBooking } from './BookingPaymentPages';
import { canCancel, canPay, paymentPath, statusLabels, visitLabels } from '../lib/bookingJourney';
import { useMarkNotificationsRead } from '../lib/useMarkNotificationsRead';

const filters: AppointmentStatusFilter[] = ['ALL', 'PENDING_PAYMENT', 'PAID', 'CANCELLED'];
const groups = [
  ['today', 'Hôm nay'],
  ['upcoming', 'Sắp tới'],
  ['past', 'Đã qua'],
] as const;

export function PatientAppointmentsPage() {
  const [filter, setFilter] = useState<AppointmentStatusFilter>('ALL');
  const [cancel, setCancel] = useState<Appointment>();
  const [invoice, setInvoice] = useState<number>();
  const appointments = useQuery({
    queryKey: ['appointments', 'list', filter],
    queryFn: () => api.get<AppointmentListResponse>(`/api/appointments?status=${filter}`),
    retry: false,
  });
  const list = appointments.data;
  return (
    <BookingFrame title="Lịch hẹn của tôi">
      <div className="booking-filters" role="group" aria-label="Lọc lịch hẹn">
        {filters.map((value) => (
          <button
            type="button"
            className={`booking-button ${filter === value ? '' : 'booking-button--secondary'}`}
            aria-pressed={filter === value}
            key={value}
            onClick={() => setFilter(value)}
          >
            {value === 'ALL' ? 'Tất cả' : statusLabels[value]}
            {list ? ` (${list.counts[value]})` : ''}
          </button>
        ))}
      </div>
      {!list ? (
        <BookingMessage
          loading={appointments.isPending}
          error={appointments.error}
          onRetry={() => void appointments.refetch()}
        />
      ) : groups.every(([key]) => list[key].length === 0) ? (
        <div className="booking-stack" role="status">
          {filter === 'ALL' ? (
            <>
              <p>Bạn chưa có lịch hẹn.</p>
              <div>
                <Link className="booking-button" to="/dat-lich/chuyen-khoa">
                  Đặt lịch khám
                </Link>
              </div>
            </>
          ) : (
            <p>Không có lịch hẹn ở trạng thái này.</p>
          )}
        </div>
      ) : (
        <div className="booking-stack">
          {groups
            .filter(([key]) => list[key].length > 0)
            .map(([key, label]) => (
              <section className="booking-stack" key={key}>
                <h2 className="text-heading-20">{label}</h2>
                {list[key].map((item) => {
                  const icon = specialtyIconCode(item.specialty.name);
                  return (
                    <article className="booking-panel booking-list-card" key={item.id}>
                      {icon ? <HomeSpecialtyIcon code={icon} /> : <span aria-hidden="true" />}
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3>Khám {item.specialty.name}</h3>
                          <span className="booking-pill" data-state={item.status}>
                            {item.status === 'PAID' && item.visitStatus
                              ? visitLabels[item.visitStatus]
                              : statusLabels[item.status]}
                          </span>
                        </div>
                        <p className="booking-muted">
                          {item.doctor.title} {item.doctor.fullName}
                        </p>
                        <p className="booking-muted">
                          {formatDateVN(item.date)} · {formatTimeSlot(item.timeSlot)}
                        </p>
                      </div>
                      <div className="booking-stack">
                        <p className="font-semibold">
                          {formatVND(item.price)}{' '}
                          {item.payment?.status === 'REFUNDED' && (
                            <span className="booking-muted">· Đã hoàn tiền</span>
                          )}
                        </p>
                        <div className="booking-actions !mt-0">
                          {canPay(item) && (
                            <Link className="booking-button" to={paymentPath(item.id)}>
                              Thanh toán ngay
                            </Link>
                          )}
                          {item.status === 'PAID' && item.visitStatus !== 'NO_SHOW' && (
                            <Link
                              className="booking-button booking-button--secondary"
                              to={`/phieu-kham/${item.id}?view=detail`}
                            >
                              Xem phiếu khám
                            </Link>
                          )}
                          {item.status === 'PAID' && item.invoiceNumber && (
                            <button
                              type="button"
                              className="booking-button booking-button--secondary"
                              onClick={() => setInvoice(item.id)}
                            >
                              Xem hóa đơn
                            </button>
                          )}
                          {canCancel(item) && (
                            <button
                              type="button"
                              className="booking-button booking-button--secondary"
                              onClick={() => setCancel(item)}
                            >
                              Hủy phiếu
                            </button>
                          )}
                          {item.status === 'CANCELLED' && (
                            <Link
                              className="booking-button booking-button--secondary"
                              to={`/dat-lich/chuyen-khoa?specialtyId=${item.specialty.id}`}
                            >
                              Đặt lịch lại
                            </Link>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </section>
            ))}
        </div>
      )}
      {cancel && <CancelBooking appointment={cancel} onClose={() => setCancel(undefined)} />}
      {invoice && <BookingInvoice id={invoice} onClose={() => setInvoice(undefined)} />}
    </BookingFrame>
  );
}

export function PatientResultsPage() {
  const [params, setParams] = useSearchParams();
  const id = Number(params.get('appointmentId'));
  const results = useQuery({
    queryKey: ['exam-results'],
    queryFn: () => api.get<ExamResultListItem[]>('/api/me/exam-results'),
    retry: false,
  });
  const detail = useQuery({
    queryKey: ['exam-results', id],
    queryFn: () => api.get<ExamResultDetail>(`/api/me/exam-results/${id}`),
    enabled: Number.isSafeInteger(id) && id > 0,
    retry: false,
  });
  return (
    <BookingFrame
      title="Kết quả khám"
      subtitle={USE_MOCKS ? 'Bản minh họa chưa kết nối hồ sơ khám thực tế.' : undefined}
    >
      {!results.data ? (
        <BookingMessage
          loading={results.isPending}
          error={results.error}
          onRetry={() => void results.refetch()}
        />
      ) : results.data.length === 0 ? (
        <p role="status">Chưa có kết quả khám để hiển thị.</p>
      ) : (
        <div className="booking-stack">
          {results.data.map((item) => (
            <article className="record-row" key={item.appointmentId}>
              <h2>{item.specialty.name}</h2>
              <p className="booking-muted">
                {formatDateVN(item.date)} · {item.doctorName}
              </p>
              <p>{item.summary}</p>
              {item.medicationCount > 0 && (
                <p className="booking-muted">Đơn thuốc gồm {item.medicationCount} loại thuốc</p>
              )}
              <div className="booking-actions">
                <button
                  type="button"
                  className="booking-button booking-button--secondary"
                  onClick={() => setParams({ appointmentId: String(item.appointmentId) })}
                >
                  Xem chi tiết
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
      {Number.isSafeInteger(id) && id > 0 && (
        <Modal open title="Chi tiết kết quả khám" onClose={() => setParams({})}>
          {detail.data ? (
            <div className="booking-stack">
              <h3 className="text-title-16">
                {detail.data.specialty.name} · {formatDateVN(detail.data.date)}
              </h3>
              <p>
                {detail.data.doctor.title} {detail.data.doctor.fullName}
              </p>
              <p>{detail.data.resultText}</p>
              {detail.data.labResults && (
                <div>
                  <h3 className="font-semibold">Kết quả xét nghiệm</h3>
                  <p>{detail.data.labResults}</p>
                </div>
              )}
              {detail.data.prescription.length > 0 && (
                <div>
                  <h3 className="font-semibold">Đơn thuốc</h3>
                  <ul className="list-disc pl-4">
                    {detail.data.prescription.map((item) => (
                      <li key={item.id}>
                        {item.name} · {item.dosage} · {item.instructions}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {detail.data.images.map((item) => (
                <a className="underline" href={item.url} key={item.id}>
                  {item.name}
                </a>
              ))}
              {detail.data.followUpDate && (
                <p>Tái khám ngày {formatDateVN(detail.data.followUpDate)}</p>
              )}
            </div>
          ) : (
            <BookingMessage
              loading={detail.isPending}
              error={detail.error}
              onRetry={() => void detail.refetch()}
            />
          )}
        </Modal>
      )}
    </BookingFrame>
  );
}

export function PatientNotificationsPage() {
  const query = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.get<NotificationsResponse>('/api/me/notifications'),
    // Tải lại giữa chừng sẽ làm mất chữ "Chưa đọc" của những dòng người dùng đang xem.
    refetchOnWindowFocus: false,
    retry: false,
  });
  // Chế độ mock hiện thông báo mẫu nên không đánh dấu thông báo thật.
  useMarkNotificationsRead(!USE_MOCKS && query.isSuccess && query.isFetchedAfterMount);
  return (
    <BookingFrame
      title="Thông báo"
      subtitle={USE_MOCKS ? 'Bản minh họa chưa kết nối thông báo cá nhân.' : undefined}
    >
      {!query.data ? (
        <BookingMessage
          loading={query.isPending}
          error={query.error}
          onRetry={() => void query.refetch()}
        />
      ) : query.data.items.length === 0 ? (
        <p role="status">Bạn chưa có thông báo.</p>
      ) : (
        <div className="booking-stack">
          {query.data.items.map((item) => (
            <article className="record-row" key={item.id}>
              <h2>{item.title}</h2>
              <p>{item.body}</p>
              <p className="booking-muted">
                {!item.isRead && 'Chưa đọc · '}
                {formatIssuedDate(item.createdAt)}
              </p>
              {item.target.type === 'APPOINTMENT' && (
                <Link className="underline" to={`/phieu-kham/${item.target.id}`}>
                  Xem phiếu khám
                </Link>
              )}
              {item.target.type === 'RESULT' && (
                <Link className="underline" to={`/ket-qua-kham?appointmentId=${item.target.id}`}>
                  Xem kết quả
                </Link>
              )}
            </article>
          ))}
        </div>
      )}
    </BookingFrame>
  );
}

type ProfileInput = Pick<
  Profile,
  | 'fullName'
  | 'dateOfBirth'
  | 'gender'
  | 'phone'
  | 'provinceCode'
  | 'ward'
  | 'street'
  | 'allergyStatus'
  | 'allergyNote'
>;
const allergyOptions = [
  ['UNDECLARED', 'Chưa khai báo', 'Chưa từng kiểm tra hoặc chưa nhớ rõ tiền sử dị ứng'],
  ['NONE', 'Không có dị ứng', 'Chưa ghi nhận dị ứng với thuốc hay thực phẩm'],
  ['HAS', 'Có tiền sử dị ứng', 'Cần cảnh báo cho bác sĩ trước khi kê đơn hoặc thủ thuật'],
] as const satisfies ReadonlyArray<readonly [Profile['allergyStatus'], string, string]>;

const commonAllergens = [
  'Penicillin / Kháng sinh',
  'NSAID / Aspirin',
  'Thuốc cản quang / Gây tê',
  'Hải sản / Thực phẩm',
  'Phấn hoa / Thời tiết',
] as const;

const allergySeverities = [
  ['Nhẹ', 'Nổi mẩn, ngứa ngoài da'],
  ['Trung bình', 'Sưng môi/mắt, mề đay'],
  ['Nặng', 'Khó thở, sốc phản vệ'],
] as const;

function splitAllergyMeta(raw?: string | null): { severity: string; detail: string } {
  const trimmed = raw?.trim() ?? '';
  const match = /^\[Mức độ:\s*([^\]]+)\]\s*(.*)$/i.exec(trimmed);
  if (!match) return { severity: '', detail: trimmed };
  return { severity: match[1].trim(), detail: match[2].trim() };
}

function buildAllergyString(severity: string, detail: string) {
  const cleanDetail = detail.trim();
  if (!cleanDetail) return '';
  return severity ? `[Mức độ: ${severity}] ${cleanDetail}` : cleanDetail;
}

function ProfileEditor({
  profile,
  returnTo,
}: {
  profile: Profile | null;
  returnTo: string | null;
}) {
  const { state } = useLocation();
  const navigate = useNavigate();
  const initialAllergy = splitAllergyMeta(profile?.allergyNote);
  const [allergy, setAllergy] = useState(profile?.allergyStatus ?? 'UNDECLARED');
  const [allergySeverity, setAllergySeverity] = useState(initialAllergy.severity || 'Trung bình');
  const [allergyDetail, setAllergyDetail] = useState(initialAllergy.detail);
  const [province, setProvince] = useState(profile?.provinceCode ?? '');
  const [gender, setGender] = useState(profile?.gender ?? '');
  const [dob, setDob] = useState(profile?.dateOfBirth.slice(0, 10) ?? '');
  const client = useQueryClient();
  const provinces = useQuery({
    queryKey: ['provinces'],
    queryFn: () => api.get<Province[]>('/api/locations/provinces'),
    retry: false,
  });
  const mutation = useMutation({
    mutationFn: (input: ProfileInput) => api.put<{ profile: Profile }>('/api/me/profile', input),
    onSuccess: (data) => {
      client.setQueryData(['me', 'profile'], data);
      if (returnTo) {
        navigate(returnTo, { replace: true, state: { hasInsurance: state?.hasInsurance } });
      }
    },
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? '');
    const gender = text('gender');
    if (gender !== 'MALE' && gender !== 'FEMALE') return;
    mutation.mutate({
      fullName: text('fullName').trim(),
      dateOfBirth: text('dateOfBirth'),
      gender,
      phone: text('phone'),
      provinceCode: province,
      ward: text('ward'),
      street: text('street'),
      allergyStatus: allergy,
      allergyNote: allergy === 'HAS' ? text('allergyNote') : null,
    });
  }
  const fields = mutation.error instanceof ApiError ? mutation.error.fields : {};
  return (
    <form
      className="booking-panel booking-stack patient-editor"
      onChange={() => {
        if (mutation.isSuccess) mutation.reset();
      }}
      onSubmit={submit}
    >
      {profile && (
        <dl className="booking-details border-b border-line pb-4">
          <div>
            <dt>Mã bệnh nhân</dt>
            <dd>{profile.patientCode}</dd>
          </div>
          <div>
            <dt>Email đăng nhập</dt>
            <dd>{profile.email}</dd>
          </div>
        </dl>
      )}
      <section className="patient-section" aria-labelledby="patient-personal-heading">
        <h2 id="patient-personal-heading" className="patient-section__title">
          Thông tin cá nhân
        </h2>
        <div className="patient-fields-grid">
          <Input
            label="Họ và tên"
            name="fullName"
            defaultValue={profile?.fullName ?? ''}
            error={fields?.fullName}
            required
          />
          <div className="patient-field">
            <span className="patient-field__label">
              Ngày sinh <span className="font-semibold text-[#d92d20]">*</span>
            </span>
            <BookingDatePicker
              name="dateOfBirth"
              value={dob}
              enableYearMonthSelect
              maxDate={todayVN()}
              placeholder="Chọn ngày sinh"
              onChange={(nextDob) => {
                setDob(nextDob);
                if (mutation.isSuccess) mutation.reset();
              }}
            />
            {fields?.dateOfBirth && <small role="alert">{fields.dateOfBirth}</small>}
          </div>
          <div className="patient-field">
            <span className="patient-field__label">
              Giới tính <span className="font-semibold text-[#d92d20]">*</span>
            </span>
            <BookingSelect
              name="gender"
              ariaLabel="Giới tính"
              value={gender}
              placeholder="Chọn giới tính"
              options={[
                { value: 'FEMALE', label: 'Nữ' },
                { value: 'MALE', label: 'Nam' },
              ]}
              onChange={(nextGender) => {
                setGender(nextGender);
                if (mutation.isSuccess) mutation.reset();
              }}
            />
            {fields?.gender && <small role="alert">{fields.gender}</small>}
          </div>
          <Input
            label="Số điện thoại"
            name="phone"
            type="tel"
            defaultValue={profile?.phone ?? ''}
            error={fields?.phone}
            required
          />
        </div>
      </section>
      <section className="patient-section" aria-labelledby="patient-address-heading">
        <h2 id="patient-address-heading" className="patient-section__title">
          Địa chỉ liên hệ
        </h2>
        {provinces.isError && (
          <BookingMessage error={provinces.error} onRetry={() => void provinces.refetch()} />
        )}
        <div className="patient-fields-grid">
          <div className="patient-field">
            <span className="patient-field__label">
              Tỉnh hoặc thành phố <span className="font-semibold text-[#d92d20]">*</span>
            </span>
            <BookingSelect
              name="provinceCode"
              ariaLabel="Tỉnh hoặc thành phố"
              value={province}
              placeholder={provinces.isPending ? 'Đang tải danh sách…' : 'Chọn tỉnh hoặc thành phố'}
              options={[
                ...(profile?.provinceCode &&
                !provinces.data?.some((item) => item.code === profile.provinceCode)
                  ? [{ value: profile.provinceCode, label: profile.provinceName }]
                  : []),
                ...(provinces.data ?? []).map((item) => ({
                  value: item.code,
                  label: item.name,
                })),
              ]}
              onChange={(nextProvince) => {
                setProvince(nextProvince);
                if (mutation.isSuccess) mutation.reset();
              }}
            />
            {fields?.provinceCode && <small role="alert">{fields.provinceCode}</small>}
          </div>
          <Input
            label="Phường hoặc xã"
            name="ward"
            defaultValue={profile?.ward ?? ''}
            error={fields?.ward}
            required
          />
          <div className="patient-field--wide">
            <Input
              label="Số nhà và tên đường"
              name="street"
              defaultValue={profile?.street ?? ''}
              error={fields?.street}
              required
            />
          </div>
        </div>
      </section>
      <fieldset className="profile-allergy">
        <legend>Tiền sử dị ứng thuốc &amp; tác nhân</legend>
        <div className="profile-allergy-cards">
          {allergyOptions.map(([value, label, desc]) => (
            <label
              key={value}
              className="profile-allergy-card"
              data-selected={allergy === value}
              data-tone={value === 'HAS' ? 'danger' : 'default'}
            >
              <span className="profile-allergy-card__head">
                <input
                  type="radio"
                  name="allergyStatus"
                  value={value}
                  checked={allergy === value}
                  onChange={() => setAllergy(value)}
                />
                <span>{label}</span>
              </span>
              <span className="profile-allergy-card__desc">{desc}</span>
            </label>
          ))}
        </div>
        {allergy === 'HAS' && (
          <div className="profile-allergy-intake">
            <input
              type="hidden"
              name="allergyNote"
              value={buildAllergyString(allergySeverity, allergyDetail)}
            />
            <div className="profile-allergy-block">
              <span className="profile-allergy-block__label">Chọn nhanh tác nhân phổ biến</span>
              <div className="profile-allergy-chips">
                {commonAllergens.map((item) => {
                  const active = allergyDetail.toLowerCase().includes(item.toLowerCase());
                  return (
                    <button
                      key={item}
                      type="button"
                      className="profile-allergy-chip"
                      aria-pressed={active}
                      onClick={() => {
                        setAllergyDetail((prev) => {
                          const parts = prev
                            .split(/,\s*/)
                            .map((s) => s.trim())
                            .filter(Boolean);
                          if (active) {
                            return parts
                              .filter((p) => p.toLowerCase() !== item.toLowerCase())
                              .join(', ');
                          }
                          return [...parts, item].join(', ');
                        });
                      }}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="profile-allergy-block">
              <span className="profile-allergy-block__label">Mức độ phản ứng ghi nhận</span>
              <div
                className="profile-allergy-severity"
                role="group"
                aria-label="Mức độ phản ứng dị ứng"
              >
                {allergySeverities.map(([sev, hint]) => (
                  <button
                    key={sev}
                    type="button"
                    aria-pressed={allergySeverity === sev}
                    onClick={() => setAllergySeverity(sev)}
                  >
                    <strong>{sev}</strong>
                    <span>{hint}</span>
                  </button>
                ))}
              </div>
            </div>

            <Input
              label="Chi tiết tác nhân & biểu hiện dị ứng"
              value={allergyDetail}
              placeholder="Ví dụ: Dị ứng penicillin (nổi mề đay), hải sản có vỏ…"
              onChange={(event) => setAllergyDetail(event.target.value)}
              error={fields?.allergyNote}
              required
            />
            <p className="profile-allergy-clinical-note">
              Cảnh báo này sẽ tự động đính kèm vào phiếu đặt khám để bác sĩ sàng lọc trước khi kê
              đơn.
            </p>
          </div>
        )}
      </fieldset>
      {mutation.isError && <BookingMessage error={mutation.error} />}
      {mutation.isSuccess && <p role="status">Đã lưu hồ sơ bệnh nhân.</p>}
      <div className="booking-actions">
        {returnTo && (profile || mutation.isSuccess) && (
          <Link
            className="booking-button booking-button--secondary"
            to={returnTo}
            state={{ hasInsurance: state?.hasInsurance }}
          >
            {returnTo.startsWith('/dat-lich/xac-nhan')
              ? 'Quay lại xác nhận lịch'
              : 'Tiếp tục đặt lịch'}
          </Link>
        )}
        {mutation.isSuccess && !returnTo && (
          <Link className="booking-button" to="/dat-lich/chuyen-khoa">
            Đặt lịch khám
          </Link>
        )}
        <button
          className="booking-button"
          type="submit"
          disabled={mutation.isPending || mutation.isSuccess || (provinces.isPending && !province)}
        >
          {mutation.isPending ? 'Đang lưu…' : returnTo ? 'Lưu và quay lại đặt khám' : 'Lưu hồ sơ'}
        </button>
      </div>
    </form>
  );
}

export function PatientProfilePage() {
  const { state } = useLocation();
  const returnTo =
    typeof state?.returnTo === 'string' &&
    /^\/dat-lich\/(xac-nhan|bac-si|chuyen-khoa)(\?|$)/.test(state.returnTo)
      ? state.returnTo
      : null;
  const profile = useQuery({
    queryKey: ['me', 'profile'],
    queryFn: () => api.get<{ profile: Profile | null }>('/api/me/profile'),
    retry: false,
  });
  return (
    <BookingFrame
      title="Hồ sơ bệnh nhân"
      subtitle="Kiểm tra thông tin cá nhân và cập nhật tiền sử dị ứng trước khi đặt lịch."
    >
      {profile.data ? (
        <ProfileEditor profile={profile.data.profile} returnTo={returnTo} />
      ) : (
        <BookingMessage
          loading={profile.isPending}
          error={profile.error}
          onRetry={() => void profile.refetch()}
        />
      )}
    </BookingFrame>
  );
}
