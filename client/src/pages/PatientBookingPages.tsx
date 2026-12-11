import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { api, ApiError } from '../api/client';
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
import { Input, Modal } from '../components';
import { OrganDisplay } from '../components/glass/OrganDisplay';
import { SPECIALTY_ORGANS } from '../lib/specialty-paths';
import { formatDateVN, formatTimeSlot, formatVND, todayVN } from '../lib/time';
import { BookingFrame, BookingMessage } from './BookingFrame';
import { BookingInvoice, CancelBooking } from './BookingPaymentPages';
import { canCancel, paymentPath, statusLabels, visitLabels } from '../lib/bookingJourney';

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
    <BookingFrame
      title="Lịch hẹn của tôi"
      bookingRecord
      subtitle="Quản lý lịch khám, thanh toán và xem lại phiếu khám."
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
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
        <Link className="booking-button" to="/dat-lich/chuyen-khoa">
          Đặt lịch khám
        </Link>
      </div>
      {!list ? (
        <BookingMessage
          loading={appointments.isPending}
          error={appointments.error}
          onRetry={() => void appointments.refetch()}
        />
      ) : groups.every(([key]) => list[key].length === 0) ? (
        <p className="booking-panel">Chưa có lịch hẹn phù hợp.</p>
      ) : (
        <div className="booking-stack">
          {groups
            .filter(([key]) => list[key].length > 0)
            .map(([key, label]) => (
              <section className="booking-stack" key={key}>
                <h2 className="text-heading-20">{label}</h2>
                {list[key].map((item) => {
                  const organ = SPECIALTY_ORGANS[item.specialty.id];
                  return (
                    <article className="booking-panel booking-list-card" key={item.id}>
                      {organ ? <OrganDisplay organ={organ} /> : <span aria-hidden="true" />}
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
                          {item.status === 'PENDING_PAYMENT' && (
                            <Link className="booking-button" to={paymentPath(item.id)}>
                              Thanh toán ngay
                            </Link>
                          )}
                          {item.status === 'PAID' && (
                            <Link
                              className="booking-button booking-button--secondary"
                              to={`/phieu-kham/${item.id}`}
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
    <BookingFrame title="Kết quả khám">
      {!results.data ? (
        <BookingMessage
          loading={results.isPending}
          error={results.error}
          onRetry={() => void results.refetch()}
        />
      ) : results.data.length === 0 ? (
        <p className="booking-panel">Chưa có kết quả khám.</p>
      ) : (
        <div className="booking-stack">
          {results.data.map((item) => (
            <article className="booking-panel" key={item.appointmentId}>
              <h2>{item.specialty.name}</h2>
              <p className="booking-muted">
                {formatDateVN(item.date)} · {item.doctorName}
              </p>
              <p>{item.summary}</p>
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
              <p>{detail.data.resultText}</p>
              {detail.data.labResults && <p>{detail.data.labResults}</p>}
              {detail.data.prescription.length > 0 && (
                <ul className="list-disc pl-4">
                  {detail.data.prescription.map((item) => (
                    <li key={item.id}>
                      {item.name} · {item.dosage} · {item.instructions}
                    </li>
                  ))}
                </ul>
              )}
              {detail.data.images.map((item) => (
                <a className="underline" href={item.url} key={item.id}>
                  {item.name}
                </a>
              ))}
              {detail.data.followUpDate && (
                <p>Tái khám: {formatDateVN(detail.data.followUpDate)}</p>
              )}
            </div>
          ) : (
            <BookingMessage loading={detail.isPending} error={detail.error} />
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
    retry: false,
  });
  return (
    <BookingFrame title="Thông báo">
      {!query.data ? (
        <BookingMessage
          loading={query.isPending}
          error={query.error}
          onRetry={() => void query.refetch()}
        />
      ) : query.data.items.length === 0 ? (
        <p className="booking-panel">Bạn chưa có thông báo.</p>
      ) : (
        <div className="booking-stack">
          {query.data.items.map((item) => (
            <article className="booking-panel" key={item.id}>
              <h2>{item.title}</h2>
              <p>{item.body}</p>
              <p className="booking-muted">{formatDateVN(item.createdAt)}</p>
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
const initial: ProfileInput = {
  fullName: '',
  dateOfBirth: '',
  gender: 'FEMALE',
  phone: '',
  provinceCode: '',
  ward: '',
  street: '',
  allergyStatus: 'UNDECLARED',
  allergyNote: null,
};

function ProfileEditor({
  profile,
  returnTo,
}: {
  profile: Profile | null;
  returnTo: string | null;
}) {
  const [allergy, setAllergy] = useState(profile?.allergyStatus ?? 'UNDECLARED');
  const client = useQueryClient();
  const provinces = useQuery({
    queryKey: ['provinces'],
    queryFn: () => api.get<Province[]>('/api/locations/provinces'),
    retry: false,
  });
  const mutation = useMutation({
    mutationFn: (input: ProfileInput) => api.put<{ profile: Profile }>('/api/me/profile', input),
    onSuccess: (data) => client.setQueryData(['me', 'profile'], data),
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? '');
    mutation.mutate({
      fullName: text('fullName'),
      dateOfBirth: text('dateOfBirth'),
      gender: text('gender') === 'MALE' ? 'MALE' : 'FEMALE',
      phone: text('phone'),
      provinceCode: text('provinceCode'),
      ward: text('ward'),
      street: text('street'),
      allergyStatus: allergy,
      allergyNote: allergy === 'HAS' ? text('allergyNote') : null,
    });
  }
  const value = profile ?? initial;
  const fields = mutation.error instanceof ApiError ? mutation.error.fields : {};
  return (
    <form className="booking-panel booking-stack" onSubmit={submit}>
      <div className="booking-details">
        <Input
          label="Họ và tên"
          name="fullName"
          defaultValue={value.fullName}
          error={fields?.fullName}
          required
        />
        <Input
          label="Ngày sinh"
          name="dateOfBirth"
          type="date"
          max={todayVN()}
          defaultValue={value.dateOfBirth.slice(0, 10)}
          error={fields?.dateOfBirth}
          required
        />
        <label className="booking-select">
          Giới tính
          <select name="gender" defaultValue={value.gender}>
            <option value="FEMALE">Nữ</option>
            <option value="MALE">Nam</option>
          </select>
        </label>
        <Input
          label="Số điện thoại"
          name="phone"
          type="tel"
          defaultValue={value.phone}
          error={fields?.phone}
          required
        />
        <label className="booking-select">
          Tỉnh / Thành phố
          <select name="provinceCode" defaultValue={value.provinceCode} required>
            <option value="">Chọn tỉnh / Thành phố</option>
            {profile?.provinceCode &&
              !provinces.data?.some((item) => item.code === profile.provinceCode) && (
                <option value={profile.provinceCode}>{profile.provinceName}</option>
              )}
            {provinces.data?.map((item) => (
              <option key={item.code} value={item.code}>
                {item.name}
              </option>
            ))}
          </select>
          {fields?.provinceCode && <small role="alert">{fields.provinceCode}</small>}
        </label>
        <Input
          label="Phường / Xã"
          name="ward"
          defaultValue={value.ward}
          error={fields?.ward}
          required
        />
        <Input
          label="Số nhà và tên đường"
          name="street"
          defaultValue={value.street}
          error={fields?.street}
          required
        />
        <label className="booking-select">
          Dị ứng
          <select
            value={allergy}
            onChange={(event) => setAllergy(event.target.value as Profile['allergyStatus'])}
          >
            <option value="UNDECLARED">Chưa khai</option>
            <option value="NONE">Không có</option>
            <option value="HAS">Có dị ứng</option>
          </select>
        </label>
        {allergy === 'HAS' && (
          <Input
            label="Thông tin dị ứng"
            name="allergyNote"
            defaultValue={value.allergyNote ?? ''}
            error={fields?.allergyNote}
            required
          />
        )}
      </div>
      {mutation.isError && <BookingMessage error={mutation.error} />}
      {mutation.isSuccess && <p role="status">Đã lưu hồ sơ.</p>}
      <div className="booking-actions">
        {returnTo && (
          <Link className="booking-button booking-button--secondary" to={returnTo}>
            Về xác nhận đặt khám
          </Link>
        )}
        <button className="booking-button" type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? 'Đang lưu…' : 'Lưu hồ sơ'}
        </button>
      </div>
    </form>
  );
}

export function PatientProfilePage() {
  const { state } = useLocation();
  const returnTo =
    typeof state?.returnTo === 'string' && state.returnTo.startsWith('/dat-lich/xac-nhan?')
      ? state.returnTo
      : null;
  const profile = useQuery({
    queryKey: ['me', 'profile'],
    queryFn: () => api.get<{ profile: Profile | null }>('/api/me/profile'),
    retry: false,
  });
  return (
    <BookingFrame title="Hồ sơ bệnh nhân" subtitle="Thông tin được dùng khi xác nhận lịch khám.">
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
