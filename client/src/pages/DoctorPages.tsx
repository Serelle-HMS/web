import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardEdit,
  Play,
  Search,
  UserCheck,
  UserRound,
} from 'lucide-react';
import { Fragment, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ApiError, api } from '../api/client';
import type {
  DoctorAppointmentDetail,
  DoctorDayAppointmentItem,
  DoctorDayAppointments,
  DoctorMe,
  DoctorSchedule,
  TimeSlot,
  UpdateVisitStatusResponse,
  VisitStatus,
} from '../api/types';
import { useToast } from '../components';
import { AllergyAlert } from '../components/AllergyAlert';
import { BookingDatePicker } from '../components/BookingDatePicker';
import { BookingSelect } from '../components/BookingSelect';
import { ALLERGY_STATUS_LABELS, GENDER_LABELS, VISIT_STATUS_LABELS } from '../lib/labels';
import {
  addDays,
  dayjs,
  formatDateVN,
  formatShortDateVN,
  formatTimeSlot,
  formatVND,
  mondayOf,
  todayVN,
} from '../lib/time';
import { BookingMessage } from './BookingFrame';
import { FEATURES } from '../lib/features';
import { DoctorPreVisitCard } from './DoctorPreVisitCard';
import './DoctorPortal.css';

const VISIT_STATUS_ORDER: VisitStatus[] = [
  'WAITING',
  'ARRIVED',
  'IN_PROGRESS',
  'COMPLETED',
  'NO_SHOW',
];

const LEGEND_COLORS: Record<VisitStatus, string> = {
  WAITING: '#68848b',
  ARRIVED: '#0284c7',
  IN_PROGRESS: '#7e3af2',
  COMPLETED: '#2e6a4c',
  NO_SHOW: '#b45309',
};

const CALENDAR_SLOTS: { slot: TimeSlot; label: string; range: string }[] = [
  { slot: '07:00', label: '07:00', range: '07:00 – 09:00' },
  { slot: '09:00', label: '09:00', range: '09:00 – 11:00' },
  { slot: '13:00', label: '13:00', range: '13:00 – 15:00' },
  { slot: '15:00', label: '15:00', range: '15:00 – 17:00' },
];

const DOW_LABELS = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu'];

function validDate(date: string | null) {
  return date && /^\d{4}-\d{2}-\d{2}$/.test(date) && dayjs(date).format('YYYY-MM-DD') === date
    ? date
    : todayVN();
}

