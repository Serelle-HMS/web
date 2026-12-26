import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import {
  ArrowUpRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  Clock,
  FilePenLine,
  FileText,
  History,
  Image as ImageIcon,
  Mail,
  Pill,
  Printer,
  Trash2,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import type {
  AmendmentCategory,
  AmendmentRequestItem,
  Appointment,
  AppointmentListResponse,
  AppointmentStatusFilter,
  ExamImage,
  ExamResultDetail,
  ExamResultListItem,
  MedicalRecordVersionsResponse,
  MedicationRemindersResponse,
  NotificationType,
  NotificationsResponse,
  PrescriptionMedication,
  Profile,
  Province,
} from '../api/types';
import { Input, Modal, TimeField, Toggle, useToast } from '../components';
import { AllergyAlert } from '../components/AllergyAlert';
import {
  AMENDMENT_CATEGORY_LABELS,
  AMENDMENT_STATUS_LABELS,
  MedicalRecordVersionModal,
} from '../components/MedicalRecordVersionModal';
import {
  parseDosingSchedule,
  parseStructuredLabResults,
  PrintableExamResultSheet,
} from '../components/ClinicalPrintDocuments';
import { useAuth } from '../contexts/AuthContext';
import { GENDER_LABELS } from '../lib/labels';
import { dayjs } from '../lib/time';
import { BookingDatePicker } from '../components/BookingDatePicker';
import { BookingSelect } from '../components/BookingSelect';
import { HomeSpecialtyIcon } from '../components/HomeSpecialtyIcon';
import { specialtyIconCode } from '../lib/specialty-paths';
import { schedulePath } from '../lib/clinicDoctors';
import { formatDateVN, formatIssuedDate, formatShortDateVN, formatTimeSlot, formatVND, todayVN } from '../lib/time';
import { BookingFrame, BookingMessage } from './BookingFrame';
import { BookingInvoice, CancelBooking } from './BookingPaymentPages';
import { canCancel, canPay, paymentPath, statusLabels, visitLabels } from '../lib/bookingJourney';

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
    <BookingFrame title="Lịch hẹn của tôi" bookingRecord>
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
                            {statusLabels[item.status]}
                          </span>
                          {item.status === 'PAID' && item.visitStatus && (
                            <span className="booking-pill">{visitLabels[item.visitStatus]}</span>
                          )}
                        </div>
                        <p className="booking-muted">
                          {item.doctor.title} {item.doctor.fullName}
                          {item.doctor.room ? ` · ${item.doctor.room}` : ''}
                          {item.ticketNumber != null
                            ? ` · STT ${String(item.ticketNumber).padStart(2, '0')}`
                            : ''}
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
                            <Link className="booking-button no-underline-link" to={paymentPath(item.id)}>
                              Thanh toán ngay
                            </Link>
                          )}
                          {item.status === 'PAID' &&
                            (item.visitStatus === 'COMPLETED' || item.hasResult) && (
                              <Link
                                className="booking-button no-underline-link"
                                to={`/ket-qua-kham?appointmentId=${item.id}`}
                              >
                                Xem kết quả khám
                              </Link>
                            )}
                          {item.status === 'PAID' &&
                            item.visitStatus !== 'COMPLETED' &&
                            item.visitStatus !== 'NO_SHOW' && (
                              <Link
                                className="booking-button booking-button--secondary no-underline-link"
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
  const { user } = useAuth();
  const client = useQueryClient();
  const { showToast } = useToast();
  const [params, setParams] = useSearchParams();
  const [lightboxImage, setLightboxImage] = useState<ExamImage | null>(null);
  const [versionModalOpen, setVersionModalOpen] = useState(false);
  const [amendModalOpen, setAmendModalOpen] = useState(false);
  const [amendCategory, setAmendCategory] = useState<AmendmentCategory>('LAB');
  const [amendContent, setAmendContent] = useState('');
  const [amendReason, setAmendReason] = useState('');

  const results = useQuery({
    queryKey: ['exam-results'],
    queryFn: () => api.get<ExamResultListItem[]>('/api/me/exam-results'),
    retry: false,
  });

  const profileQuery = useQuery({
    queryKey: ['me', 'profile'],
    queryFn: () => api.get<{ profile: Profile | null }>('/api/me/profile'),
    retry: false,
  });

  const requestedId = Number(params.get('appointmentId'));
  const selectedId =
    Number.isSafeInteger(requestedId) && requestedId > 0
      ? requestedId
      : (results.data?.[0]?.appointmentId ?? null);

  const detail = useQuery({
    queryKey: ['exam-results', selectedId],
    queryFn: () => api.get<ExamResultDetail>(`/api/me/exam-results/${selectedId}`),
    enabled: selectedId !== null,
    retry: false,
  });

  const versionsQuery = useQuery({
    queryKey: ['record-versions', 'PATIENT', selectedId],
    queryFn: () =>
      api.get<MedicalRecordVersionsResponse>(`/api/me/exam-results/${selectedId}/versions`),
    enabled: selectedId !== null,
    retry: false,
  });

  const amendmentsQuery = useQuery({
    queryKey: ['patient-amendments', selectedId],
    queryFn: () =>
      api.get<AmendmentRequestItem[]>(`/api/me/amendment-requests?appointmentId=${selectedId}`),
    enabled: selectedId !== null,
    retry: false,
  });

  const createAmendmentMutation = useMutation({
    mutationFn: () =>
      api.post<AmendmentRequestItem>(`/api/me/exam-results/${selectedId}/amendments`, {
        category: amendCategory,
        requestedContent: amendContent.trim(),
        reason: amendReason.trim(),
      }),
    onSuccess: (created) => {
      setAmendModalOpen(false);
      setAmendContent('');
      setAmendReason('');
      void client.invalidateQueries({ queryKey: ['patient-amendments', selectedId] });
      showToast({
        tone: 'success',
        title: `Đã gửi yêu cầu ${created.requestCode}`,
        description: 'Bác sĩ phụ trách sẽ kiểm tra và phản hồi trên hồ sơ này.',
      });
    },
    onError: (err) => {
      showToast({
        tone: 'danger',
        title: 'Chưa thể gửi yêu cầu hiệu chỉnh',
        description: err instanceof ApiError ? err.message : 'Vui lòng điền đủ thông tin.',
      });
    },
  });

  const profile = profileQuery.data?.profile ?? null;
  const patientName = profile?.fullName ?? user?.fullName ?? 'Người bệnh SERELLE';
  const patientCode = profile?.patientCode ?? 'BN000001';
  const patientAge =
    profile?.dateOfBirth && dayjs(profile.dateOfBirth.slice(0, 10)).isValid()
      ? `${dayjs().diff(dayjs(profile.dateOfBirth.slice(0, 10)), 'year')} tuổi`
      : null;
  const parsedLab = detail.data ? parseStructuredLabResults(detail.data.labResults) : null;
  const rxNationalCode = detail.data
    ? `79042.${dayjs(detail.data.date).format('YYMMDD')}.${String(detail.data.appointmentId).padStart(6, '0')}.C`
    : '';

  return (
    <BookingFrame
      title="Hồ sơ & Kết quả khám"
      subtitle="Tra cứu hồ sơ lượt khám, chỉ số xét nghiệm, đơn thuốc ngoại trú và tải bản in chuẩn Bộ Y tế."
    >
      {!results.data ? (
        <BookingMessage
          loading={results.isPending}
          error={results.error}
          onRetry={() => void results.refetch()}
        />
      ) : results.data.length === 0 ? (
        <div className="booking-panel booking-stack" role="status">
          <p className="font-semibold text-ink">Chưa có kết quả khám</p>
          <p className="booking-muted">
            Sau khi hoàn tất buổi khám với bác sĩ, kết luận lâm sàng và đơn thuốc sẽ được lưu tại đây.
          </p>
          <div>
            <Link className="booking-button no-underline-link" to="/lich-hen">
              Xem lịch hẹn
            </Link>
          </div>
        </div>
      ) : (
        <div className="exam-workspace">
          <aside className="exam-list" aria-label="Danh sách lượt khám đã có kết quả">
            <div className="exam-list__head">Lịch sử lượt khám ({results.data.length})</div>
            {results.data.map((item) => {
              const active = item.appointmentId === selectedId;
              return (
                <button
                  type="button"
                  key={item.appointmentId}
                  aria-current={active ? 'true' : undefined}
                  className="exam-list__btn"
                  onClick={() => setParams({ appointmentId: String(item.appointmentId) })}
                >
                  <div className="exam-list__top">
                    <span className="exam-list__spec">{item.specialty.name}</span>
                    <span className="exam-list__date">{formatDateVN(item.date)}</span>
                  </div>
                  <span className="exam-list__doc">{item.doctorName}</span>
                  <span className="exam-list__summary">{item.summary}</span>
                  {(item.medicationCount > 0 || item.imageCount > 0) && (
                    <div className="exam-list__tags">
                      {item.medicationCount > 0 && <span>{item.medicationCount} thuốc</span>}
                      {item.imageCount > 0 && <span>{item.imageCount} ảnh cận lâm sàng</span>}
                    </div>
                  )}
                </button>
              );
            })}
          </aside>

          <section className="exam-detail-card" aria-label="Chi tiết kết quả khám">
            {detail.isPending || detail.isError || !detail.data ? (
              <BookingMessage
                loading={detail.isPending}
                error={detail.error}
                onRetry={() => void detail.refetch()}
              />
            ) : (
              <>
                <div className="exam-detail-toolbar no-print">
                  <div className="exam-detail-toolbar__meta">
                    <span>
                      Mã đơn thuốc ĐT: <strong className="text-ink">{rxNationalCode}</strong>
                    </span>
                    <span>·</span>
                    <span>Cơ sở KCB: 79-042</span>
                    {versionsQuery.data && versionsQuery.data.currentPublishedVersion > 0 && (
                      <>
                        <span>·</span>
                        <span className="rounded-full bg-brand-wash px-2.5 py-0.5 text-[12px] font-semibold text-brand-ink">
                          Phiên bản v{versionsQuery.data.currentPublishedVersion}
                        </span>
                      </>
                    )}
                  </div>

                  <div className="exam-detail-toolbar__actions">
                    <button
                      type="button"
                      className="clinical-action-link"
                      onClick={() => setVersionModalOpen(true)}
                    >
                      <History size={15} aria-hidden="true" />
                      Lịch sử phiên bản
                      {versionsQuery.data && versionsQuery.data.versions.length > 0
                        ? ` (${versionsQuery.data.versions.length})`
                        : ''}
                    </button>
                    <button
                      type="button"
                      className="clinical-action-link"
                      onClick={() => setAmendModalOpen(true)}
                    >
                      <FilePenLine size={15} aria-hidden="true" />
                      Yêu cầu hiệu chỉnh
                    </button>
                    <button
                      type="button"
                      className="booking-button booking-button--secondary"
                      onClick={() => window.print()}
                    >
                      <Printer size={16} aria-hidden="true" />
                      In / Lưu PDF
                    </button>
                    <Link
                      className="booking-button no-underline-link"
                      to={schedulePath(
                        detail.data.specialty.id,
                        detail.data.doctor.id,
                        detail.data.followUpDate && detail.data.followUpDate >= todayVN()
                          ? detail.data.followUpDate
                          : undefined,
                        {
                          followUpFrom: detail.data.appointmentId,
                          reason: `Tái khám theo kết quả ngày ${formatShortDateVN(detail.data.date)}`,
                        },
                      )}
                    >
                      Đặt lịch tái khám
                    </Link>
                  </div>
                </div>

                {/* Bản in chuẩn Bộ Y tế ẩn trên màn hình, chỉ xuất hiện khi người dùng bấm In / Lưu PDF */}
                <PrintableExamResultSheet
                  detail={detail.data}
                  profile={profile}
                  fallbackName={patientName}
                  isPrintTarget
                  printOnly
                />

                <div className="booking-stack no-print">
                    <div className="exam-patient-banner">
                      <div>
                        <p className="text-caption-12 font-semibold text-brand-ink">
                          Chuyên khoa {detail.data.specialty.name} · Mã hồ sơ HS-
                          {String(detail.data.appointmentId).padStart(5, '0')}
                        </p>
                        <h2 className="mt-1 text-heading-24 font-semibold text-ink">
                          {patientName}
                        </h2>
                        <div className="exam-patient-banner__meta">
                          <span>Mã BN: {patientCode}</span>
                          {profile && (
                            <span>
                              {GENDER_LABELS[profile.gender]}
                              {patientAge ? ` · ${patientAge}` : ''}
                            </span>
                          )}
                          <span>
                            Bác sĩ: {detail.data.doctor.title} {detail.data.doctor.fullName}
                          </span>
                          <span>{detail.data.doctor.room}</span>
                        </div>
                      </div>
                      <span className="self-start rounded-lg border border-line bg-surface px-3.5 py-1.5 text-body-14-medium text-ink tabular-nums">
                        {formatDateVN(detail.data.date)} · {formatTimeSlot(detail.data.timeSlot)}
                      </span>
                    </div>

                    {profile?.allergyStatus === 'HAS' && (
                      <AllergyAlert status="HAS" note={profile.allergyNote} />
                    )}

                    <div className="space-y-2">
                      <h3 className="inline-flex items-center gap-2 text-title-16 text-ink">
                        <FileText size={17} aria-hidden="true" />
                        I. Chẩn đoán &amp; Kết luận lâm sàng
                      </h3>
                      <p className="text-body-16 leading-relaxed text-ink-secondary">
                        {detail.data.resultText}
                      </p>
                    </div>

                    {parsedLab && (parsedLab.markers.length > 0 || parsedLab.notes.length > 0) && (
                      <div className="space-y-3 border-t border-line pt-4">
                        <h3 className="text-title-16 text-ink">II. Kết quả cận lâm sàng</h3>
                        {parsedLab.markers.length > 0 && (
                          <table className="exam-lab-table">
                            <thead>
                              <tr>
                                <th>Tên chỉ số xét nghiệm</th>
                                <th>Kết quả</th>
                                <th>Đơn vị</th>
                                <th>Khoảng tham chiếu</th>
                                <th>Đánh giá</th>
                              </tr>
                            </thead>
                            <tbody>
                              {parsedLab.markers.map((marker, idx) => (
                                <tr key={idx}>
                                  <td className="font-semibold text-ink">{marker.name}</td>
                                  <td className="font-semibold tabular-nums text-ink">
                                    {marker.value}
                                  </td>
                                  <td className="text-ink-secondary">{marker.unit}</td>
                                  <td className="tabular-nums text-ink-secondary">
                                    {marker.reference}
                                  </td>
                                  <td>
                                    <span
                                      className={`lab-flag ${
                                        marker.flag === 'HIGH'
                                          ? 'lab-flag--high'
                                          : marker.flag === 'LOW'
                                            ? 'lab-flag--low'
                                            : 'lab-flag--normal'
                                      }`}
                                    >
                                      {marker.flag === 'HIGH'
                                        ? 'Cao (H)'
                                        : marker.flag === 'LOW'
                                          ? 'Thấp (L)'
                                          : 'Bình thường'}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                        {parsedLab.notes.length > 0 && (
                          <p className="rounded-lg border border-line bg-paper p-3.5 text-body-14 leading-relaxed text-ink-secondary">
                            {parsedLab.notes.join(' · ')}
                          </p>
                        )}
                      </div>
                    )}

                    {detail.data.images.length > 0 && (
                      <div className="space-y-3 border-t border-line pt-4">
                        <h3 className="inline-flex items-center gap-2 text-title-16 text-ink">
                          <ImageIcon size={17} aria-hidden="true" />
                          Hình ảnh cận lâm sàng ({detail.data.images.length})
                        </h3>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          {detail.data.images.map((img) => (
                            <button
                              type="button"
                              key={img.id}
                              onClick={() => setLightboxImage(img)}
                              className="group overflow-hidden rounded-xl border border-line bg-paper text-left transition-colors hover:border-brand cursor-pointer"
                            >
                              <img
                                src={img.url}
                                alt={img.name}
                                className="aspect-[16/10] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                              />
                              <span className="block truncate px-3.5 py-2.5 text-caption-12-medium text-ink">
                                {img.name}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {detail.data.prescription.length > 0 && (
                      <div className="space-y-3 border-t border-line pt-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <h3 className="inline-flex items-center gap-2 text-title-16 text-ink">
                            <Pill size={17} aria-hidden="true" />
                            Đơn thuốc đã kê
                          </h3>
                          <Link
                            className="clinical-action-link"
                            to={`/thong-bao?appointmentId=${detail.data.appointmentId}#nhac-uong-thuoc`}
                          >
                            <Bell size={15} aria-hidden="true" />
                            Bật nhắc uống thuốc
                          </Link>
                        </div>

                        <table className="exam-rx-table">
                          <thead>
                            <tr>
                              <th style={{ width: '44px' }}>STT</th>
                              <th>Tên thuốc &amp; hàm lượng</th>
                              <th style={{ width: '54px' }} className="text-center">
                                Sáng
                              </th>
                              <th style={{ width: '54px' }} className="text-center">
                                Trưa
                              </th>
                              <th style={{ width: '54px' }} className="text-center">
                                Tối
                              </th>
                              <th>Liều &amp; Cách dùng</th>
                            </tr>
                          </thead>
                          <tbody>
                            {detail.data.prescription.map((med, index) => {
                              const dose = parseDosingSchedule(med.dosage, med.instructions);
                              return (
                                <tr key={med.id}>
                                  <td className="tabular-nums text-ink-secondary">{index + 1}</td>
                                  <td>
                                    <span className="font-semibold text-ink">{med.name}</span>
                                    <span className="block text-caption-12 text-ink-secondary">
                                      {med.dosage}
                                    </span>
                                  </td>
                                  <td className="text-center tabular-nums font-semibold">
                                    {dose.morning}
                                  </td>
                                  <td className="text-center tabular-nums font-semibold">
                                    {dose.noon}
                                  </td>
                                  <td className="text-center tabular-nums font-semibold">
                                    {dose.evening}
                                  </td>
                                  <td className="text-ink-secondary">{med.instructions}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {detail.data.followUpDate && (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-tint bg-brand-wash px-4 py-3.5 text-body-14">
                        <div>
                          <span className="inline-flex items-center gap-2 font-semibold text-brand-ink">
                            <CalendarDays size={16} aria-hidden="true" />
                            Lịch hẹn tái khám dự kiến:{' '}
                            <strong className="tabular-nums">
                              {formatDateVN(detail.data.followUpDate)}
                            </strong>
                          </span>
                          <p className="mt-1 mb-0 text-[12.5px] text-ink-secondary">
                            Đặt hẹn tái khám trực tiếp với {detail.data.doctor.title}{' '}
                            {detail.data.doctor.fullName} ({detail.data.specialty.name}).
                          </p>
                        </div>
                        <Link
                          className="booking-button no-underline-link"
                          to={schedulePath(
                            detail.data.specialty.id,
                            detail.data.doctor.id,
                            detail.data.followUpDate >= todayVN()
                              ? detail.data.followUpDate
                              : undefined,
                            {
                              followUpFrom: detail.data.appointmentId,
                              reason: `Tái khám theo kết quả ngày ${formatShortDateVN(detail.data.date)}`,
                            },
                          )}
                        >
                          Đặt đúng lịch hẹn này
                        </Link>
                      </div>
                    )}

                    {amendmentsQuery.data && amendmentsQuery.data.length > 0 && (
                      <div className="space-y-3 border-t border-line pt-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="inline-flex items-center gap-2 text-title-16 text-ink">
                            <FilePenLine size={17} aria-hidden="true" />
                            Theo dõi yêu cầu hiệu chỉnh ({amendmentsQuery.data.length})
                          </h3>
                          <button
                            type="button"
                            className="clinical-action-link"
                            onClick={() => setAmendModalOpen(true)}
                          >
                            Gửi yêu cầu mới
                          </button>
                        </div>
                        <div className="grid gap-2.5">
                          {amendmentsQuery.data.map((req) => (
                            <div
                              key={req.id}
                              className="rounded-xl border border-line bg-[#fafcfd] p-3.5 text-[13.5px]"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <strong className="text-brand-ink tabular-nums">
                                    {req.requestCode}
                                  </strong>
                                  <span className="text-ink-secondary">
                                    · {AMENDMENT_CATEGORY_LABELS[req.category]} (Bản v
                                    {req.targetVersionNumber})
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  {req.publishedVersionNumber && (
                                    <span className="rounded-full bg-brand-wash px-2.5 py-0.5 text-[11.5px] font-semibold text-brand-ink">
                                      Đã công bố v{req.publishedVersionNumber}
                                    </span>
                                  )}
                                  <span
                                    className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${
                                      req.status === 'APPROVED'
                                        ? 'bg-success-bg text-success-text'
                                        : req.status === 'REJECTED'
                                          ? 'bg-danger-bg text-danger-text'
                                          : 'bg-warning-bg text-warning-text'
                                    }`}
                                  >
                                    {AMENDMENT_STATUS_LABELS[req.status]}
                                  </span>
                                </div>
                              </div>
                              <p className="mt-2 mb-0 text-ink">{req.requestedContent}</p>
                              <p className="mt-1 mb-0 text-[12.5px] text-ink-secondary">
                                Lý do: {req.reason}
                              </p>
                              {req.reviewerNote && (
                                <p className="mt-2 mb-0 rounded-lg border border-[#e3eef1] bg-white px-3 py-2 text-[12.5px] text-ink-secondary">
                                  <strong className="text-ink">Phản hồi từ {req.reviewedBy}:</strong>{' '}
                                  {req.reviewerNote}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {selectedId !== null && (
        <MedicalRecordVersionModal
          open={versionModalOpen}
          onClose={() => setVersionModalOpen(false)}
          appointmentId={selectedId}
          viewerRole="PATIENT"
        />
      )}

      <Modal
        open={amendModalOpen}
        onClose={() => setAmendModalOpen(false)}
        title="Gửi yêu cầu hiệu chỉnh bệnh án"
        maxWidthClass="max-w-[580px]"
      >
        <form
          className="grid gap-4"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            createAmendmentMutation.mutate();
          }}
        >
          <p className="m-0 rounded-xl border border-[#d6e6ea] bg-[#f6fbfc] px-3.5 py-2.5 text-[13px] text-brand-ink">
            Bạn chỉ gửi phản hồi để bác sĩ phụ trách đối chiếu và phát hành phiên bản mới; nội
            dung bệnh án gốc luôn được bảo toàn theo quy định.
          </p>

          <div className="grid gap-1.5 text-[13.5px] font-semibold text-ink">
            <span>Mục cần xem xét lại</span>
            <BookingSelect
              size="compact"
              ariaLabel="Mục cần xem xét lại"
              value={amendCategory}
              options={Object.entries(AMENDMENT_CATEGORY_LABELS).map(([k, label]) => ({
                value: k,
                label,
              }))}
              onChange={(nextVal) => setAmendCategory(nextVal as AmendmentCategory)}
            />
          </div>

          <label className="grid gap-1.5 text-[13.5px] font-semibold text-ink">
            Điểm chưa chính xác / đề xuất điều chỉnh *
            <textarea
              rows={3}
              required
              className="rounded-xl border border-line bg-white p-3 text-[14px] font-normal text-ink"
              placeholder="Mô tả rõ thông tin cần bác sĩ kiểm tra lại (VD: tên thuốc, liều dùng, kết quả xét nghiệm còn thiếu...)"
              value={amendContent}
              onChange={(e) => setAmendContent(e.target.value)}
            />
          </label>

          <label className="grid gap-1.5 text-[13.5px] font-semibold text-ink">
            Lý do gửi yêu cầu *
            <input
              type="text"
              required
              className="min-h-[42px] rounded-xl border border-line bg-white px-3 text-[14px] font-normal text-ink"
              placeholder="VD: Đối chiếu theo phiếu xét nghiệm / lời dặn trực tiếp khi khám"
              value={amendReason}
              onChange={(e) => setAmendReason(e.target.value)}
            />
          </label>

          <div className="flex justify-end gap-2.5 pt-1">
            <button
              type="button"
              className="booking-button booking-button--secondary"
              onClick={() => setAmendModalOpen(false)}
            >
              Hủy
            </button>
            <button
              type="submit"
              className="booking-button"
              disabled={createAmendmentMutation.isPending}
            >
              {createAmendmentMutation.isPending ? 'Đang gửi yêu cầu…' : 'Gửi yêu cầu hiệu chỉnh'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={lightboxImage !== null}
        onClose={() => setLightboxImage(null)}
        title={lightboxImage?.name ?? 'Ảnh kết quả cận lâm sàng'}
        maxWidthClass="max-w-[780px]"
        actions={
          <button
            type="button"
            className="booking-button booking-button--secondary"
            onClick={() => setLightboxImage(null)}
          >
            Đóng
          </button>
        }
      >
        {lightboxImage && (
          <img
            src={lightboxImage.url}
            alt={lightboxImage.name}
            className="max-h-[70vh] w-full rounded-lg border border-line bg-paper object-contain"
          />
        )}
      </Modal>
    </BookingFrame>
  );
}

type NotifFilter = 'ALL' | 'UNREAD' | 'APPOINTMENT' | 'CLINICAL';

function notificationIcon(type: NotificationType) {
  if (type === 'PAYMENT_SUCCESS') return CheckCircle2;
  if (type === 'FOLLOW_UP') return CalendarDays;
  if (type === 'MEDICATION_REMINDER') return Pill;
  return FileText;
}

export function PatientNotificationsPage() {
  const client = useQueryClient();
  const { showToast } = useToast();
  const [notifFilter, setNotifFilter] = useState<NotifFilter>('ALL');
  const [initialUnreadIds, setInitialUnreadIds] = useState<number[] | null>(null);
  const [addingTime, setAddingTime] = useState(false);
  const [reminderTime, setReminderTime] = useState('12:00');

  const query = useQuery({
    queryKey: ['notifications', 'list'],
    queryFn: () => api.get<NotificationsResponse>('/api/me/notifications'),
    retry: false,
  });

  const remindersQuery = useQuery({
    queryKey: ['medication-reminders'],
    queryFn: () => api.get<MedicationRemindersResponse>('/api/me/medication-reminders'),
    retry: false,
  });

  const { mutate: markRead } = useMutation({
    mutationFn: () => api.post('/api/me/notifications/read-all'),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['notifications', 'unread-count'] });
    },
  });

  if (query.data && initialUnreadIds === null) {
    setInitialUnreadIds(query.data.items.filter((item) => !item.isRead).map((item) => item.id));
  }
  useEffect(() => {
    if (query.data && query.data.unreadCount > 0) markRead();
  }, [query.data, markRead]);

  const sendAppointmentReminder = useMutation({
    mutationFn: (appointmentId: number) =>
      api.post(`/api/appointments/${appointmentId}/send-reminder`),
    onSuccess: () => {
      showToast({
        tone: 'success',
        title: 'Đã gửi thử email nhắc lịch',
        description: 'Email nhắc lịch khám đã được gửi đến hộp thư đăng ký của bạn.',
      });
    },
    onError: (err) => {
      showToast({
        tone: 'error',
        title: 'Chưa gửi được email nhắc',
        description: err instanceof ApiError ? err.message : 'Vui lòng thử lại sau.',
      });
    },
  });

  const createReminder = useMutation({
    mutationFn: (payload: {
      appointmentId: number;
      time: string;
      medications: PrescriptionMedication[];
    }) => api.post('/api/me/medication-reminders', payload),
    onSuccess: () => {
      setAddingTime(false);
      void client.invalidateQueries({ queryKey: ['medication-reminders'] });
      showToast({
        tone: 'success',
        title: 'Đã thêm giờ nhắc uống thuốc',
      });
    },
    onError: (err) => {
      showToast({
        tone: 'error',
        title: 'Không thể lưu giờ nhắc',
        description: err instanceof ApiError ? err.message : 'Vui lòng kiểm tra lại giờ nhắc.',
      });
    },
  });

  const toggleReminder = useMutation({
    mutationFn: ({ id, enabled }: { id: number; enabled: boolean }) =>
      api.patch(`/api/me/medication-reminders/${id}`, { enabled }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['medication-reminders'] });
    },
  });

  const deleteReminder = useMutation({
    mutationFn: (id: number) => api.delete(`/api/me/medication-reminders/${id}`),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['medication-reminders'] });
      showToast({ tone: 'info', title: 'Đã xóa lịch nhắc uống thuốc' });
    },
  });

  const sendTestMedReminder = useMutation({
    mutationFn: () => api.post('/api/me/medication-reminders/send-test'),
    onSuccess: () => {
      showToast({
        tone: 'success',
        title: 'Đã gửi thử email nhắc uống thuốc',
        description: 'Danh sách thuốc của các lịch đang bật đã được gửi qua email.',
      });
    },
    onError: (err) => {
      showToast({
        tone: 'error',
        title: 'Chưa gửi được email nhắc thuốc',
        description: err instanceof ApiError ? err.message : 'Vui lòng thử lại sau.',
      });
    },
  });

  const latestPrescription = remindersQuery.data?.latestPrescription ?? null;
  const reminders = remindersQuery.data?.items ?? [];
  const enabledCount = reminders.filter((item) => item.enabled).length;
  const allNotifications = query.data?.items ?? [];
  const isUnreadInSession = (item: { id: number; isRead: boolean }) =>
    !item.isRead || (initialUnreadIds?.includes(item.id) ?? false);
  const filteredNotifications = allNotifications.filter((item) => {
    if (notifFilter === 'UNREAD') return isUnreadInSession(item);
    if (notifFilter === 'APPOINTMENT') return item.type === 'PAYMENT_SUCCESS' || item.type === 'FOLLOW_UP';
    if (notifFilter === 'CLINICAL') return item.type === 'RESULT_READY' || item.type === 'MEDICATION_REMINDER';
    return true;
  });

  function handleAddReminder(event: FormEvent) {
    event.preventDefault();
    if (!latestPrescription || latestPrescription.items.length === 0) return;
    createReminder.mutate({
      appointmentId: latestPrescription.appointmentId,
      time: reminderTime,
      medications: latestPrescription.items.map(({ name, dosage, instructions }) => ({
        name,
        dosage,
        instructions,
      })),
    });
  }

  return (
    <BookingFrame
      title="Thông báo"
      subtitle="Theo dõi lịch khám sắp tới, thông báo từ bác sĩ và giờ nhắc uống thuốc theo đơn."
    >
      <div className="notif-shell">
        <div className="notif-main">
          {query.data?.upcoming && (
            <section className="notif-upcoming" aria-label="Lịch khám sắp tới">
              <div className="notif-upcoming__top">
                <span className="notif-upcoming__eyebrow">
                  <CalendarDays size={16} aria-hidden="true" />
                  Lịch khám sắp tới
                </span>
                <span className="booking-pill" data-state={query.data.upcoming.status}>
                  {statusLabels[query.data.upcoming.status]}
                </span>
              </div>
              <div className="notif-upcoming__grid">
                <div>
                  <h2 className="notif-upcoming__title">
                    Khám {query.data.upcoming.specialty.name} · {query.data.upcoming.doctor.title}{' '}
                    {query.data.upcoming.doctor.fullName}
                  </h2>
                  <div className="notif-upcoming__meta">
                    <span>{formatDateVN(query.data.upcoming.date)}</span>
                    <span>{formatTimeSlot(query.data.upcoming.timeSlot)}</span>
                    <span>{query.data.upcoming.doctor.room}</span>
                  </div>
                </div>
                <div className="notif-upcoming__actions">
                  <Link
                    className="booking-button booking-button--secondary no-underline-link"
                    to={`/phieu-kham/${query.data.upcoming.id}?view=detail`}
                  >
                    Xem phiếu khám
                  </Link>
                  <button
                    type="button"
                    className="booking-button"
                    disabled={sendAppointmentReminder.isPending}
                    onClick={() => sendAppointmentReminder.mutate(query.data!.upcoming!.id)}
                  >
                    <Mail size={16} aria-hidden="true" />
                    {sendAppointmentReminder.isPending ? 'Đang gửi…' : 'Gửi email nhắc'}
                  </button>
                </div>
              </div>
            </section>
          )}

          <section className="notif-card" aria-label="Thông báo gần đây">
            <div className="notif-card__header">
              <h2 className="notif-card__title">
                <Bell size={18} aria-hidden="true" />
                Thông báo
              </h2>
              <div className="notif-tabs" role="group" aria-label="Lọc thông báo">
                {(
                  [
                    ['ALL', 'Tất cả'],
                    ['UNREAD', 'Chưa đọc'],
                    ['APPOINTMENT', 'Lịch hẹn'],
                    ['CLINICAL', 'Kết quả & Thuốc'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={notifFilter === key}
                    onClick={() => setNotifFilter(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {!query.data ? (
              <div className="p-5">
                <BookingMessage
                  loading={query.isPending}
                  error={query.error}
                  onRetry={() => void query.refetch()}
                />
              </div>
            ) : filteredNotifications.length === 0 ? (
              <p role="status" className="p-6 text-body-14 text-ink-secondary">
                {notifFilter === 'ALL'
                  ? 'Bạn chưa có thông báo nào.'
                  : 'Không có thông báo phù hợp bộ lọc này.'}
              </p>
            ) : (
              <ul className="notif-feed">
                {filteredNotifications.map((item) => {
                  const Icon = notificationIcon(item.type);
                  const unread = isUnreadInSession(item);
                  return (
                    <li
                      key={item.id}
                      className="notif-item"
                      data-unread={unread}
                    >
                      <span className="notif-item__icon" data-type={item.type} aria-hidden="true">
                        <Icon size={18} />
                      </span>
                      <div>
                        <div className="notif-item__head">
                          <h3 className="notif-item__title">
                            {unread && <span className="notif-item__dot" aria-hidden="true" />}
                            {item.title}
                          </h3>
                          <span className="notif-item__time">
                            {formatIssuedDate(item.createdAt)}
                          </span>
                        </div>
                        <p className="notif-item__body">{item.body}</p>
                        {(item.target.type === 'APPOINTMENT' || item.target.type === 'RESULT') && (
                          <div className="notif-item__foot">
                            {item.target.type === 'APPOINTMENT' && (
                              <Link
                                className="clinical-action-link"
                                to={`/phieu-kham/${item.target.id}?view=detail`}
                              >
                                Xem phiếu khám
                                <ArrowUpRight size={15} aria-hidden="true" />
                              </Link>
                            )}
                            {item.target.type === 'RESULT' && (
                              <Link
                                className="clinical-action-link"
                                to={`/ket-qua-kham?appointmentId=${item.target.id}`}
                              >
                                Xem kết quả khám
                                <ArrowUpRight size={15} aria-hidden="true" />
                              </Link>
                            )}
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <aside id="nhac-uong-thuoc" className="med-hub" aria-label="Nhắc uống thuốc">
          <div className="med-hub__head">
            <h2>
              <Pill size={18} aria-hidden="true" />
              Nhắc uống thuốc
            </h2>
            {latestPrescription && latestPrescription.items.length > 0 && (
              <button
                type="button"
                className="clinical-action-link"
                onClick={() => setAddingTime((prev) => !prev)}
              >
                {addingTime ? 'Đóng' : '+ Thêm giờ'}
              </button>
            )}
          </div>

          {remindersQuery.isPending ? (
            <p className="booking-muted" role="status">
              Đang tải thông tin…
            </p>
          ) : remindersQuery.isError ? (
            <BookingMessage
              error={remindersQuery.error}
              onRetry={() => void remindersQuery.refetch()}
            />
          ) : (
            <>
              {latestPrescription && latestPrescription.items.length > 0 ? (
                <div className="med-rx-preview">
                  <div className="med-rx-preview__head">
                    <span>Đơn thuốc ngày {formatDateVN(latestPrescription.date)}</span>
                  </div>
                  <ul className="med-rx-preview__list">
                    {latestPrescription.items.map((med) => (
                      <li key={med.id}>
                        <div>
                          <strong>{med.name}</strong>
                          {med.instructions && (
                            <span className="block text-caption-12 text-ink-secondary">
                              {med.instructions}
                            </span>
                          )}
                        </div>
                        <span className="shrink-0 text-caption-12 text-ink-secondary">
                          {med.dosage}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="booking-muted">
                  Bạn chưa có đơn thuốc nào từ bác sĩ để cài đặt nhắc uống thuốc.
                </p>
              )}

              {addingTime && latestPrescription && latestPrescription.items.length > 0 && (
                <form onSubmit={handleAddReminder} className="med-form">
                  <TimeField
                    label="Chọn giờ nhận email nhắc"
                    value={reminderTime}
                    onChange={(e) => setReminderTime(e.target.value)}
                    required
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      className="booking-button booking-button--secondary"
                      onClick={() => setAddingTime(false)}
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      className="booking-button"
                      disabled={createReminder.isPending}
                    >
                      {createReminder.isPending ? 'Đang lưu…' : 'Lưu giờ nhắc'}
                    </button>
                  </div>
                </form>
              )}

              {reminders.length > 0 && (
                <div className="space-y-2">
                  <span className="block text-caption-12 font-medium text-ink-secondary">
                    Giờ gửi email nhắc mỗi ngày
                  </span>
                  <ul className="med-list">
                    {reminders.map((rem) => (
                      <li key={rem.id} className="med-row" data-enabled={rem.enabled}>
                        <span className="med-card__time">
                          <Clock size={16} aria-hidden="true" />
                          {rem.time}
                        </span>
                        <div className="med-card__controls">
                          <Toggle
                            checked={rem.enabled}
                            ariaLabel={`Bật tắt nhắc lúc ${rem.time}`}
                            disabled={toggleReminder.isPending}
                            onChange={(enabled) =>
                              toggleReminder.mutate({ id: rem.id, enabled })
                            }
                          />
                          <button
                            type="button"
                            aria-label={`Xóa giờ nhắc ${rem.time}`}
                            disabled={deleteReminder.isPending}
                            onClick={() => deleteReminder.mutate(rem.id)}
                            className="med-card__delete"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {reminders.length > 0 && (
                <button
                  type="button"
                  className="booking-button booking-button--secondary w-full"
                  disabled={enabledCount === 0 || sendTestMedReminder.isPending}
                  onClick={() => sendTestMedReminder.mutate()}
                >
                  <Mail size={16} aria-hidden="true" />
                  {sendTestMedReminder.isPending
                    ? 'Đang gửi…'
                    : 'Gửi thử email nhắc uống thuốc'}
                </button>
              )}
            </>
          )}
        </aside>
      </div>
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
              placeholder={
                provinces.isPending ? 'Đang tải danh sách…' : 'Chọn tỉnh hoặc thành phố'
              }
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
              <div className="profile-allergy-severity" role="group" aria-label="Mức độ phản ứng dị ứng">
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
              Cảnh báo này sẽ tự động đính kèm vào phiếu đặt khám để bác sĩ sàng lọc trước khi kê đơn.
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
            Tiếp tục đặt lịch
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
          {mutation.isPending
            ? 'Đang lưu…'
            : returnTo
              ? 'Lưu và quay lại đặt khám'
              : 'Lưu hồ sơ'}
        </button>
      </div>
    </form>
  );
}

export function PatientProfilePage() {
  const { state } = useLocation();
  const returnTo =
    typeof state?.returnTo === 'string' &&
    /^\/dat-lich\/(bac-si|chuyen-khoa)(\?|$)/.test(state.returnTo)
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