function DayAppointmentDetailPanel({
  visit,
  date,
  isToday,
  onStatusUpdated,
}: {
  visit: DoctorDayAppointmentItem;
  date: string;
  isToday: boolean;
  onStatusUpdated: (appointmentId: number, status: VisitStatus) => void;
}) {
  const { showToast } = useToast();
  const detail = useQuery({
    queryKey: ['doctor', 'appointment', visit.id],
    queryFn: ({ signal }) =>
      api.get<DoctorAppointmentDetail>(`/api/doctor/appointments/${visit.id}`, { signal }),
    retry: false,
  });

  const statusMutation = useMutation({
    mutationFn: (nextStatus: VisitStatus) =>
      api.patch<UpdateVisitStatusResponse>(`/api/doctor/appointments/${visit.id}/visit-status`, {
        visitStatus: nextStatus,
      }),
    onSuccess: (res) => {
      onStatusUpdated(res.id, res.visitStatus);
      showToast({
        tone: 'success',
        title: 'Đã cập nhật trạng thái lượt khám',
        description: `${visit.patient.fullName} → ${VISIT_STATUS_LABELS[res.visitStatus]}`,
      });
    },
    onError: (error) => {
      showToast({
        tone: 'danger',
        title: 'Không thể cập nhật trạng thái',
        // Máy chủ chỉ cho đổi trạng thái phiếu đã thanh toán và đúng ngày khám, kèm lý do cụ thể.
        description:
          error instanceof ApiError
            ? error.message
            : 'Vui lòng thử lại hoặc kiểm tra quyền cập nhật trong ngày.',
      });
    },
  });

  const p = visit.patient;
  const info = detail.data;

  const step1State =
    visit.visitStatus === 'WAITING' ? 'active' : visit.visitStatus === 'NO_SHOW' ? 'idle' : 'done';
  const step2State =
    visit.visitStatus === 'ARRIVED' || visit.visitStatus === 'IN_PROGRESS'
      ? 'active'
      : visit.visitStatus === 'COMPLETED'
        ? 'done'
        : 'idle';
  const step3State =
    visit.visitStatus === 'COMPLETED'
      ? 'done'
      : visit.visitStatus === 'IN_PROGRESS'
        ? 'active'
        : 'idle';

  return (
    <aside className="doc-sticky-panel" aria-label="Chi tiết lượt khám đang chọn">
      <div className="doc-card doc-detail-card">
        <div className="doc-detail-section doc-detail-section--head">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="m-0 text-[18px] font-semibold text-brand-ink">{p.fullName}</h2>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-ink-secondary tabular-nums">
                <span>
                  Mã BN: <strong className="font-semibold text-ink">{p.patientCode}</strong>
                </span>
                {visit.ticketNumber != null && (
                  <span>
                    Số thứ tự:{' '}
                    <strong className="font-semibold text-brand-ink">
                      {String(visit.ticketNumber).padStart(2, '0')}
                    </strong>
                  </span>
                )}
              </div>
            </div>
            <span className="doc-pill shrink-0" data-tone={visit.visitStatus}>
              {VISIT_STATUS_LABELS[visit.visitStatus]}
            </span>
          </div>

          <dl className="doc-kv-grid mt-3">
            <div>
              <dt>Giới tính</dt>
              <dd>{GENDER_LABELS[p.gender]}</dd>
            </div>
            <div>
              <dt>Ngày sinh</dt>
              <dd className="tabular-nums">
                {info?.patient ? formatShortDateVN(info.patient.dateOfBirth) : `Năm ${p.birthYear}`}
              </dd>
            </div>
            <div>
              <dt>Hình thức</dt>
              <dd>{visit.hasInsurance ? 'Có thẻ BHYT' : 'Khám dịch vụ'}</dd>
            </div>
            <div>
              <dt>Điện thoại</dt>
              <dd className="tabular-nums">{info?.patient?.phone ?? 'Đang tải…'}</dd>
            </div>
          </dl>

          {info?.reason && (
            <p className="m-0 mt-3 break-words whitespace-pre-line text-[12.5px] text-ink-secondary">
              Lý do thăm khám: <strong className="font-semibold text-ink">{info.reason}</strong>
            </p>
          )}

          <div className="mt-3">
            <AllergyAlert status={p.allergyStatus} note={p.allergyNote} compact />
          </div>
        </div>

        {/* Guided 3-step clinical flow */}
        <div className="doc-detail-section">
          <div className="doc-workflow-steps" aria-label="Tiến trình khám">
            <span className="doc-workflow-step" data-state={step1State}>
              1. Tiếp nhận
            </span>
            <span className="doc-workflow-step" data-state={step2State}>
              2. Đang khám
            </span>
            <span className="doc-workflow-step" data-state={step3State}>
              3. Kết quả
            </span>
          </div>

          <div className="mt-3">
            {isToday && visit.visitStatus === 'WAITING' && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  className="doc-btn doc-btn--primary"
                  disabled={statusMutation.isPending}
                  onClick={() => statusMutation.mutate('ARRIVED')}
                >
                  <UserCheck size={15} aria-hidden="true" />
                  Xác nhận đã đến
                </button>
                <button
                  type="button"
                  className="doc-btn doc-btn--soft"
                  disabled={statusMutation.isPending}
                  onClick={() => statusMutation.mutate('IN_PROGRESS')}
                >
                  <Play size={14} aria-hidden="true" />
                  Khám ngay
                </button>
              </div>
            )}

            {isToday && visit.visitStatus === 'ARRIVED' && (
              <button
                type="button"
                className="doc-btn doc-btn--primary w-full"
                disabled={statusMutation.isPending}
                onClick={() => statusMutation.mutate('IN_PROGRESS')}
              >
                <Play size={15} aria-hidden="true" />
                Mời vào khám (Đang khám)
              </button>
            )}

            {(visit.visitStatus === 'IN_PROGRESS' || !isToday) && (
              <Link
                to={`/bac-si/nhap-ket-qua/${visit.id}`}
                className="doc-btn doc-btn--primary w-full"
              >
                <ClipboardEdit size={16} aria-hidden="true" />
                Nhập kết quả &amp; kê đơn
              </Link>
            )}

            {visit.visitStatus === 'COMPLETED' && (
              <Link
                to={`/bac-si/nhap-ket-qua/${visit.id}`}
                className="doc-btn doc-btn--soft w-full"
              >
                <CheckCircle2 size={15} aria-hidden="true" />
                Xem / Sửa kết quả đã lưu
              </Link>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#ebf2f4]">
            <label
              htmlFor="doctor-status-override"
              className="text-[12.5px] font-medium text-ink-secondary"
            >
              {isToday ? 'Đổi trạng thái thủ công' : 'Chỉ đổi trạng thái trong hôm nay'}
            </label>
            <BookingSelect
              id="doctor-status-override"
              size="xs"
              align="right"
              className="min-w-[148px]"
              ariaLabel="Đổi trạng thái thủ công"
              value={visit.visitStatus}
              disabled={!isToday || statusMutation.isPending}
              options={VISIT_STATUS_ORDER.map((st) => ({
                value: st,
                label: VISIT_STATUS_LABELS[st],
              }))}
              onChange={(nextVal) => {
                const next = nextVal as VisitStatus;
                if (next !== visit.visitStatus) statusMutation.mutate(next);
              }}
            />
          </div>
        </div>

        {FEATURES.preVisit && (
          <div className="doc-detail-section">
            <DoctorPreVisitCard appointmentId={visit.id} compact embedded />
          </div>
        )}

        {info?.previousVisit && (
          <div className="doc-detail-section text-[13px]">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[12.5px] font-semibold text-ink">Lần khám gần nhất</span>
              <span className="text-[12px] text-ink-muted tabular-nums">
                {formatDateVN(info.previousVisit.date)}
              </span>
            </div>
            <p className="mt-1.5 mb-0 text-ink-secondary leading-relaxed">
              {info.previousVisit.summary}
            </p>
          </div>
        )}

        <div className="doc-detail-section doc-detail-section--foot">
          <div className="grid grid-cols-2 gap-2.5">
            <Link to={`/bac-si/nhap-ket-qua/${visit.id}`} className="doc-btn">
              <ClipboardEdit size={15} aria-hidden="true" />
              Phiếu kết quả
            </Link>
            <Link to={`/bac-si/benh-nhan/${p.id}`} className="doc-btn">
              <UserRound size={15} aria-hidden="true" />
              Hồ sơ bệnh nhân
            </Link>
          </div>
        </div>
      </div>

      {!isToday && (
        <p className="m-0 px-1 text-[12px] text-ink-muted">
          Đang xem ngày {formatDateVN(date)}. Khi lưu kết quả ở mục Phiếu kết quả, lượt khám sẽ tự
          động chuyển sang Hoàn tất.
        </p>
      )}
    </aside>
  );
}

export function DoctorDayPage() {
  const client = useQueryClient();
  const [params, setParams] = useSearchParams();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | VisitStatus>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const date = validDate(params.get('date'));
  const slotFocus = (params.get('slot') as TimeSlot | null) ?? null;
  const today = todayVN();
  const isToday = date === today;

  const query = useQuery({
    queryKey: ['doctor', 'appointments', date],
    queryFn: ({ signal }) =>
      api.get<DoctorDayAppointments>(`/api/doctor/appointments?date=${date}`, { signal }),
  });

  const normalizedSearch = searchTerm.trim().toLowerCase();

  const filteredSlots = useMemo(() => {
    const slots = query.data?.slots ?? [];
    return slots
      .filter((slot) => !slotFocus || slot.timeSlot === slotFocus)
      .map((slot) => ({
        ...slot,
        appointments: slot.appointments.filter((visit) => {
          if (statusFilter !== 'ALL' && visit.visitStatus !== statusFilter) return false;
          if (!normalizedSearch) return true;
          return (
            visit.patient.fullName.toLowerCase().includes(normalizedSearch) ||
            visit.patient.patientCode.toLowerCase().includes(normalizedSearch)
          );
        }),
      }))
      .filter((slot) => slot.appointments.length > 0);
  }, [query.data, slotFocus, statusFilter, normalizedSearch]);

  const allVisibleVisits = useMemo(
    () => filteredSlots.flatMap((s) => s.appointments),
    [filteredSlots],
  );

  const selectedVisit = allVisibleVisits.find((v) => v.id === selectedId) ?? allVisibleVisits[0];

  const totalCount = useMemo(
    () => (query.data?.slots ?? []).reduce((sum, s) => sum + s.appointments.length, 0),
    [query.data],
  );

  const handleStatusUpdated = (appointmentId: number, nextStatus: VisitStatus) => {
    client.setQueryData<DoctorDayAppointments | undefined>(
      ['doctor', 'appointments', date],
      (prev) => {
        if (!prev) return prev;
        const counts: Record<VisitStatus, number> = {
          WAITING: 0,
          ARRIVED: 0,
          IN_PROGRESS: 0,
          COMPLETED: 0,
          NO_SHOW: 0,
        };
        const slots = prev.slots.map((slot) => ({
          ...slot,
          appointments: slot.appointments.map((appt) => {
            const updated = appt.id === appointmentId ? { ...appt, visitStatus: nextStatus } : appt;
            counts[updated.visitStatus] += 1;
            return updated;
          }),
        }));
        return { ...prev, counts, slots };
      },
    );
  };

  return (
    <div className="doc-page">
      <div className="doc-head">
        <div>
          <h1 className="doc-head__title">Lịch hẹn trong ngày</h1>
          <p className="doc-head__sub">
            Chọn một người bệnh ở bên trái để tiếp nhận, xem khai báo trước khám và mở phiếu nhập
            kết quả.
          </p>
        </div>
        <div className="doc-head__right">
          <span className="doc-head__date">{formatDateVN(date)}</span>
          <Link to="/bac-si/lich-lam-viec" className="doc-link mt-1 justify-end text-[13px]">
            Mở lịch tuần dạng Calendar <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="doc-toolbar">
        <div className="doc-toolbar__group">
          <button
            type="button"
            className="doc-btn"
            aria-label="Ngày trước"
            onClick={() => setParams({ date: addDays(date, -1) })}
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <div className="w-[240px]">
            <BookingDatePicker
              value={date}
              enableYearMonthSelect
              ariaLabel="Chọn ngày khám"
              onChange={(nextDate) => setParams({ date: nextDate })}
            />
          </div>
          <button
            type="button"
            className="doc-btn"
            aria-label="Ngày sau"
            onClick={() => setParams({ date: addDays(date, 1) })}
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={isToday && !slotFocus ? 'doc-btn doc-btn--soft' : 'doc-btn'}
            disabled={isToday && !slotFocus}
            onClick={() => setParams({})}
          >
            Hôm nay
          </button>
          {slotFocus && (
            <button
              type="button"
              className="doc-btn doc-btn--soft"
              onClick={() => setParams(date === today ? {} : { date })}
            >
              Khung {formatTimeSlot(slotFocus)} ×
            </button>
          )}
        </div>

        <div className="doc-toolbar__group">
          <div className="doc-search-wrap">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              className="doc-input"
              placeholder="Tìm tên hoặc mã BN…"
              aria-label="Tìm tên hoặc mã bệnh nhân"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="doc-tabs" role="group" aria-label="Lọc trạng thái lượt khám">
            <button
              type="button"
              aria-pressed={statusFilter === 'ALL'}
              onClick={() => setStatusFilter('ALL')}
            >
              Tất cả ({totalCount})
            </button>
            {(['WAITING', 'ARRIVED', 'IN_PROGRESS', 'COMPLETED'] as VisitStatus[]).map((st) => (
              <button
                key={st}
                type="button"
                aria-pressed={statusFilter === st}
                onClick={() => setStatusFilter(st)}
              >
                {VISIT_STATUS_LABELS[st]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {!query.data ? (
        <BookingMessage
          loading={query.isPending}
          error={query.error}
          onRetry={() => void query.refetch()}
        />
      ) : (
        <div className="doc-split">
          <div className="doc-card">
            <div className="doc-card__head">
              <div>
                <h2 className="doc-card__title">Lịch khám ngày {dayjs(date).format('DD/MM')}</h2>
                <p className="doc-card__sub tabular-nums">
                  <strong className="text-ink">{totalCount} lượt</strong> đã thanh toán
                </p>
              </div>
              <div className="doc-legend" aria-label="Thống kê theo trạng thái">
                {VISIT_STATUS_ORDER.map((st) => (
                  <span key={st} className="doc-legend__item">
                    <span
                      className="doc-legend__dot"
                      style={{ background: LEGEND_COLORS[st] }}
                      aria-hidden="true"
                    />
                    {query.data.counts[st] ?? 0} {VISIT_STATUS_LABELS[st]}
                  </span>
                ))}
              </div>
            </div>

            {filteredSlots.length === 0 ? (
              <div className="doc-card__body text-center py-8">
                <p className="m-0 text-[14px] text-ink-secondary">
                  Không có lịch hẹn phù hợp cho ngày {formatDateVN(date)}.
                </p>
              </div>
            ) : (
              <div>
                {filteredSlots.map((slot) => (
                  <div key={slot.timeSlot} className="doc-queue-group">
                    <div className="doc-queue-head">
                      <span>Khung {formatTimeSlot(slot.timeSlot)}</span>
                      <span className="text-ink-secondary">
                        {slot.booked} / {slot.capacity} chỗ
                      </span>
                    </div>
                    {slot.appointments.map((visit) => {
                      const selected = visit.id === selectedVisit?.id;
                      return (
                        <button
                          key={visit.id}
                          type="button"
                          className="doc-queue-row"
                          data-selected={selected}
                          aria-pressed={selected}
                          onClick={() => setSelectedId(visit.id)}
                        >
                          <span className="doc-ticket-num">
                            {visit.ticketNumber != null
                              ? String(visit.ticketNumber).padStart(2, '0')
                              : '—'}
                          </span>
                          <div className="doc-queue-row__main">
                            <div className="doc-queue-row__title">
                              <span className="doc-queue-row__name">{visit.patient.fullName}</span>
                              <span className="doc-queue-row__code">
                                {visit.patient.patientCode}
                              </span>
                            </div>
                            <div className="doc-queue-row__meta">
                              <span>{GENDER_LABELS[visit.patient.gender]}</span>
                              <span>Sinh {visit.patient.birthYear}</span>
                              <span>{visit.hasInsurance ? 'Có thẻ BHYT' : 'Khám dịch vụ'}</span>
                            </div>
                          </div>
                          <div className="doc-queue-row__badges">
                            {visit.patient.allergyStatus === 'NONE' ? (
                              <span className="doc-allergy-quiet">Không dị ứng</span>
                            ) : (
                              <span
                                className="doc-pill doc-pill--wrap"
                                data-tone={visit.patient.allergyStatus}
                                title={
                                  visit.patient.allergyStatus === 'HAS'
                                    ? visit.patient.allergyNote || 'Có dị ứng'
                                    : ALLERGY_STATUS_LABELS[visit.patient.allergyStatus]
                                }
                              >
                                {visit.patient.allergyStatus === 'HAS'
                                  ? visit.patient.allergyNote || 'Có dị ứng'
                                  : ALLERGY_STATUS_LABELS[visit.patient.allergyStatus]}
                              </span>
                            )}
                            <span className="doc-pill" data-tone={visit.visitStatus}>
                              {VISIT_STATUS_LABELS[visit.visitStatus]}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
          </div>

          {selectedVisit ? (
            <DayAppointmentDetailPanel
              visit={selectedVisit}
              date={date}
              isToday={isToday}
              onStatusUpdated={handleStatusUpdated}
            />
          ) : (
            <div className="doc-card">
              <div className="doc-card__body">
                <p className="m-0 text-[13.5px] text-ink-secondary">
                  Chọn một người bệnh trong danh sách để xem khai báo trước khám và cập nhật trạng
                  thái.
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   D2 · Lịch làm việc theo tuần dạng Google Calendar (/bac-si/lich-lam-viec)
   ============================================================================ */
export function DoctorWeekPage() {
  const [params, setParams] = useSearchParams();
  const week = mondayOf(validDate(params.get('weekStart')));
  const today = todayVN();
  const currentWeek = mondayOf(today);

  const query = useQuery({
    queryKey: ['doctor', 'schedule', week],
    queryFn: ({ signal }) =>
      api.get<DoctorSchedule>(`/api/doctor/schedule?weekStart=${week}`, { signal }),
  });

  const weekStats = useMemo(() => {
    const days = query.data?.days ?? [];
    const totalBooked = days.reduce((s, d) => s + d.total, 0);
    const totalCap = days.reduce((s, d) => s + d.slots.reduce((ss, sl) => ss + sl.capacity, 0), 0);
    let fullCount = 0;
    let almostCount = 0;
    for (const d of days) {
      for (const s of d.slots) {
        if (s.state === 'FULL') fullCount += 1;
        else if (s.state === 'ALMOST_FULL') almostCount += 1;
      }
    }
    return { totalBooked, totalCap, fullCount, almostCount };
  }, [query.data]);

  return (
    <div className="doc-page">
      <div className="doc-head">
        <div>
          <h1 className="doc-head__title">Lịch làm việc theo tuần</h1>
          <p className="doc-head__sub">
            Lịch trực quan theo cột Thứ 2 – Thứ 6 và 4 ca khám trong ngày. Bấm trực tiếp vào một ca
            hoặc ngày để mở danh sách bệnh nhân.
          </p>
        </div>
        {weekStats.totalCap > 0 && (
          <div className="doc-head__right">
            <span className="doc-head__date tabular-nums">
              Đã đặt {weekStats.totalBooked}/{weekStats.totalCap} chỗ
            </span>
            <span className="doc-head__hint tabular-nums">
              {weekStats.fullCount} ca đầy · {weekStats.almostCount} ca sắp đầy
            </span>
          </div>
        )}
      </div>

      <div className="doc-toolbar">
        <div className="doc-toolbar__group">
          <div className="w-[230px]">
            <BookingDatePicker
              value={week}
              enableYearMonthSelect
              ariaLabel="Chọn ngày để nhảy tới tuần"
              onChange={(nextDate) => setParams({ weekStart: mondayOf(nextDate) })}
            />
          </div>
          {weekStats.totalCap > 0 && (
            <span className="text-[13px] font-medium text-ink-secondary tabular-nums">
              Đã đặt{' '}
              <strong className="text-ink">
                {weekStats.totalBooked}/{weekStats.totalCap}
              </strong>{' '}
              chỗ
            </span>
          )}
        </div>

        <div className="doc-legend" aria-label="Chú thích mật độ ca khám">
          <span className="doc-legend__item">
            <span
              className="doc-legend__dot"
              style={{ background: '#007889' }}
              aria-hidden="true"
            />
            Còn chỗ
          </span>
          <span className="doc-legend__item">
            <span
              className="doc-legend__dot"
              style={{ background: '#c77d12' }}
              aria-hidden="true"
            />
            Sắp đầy (≤ 3 chỗ)
          </span>
          <span className="doc-legend__item">
            <span
              className="doc-legend__dot"
              style={{ background: '#b43b2a' }}
              aria-hidden="true"
            />
            Hết chỗ (15/15)
          </span>
        </div>
      </div>

      {!query.data ? (
        <BookingMessage
          loading={query.isPending}
          error={query.error}
          onRetry={() => void query.refetch()}
        />
      ) : !query.data.days.length ? (
        <div className="doc-card">
          <div className="doc-card__body">
            <p className="m-0 text-ink-secondary">Chưa có lịch làm việc trong tuần này.</p>
          </div>
        </div>
      ) : (
        <div className="doc-gcal" role="region" aria-label="Lịch làm việc dạng tuần">
          <div className="doc-gcal__topbar">
            <button
              type="button"
              className="doc-gcal__navbtn doc-gcal__navbtn--prev"
              onClick={() => setParams({ weekStart: addDays(week, -7) })}
            >
              <ChevronLeft size={16} aria-hidden="true" />
              Tuần trước
            </button>

            <div className="doc-gcal__center">
              <span className="doc-gcal__range">
                Tuần {dayjs(week).format('DD/MM')} – {dayjs(addDays(week, 4)).format('DD/MM/YYYY')}
              </span>
              {week !== currentWeek && (
                <button type="button" className="doc-gcal__todaylink" onClick={() => setParams({})}>
                  Về tuần này
                </button>
              )}
            </div>

            <button
              type="button"
              className="doc-gcal__navbtn doc-gcal__navbtn--next"
              onClick={() => setParams({ weekStart: addDays(week, 7) })}
            >
              Tuần sau
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>

          <div className="doc-gcal__grid">
            <div className="doc-gcal__corner">Khung giờ</div>
            {query.data.days.map((day, idx) => {
              const isDayToday = day.date === today;
              return (
                <Link
                  key={day.date}
                  to={`/bac-si/lich-hen?date=${day.date}`}
                  className="doc-gcal__dayhead"
                  data-today={isDayToday}
                >
                  <div>
                    <span className="doc-gcal__dow">
                      {DOW_LABELS[idx] ?? dayjs(day.date).format('dddd')}
                    </span>
                    <span className="doc-gcal__dom">{dayjs(day.date).format('DD/MM')}</span>
                  </div>
                  <span className="doc-pill" data-tone={isDayToday ? 'ARRIVED' : 'MUTED'}>
                    {day.total} BN
                  </span>
                </Link>
              );
            })}

            {CALENDAR_SLOTS.map(({ slot, label, range }) => (
              <Fragment key={slot}>
                <div className="doc-gcal__time">
                  <span>{label}</span>
                  <span>{range}</span>
                </div>
                {query.data.days.map((day, idx) => {
                  const slotData = day.slots.find((s) => s.timeSlot === slot);
                  const booked = slotData?.booked ?? 0;
                  const capacity = slotData?.capacity ?? 15;
                  const remaining = Math.max(0, capacity - booked);
                  const state = slotData?.state ?? 'AVAILABLE';
                  const pct = Math.min(100, Math.round((booked / capacity) * 100));
                  const isDayToday = day.date === today;

                  return (
                    <div
                      key={`${day.date}-${slot}`}
                      className="doc-gcal__cell"
                      data-today={isDayToday}
                    >
                      <Link
                        to={`/bac-si/lich-hen?date=${day.date}&slot=${slot}`}
                        className="doc-gcal__event"
                        data-state={state}
                        data-empty={booked === 0}
                        aria-label={`${DOW_LABELS[idx] ?? ''}, ${dayjs(day.date).format('DD/MM')}, khung ${range}: ${booked} trên ${capacity} lượt`}
                      >
                        <div className="doc-gcal__event-top">
                          <span className="doc-gcal__ratio">
                            <span className="doc-gcal__dot" aria-hidden="true" />
                            {booked} / {capacity}
                          </span>
                          <span className="doc-gcal__state-text">
                            {booked === 0
                              ? 'Trống'
                              : state === 'FULL'
                                ? 'Đã đầy'
                                : `Còn ${remaining} chỗ`}
                          </span>
                        </div>
                        <div className="doc-cap-bar" aria-hidden="true">
                          <div
                            className="doc-cap-bar__fill"
                            data-state={state}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="doc-gcal__event-foot">
                          <span>{booked > 0 ? `${booked} người bệnh` : 'Chưa có lịch'}</span>
                          <span className="font-semibold text-brand-ink">Chi tiết →</span>
                        </div>
                      </Link>
                    </div>
                  );
                })}
              </Fragment>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function DoctorProfilePage() {
  const query = useQuery({
    queryKey: ['doctor', 'me'],
    queryFn: ({ signal }) => api.get<DoctorMe>('/api/doctor/me', { signal }),
  });
  const me = query.data;

  return (
    <div className="doc-page">
      <div className="doc-head">
        <div>
          <h1 className="doc-head__title">Hồ sơ bác sĩ</h1>
          <p className="doc-head__sub">
            Thông tin chuyên môn và lịch làm việc cố định tại phòng khám.
          </p>
        </div>
        <span className="doc-pill" data-tone="MUTED">
          Thông tin do phòng khám quản lý
        </span>
      </div>

      {!me ? (
        <BookingMessage
          loading={query.isPending}
          error={query.error}
          onRetry={() => void query.refetch()}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <section className="doc-card flex flex-col">
            <div className="doc-card__head">
              <h2 className="doc-card__title">Thông tin cá nhân &amp; chuyên khoa</h2>
            </div>
            <div className="doc-card__body grid flex-1 content-start gap-5">
              <div className="flex items-center gap-4">
                {me.avatarUrl ? (
                  <img
                    src={me.avatarUrl}
                    alt={`${me.title} ${me.fullName}`}
                    className="h-16 w-16 rounded-full border border-[#dce7ea] object-cover object-top"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-wash text-[20px] font-bold text-brand-ink">
                    BS
                  </div>
                )}
                <div className="min-w-0">
                  <h3 className="m-0 text-[18px] font-semibold text-ink">
                    {me.title} {me.fullName}
                  </h3>
                  <p className="mt-0.5 mb-0 truncate text-[13.5px] text-ink-secondary">
                    {me.email}
                  </p>
                  <span className="mt-2 inline-flex rounded-full bg-brand-wash px-2.5 py-0.5 text-[12px] font-semibold text-brand-ink">
                    Khoa {me.specialty.name}
                  </span>
                </div>
              </div>

              <dl className="grid grid-cols-1 gap-3 border-t border-[#ebf2f4] pt-4 text-[14px] sm:grid-cols-3">
                <div className="rounded-[10px] border border-[#e3eef1] bg-[#f8fbfc] p-3">
                  <dt className="text-[12px] font-medium text-ink-muted">Chuyên khoa</dt>
                  <dd className="mt-1 font-semibold text-ink">{me.specialty.name}</dd>
                </div>
                <div className="rounded-[10px] border border-[#e3eef1] bg-[#f8fbfc] p-3">
                  <dt className="text-[12px] font-medium text-ink-muted">Giá khám</dt>
                  <dd className="mt-1 font-semibold text-brand-ink tabular-nums">
                    {formatVND(me.specialty.price)}
                  </dd>
                </div>
                <div className="rounded-[10px] border border-[#e3eef1] bg-[#f8fbfc] p-3">
                  <dt className="text-[12px] font-medium text-ink-muted">Lượt hôm nay</dt>
                  <dd className="mt-1 font-semibold text-ink tabular-nums">
                    {me.todayCount} người bệnh
                  </dd>
                </div>
              </dl>
            </div>
          </section>

          <section className="doc-card flex flex-col">
            <div className="doc-card__head">
              <h2 className="doc-card__title">Lịch làm việc &amp; định mức cố định</h2>
            </div>
            <div className="doc-card__body grid flex-1 content-start gap-3 text-[14px]">
              <div className="flex items-center justify-between gap-3 rounded-[10px] border border-[#e3eef1] bg-[#f8fbfc] px-4 py-3">
                <span className="text-[13px] font-medium text-ink-muted">Ngày làm việc</span>
                <strong className="text-ink">Thứ Hai – Thứ Sáu</strong>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[#e3eef1] bg-[#f8fbfc] px-4 py-3">
                <span className="text-[13px] font-medium text-ink-muted">Khung giờ khám</span>
                <strong className="text-ink tabular-nums">
                  07:00–09:00 · 09:00–11:00 · 13:00–15:00 · 15:00–17:00
                </strong>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-[10px] border border-[#e3eef1] bg-[#f8fbfc] px-4 py-3">
                <span className="text-[13px] font-medium text-ink-muted">Giới hạn tiếp nhận</span>
                <strong className="text-brand-ink tabular-nums">
                  Tối đa {me.capacityPerSlot} người bệnh / khung giờ
                </strong>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
