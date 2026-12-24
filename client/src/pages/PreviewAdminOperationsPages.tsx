import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  ArrowUpDown,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  ReceiptText,
  RotateCcw,
  Search,
  ShieldCheck,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type {
  AdminAppointmentRowStatus,
  AdminAppointmentsResponse,
  AdminAuditActor,
  AdminAuditGroup,
  AdminAuditLogsResponse,
  AdminDoctorsResponse,
  AdminPaymentsResponse,
  AdminSpecialtiesResponse,
  PaymentStatus,
} from '../api/previewTypes';
import { AdminPagination, formatDecimalVN, TrendChip } from '../components/PreviewAdminCharts';
import { BookingDatePicker } from '../components/BookingDatePicker';
import { BookingSelect } from '../components/BookingSelect';
import { AUDIT_ACTION_LABELS } from '../lib/previewAdminLabels';
import {
  dayjs,
  formatDateVN,
  formatIssuedDate,
  formatTimeSlot,
  formatVND,
  todayVN,
} from '../lib/time';
import { BookingMessage } from './BookingFrame';
import './PreviewAdminPortal.css';
import './DoctorPortal.css';

const APPT_STATUS_LABELS: Record<AdminAppointmentRowStatus, string> = {
  WAITING: 'Chờ khám',
  ARRIVED: 'Đã đến',
  IN_PROGRESS: 'Đang khám',
  COMPLETED: 'Hoàn tất',
  NO_SHOW: 'Vắng mặt',
  CANCELLED: 'Đã hủy',
};

/* ============================================================================
   A2 · Lịch đặt khám (/admin/lich-dat-kham) — Chỉ xem, không hiện tên người bệnh
   ============================================================================ */
export function AdminAppointmentsPage() {
  const today = todayVN();
  const [status, setStatus] = useState('ALL');
  const [period, setPeriod] = useState<'WEEK' | 'MONTH' | 'ALL' | 'CUSTOM'>('MONTH');
  const [fromDate, setFromDate] = useState(dayjs(today).startOf('month').format('YYYY-MM-DD'));
  const [toDate, setToDate] = useState(today);
  const [specialtyId, setSpecialtyId] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [qDraft, setQDraft] = useState('');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('code');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQ(qDraft.trim());
      setPage(1);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [qDraft]);

  const specialtiesQ = useQuery({
    queryKey: ['admin', 'specialties', 'filter'],
    queryFn: ({ signal }) =>
      api.get<AdminSpecialtiesResponse>('/api/admin/specialties', { signal }),
  });

  const doctorsQ = useQuery({
    queryKey: ['admin', 'doctors', 'filter', specialtyId],
    queryFn: ({ signal }) =>
      api.get<AdminDoctorsResponse>(
        '/api/admin/doctors' + (specialtyId ? `?specialtyId=${specialtyId}` : ''),
        { signal },
      ),
  });

  const query = useQuery({
    queryKey: [
      'admin',
      'appointments',
      status,
      period,
      fromDate,
      toDate,
      specialtyId,
      doctorId,
      q,
      sort,
      order,
      page,
    ],
    queryFn: ({ signal }) => {
      const qs = new URLSearchParams({
        status,
        period,
        sort,
        order,
        page: String(page),
      });
      if (period === 'CUSTOM') {
        qs.set('from', fromDate);
        qs.set('to', toDate);
      }
      if (specialtyId) qs.set('specialtyId', specialtyId);
      if (doctorId) qs.set('doctorId', doctorId);
      if (q) qs.set('q', q);
      return api.get<AdminAppointmentsResponse>(`/api/admin/appointments?${qs}`, { signal });
    },
  });

  function toggleSort(col: string) {
    if (sort === col) {
      setOrder((o) => (o === 'asc' ? 'desc' : 'asc'));
    } else {
      setSort(col);
      setOrder('desc');
    }
    setPage(1);
  }

  const summary = query.data?.summary;
  const noShowCancelRate =
    summary && summary.total > 0 ? (summary.noShowOrCancelled / summary.total) * 100 : 0;

  return (
    <div className="doc-page">
      <div className="doc-head">
        <div>
          <h1 className="doc-head__title">Lịch đặt khám toàn phòng khám</h1>
          <p className="doc-head__sub">
            Danh sách phiếu khám đã thanh toán theo chuyên khoa, bác sĩ và khung giờ.
          </p>
        </div>
        <span className="doc-pill" data-tone="ARRIVED">
          <ShieldCheck size={13} aria-hidden="true" />
          Chế độ chỉ xem
        </span>
      </div>

      <div className="adm-kpi-strip">
        <div className="doc-kpi-card">
          <div>
            <span className="doc-kpi-card__label">Tổng phiếu trong kỳ</span>
            <strong className="doc-kpi-card__value">{summary?.total ?? 0}</strong>
            {summary && (
              <div className="adm-kpi-sub">
                <TrendChip value={summary.totalChange} />
                <span>
                  {dayjs(summary.from).format('DD/MM')} – {dayjs(summary.to).format('DD/MM')}
                </span>
              </div>
            )}
          </div>
          <span className="doc-kpi-card__icon">
            <CalendarDays size={19} aria-hidden="true" />
          </span>
        </div>

        <div className="doc-kpi-card">
          <div>
            <span className="doc-kpi-card__label">Chờ / Đang tiếp nhận</span>
            <strong className="doc-kpi-card__value">{summary?.waiting ?? 0}</strong>
            <div className="adm-kpi-sub">Chờ khám, Đã đến, Đang khám</div>
          </div>
          <span className="doc-kpi-card__icon">
            <Clock size={19} aria-hidden="true" />
          </span>
        </div>

        <div className="doc-kpi-card">
          <div>
            <span className="doc-kpi-card__label">Hoàn tất lượt khám</span>
            <strong className="doc-kpi-card__value">{summary?.completed ?? 0}</strong>
            <div className="adm-kpi-sub">Đã hoàn thành thăm khám</div>
          </div>
          <span className="doc-kpi-card__icon">
            <CheckCircle2 size={19} aria-hidden="true" />
          </span>
        </div>

        <div className="doc-kpi-card">
          <div>
            <span className="doc-kpi-card__label">Vắng / Đã hủy</span>
            <strong className="doc-kpi-card__value">{summary?.noShowOrCancelled ?? 0}</strong>
            <div className="adm-kpi-sub">Tỷ lệ {formatDecimalVN(noShowCancelRate)}%</div>
          </div>
          <span className="doc-kpi-card__icon">
            <XCircle size={19} aria-hidden="true" />
          </span>
        </div>
      </div>

      <div className="doc-toolbar">
        <div className="doc-toolbar__group">
          <div className="doc-search-wrap">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              className="doc-input"
              placeholder="Tìm mã phiếu LK-… hoặc mã BN…"
              aria-label="Tìm mã phiếu hoặc mã bệnh nhân"
              value={qDraft}
              onChange={(e) => setQDraft(e.target.value)}
            />
          </div>

          <div className="w-[155px]">
            <BookingSelect
              size="compact"
              ariaLabel="Kỳ lịch khám"
              value={period}
              options={[
                { value: 'WEEK', label: 'Tuần này' },
                { value: 'MONTH', label: 'Tháng này' },
                { value: 'ALL', label: 'Tất cả thời gian' },
                { value: 'CUSTOM', label: 'Tùy chọn ngày' },
              ]}
              onChange={(v) => {
                setPeriod(v as 'WEEK' | 'MONTH' | 'ALL' | 'CUSTOM');
                setPage(1);
              }}
            />
          </div>

          {period === 'CUSTOM' && (
            <>
              <div className="w-[180px]">
                <BookingDatePicker
                  value={fromDate}
                  enableYearMonthSelect
                  ariaLabel="Từ ngày"
                  onChange={(d) => {
                    setFromDate(d);
                    if (d > toDate) setToDate(d);
                    setPage(1);
                  }}
                />
              </div>
              <div className="w-[180px]">
                <BookingDatePicker
                  value={toDate}
                  minDate={fromDate}
                  enableYearMonthSelect
                  ariaLabel="Đến ngày"
                  onChange={(d) => {
                    setToDate(d);
                    setPage(1);
                  }}
                />
              </div>
            </>
          )}

          <div className="w-[170px]">
            <BookingSelect
              size="compact"
              ariaLabel="Chuyên khoa"
              value={specialtyId}
              options={[
                { value: '', label: 'Tất cả chuyên khoa' },
                ...(specialtiesQ.data?.items ?? []).map((s) => ({
                  value: String(s.id),
                  label: s.name,
                })),
              ]}
              onChange={(v) => {
                setSpecialtyId(v);
                setDoctorId('');
                setPage(1);
              }}
            />
          </div>

          <div className="w-[185px]">
            <BookingSelect
              size="compact"
              ariaLabel="Bác sĩ"
              value={doctorId}
              options={[
                { value: '', label: 'Tất cả bác sĩ' },
                ...(doctorsQ.data?.items ?? []).map((d) => ({
                  value: String(d.doctorId),
                  label: `${d.title} ${d.fullName}`,
                })),
              ]}
              onChange={(v) => {
                setDoctorId(v);
                setPage(1);
              }}
            />
          </div>
        </div>

        <div className="doc-tabs" role="group" aria-label="Lọc trạng thái phiếu">
          {(
            [
              ['ALL', 'Tất cả'],
              ['WAITING', 'Chờ khám'],
              ['COMPLETED', 'Hoàn tất'],
              ['CANCELLED', 'Đã hủy'],
              ['NO_SHOW', 'Vắng'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={status === key}
              onClick={() => {
                setStatus(key);
                setPage(1);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {!query.data ? (
        <BookingMessage
          loading={query.isPending}
          error={query.error}
          onRetry={() => void query.refetch()}
        />
      ) : query.data.items.length === 0 ? (
        <div className="doc-card">
          <div className="doc-card__body py-10 text-center text-[14px] text-ink-secondary">
            Không có phiếu đặt khám nào khớp điều kiện lọc hiện tại.
          </div>
        </div>
      ) : (
        <div className="doc-card">
          <div className="doc-table-wrap">
            <table className="doc-table">
              <thead>
                <tr>
                  {[
                    ['code', 'Mã phiếu'],
                    ['date', 'Ngày & giờ khám'],
                    ['specialty', 'Chuyên khoa'],
                    ['doctor', 'Bác sĩ'],
                    ['patientCode', 'Mã BN'],
                    ['price', 'Giá khám'],
                    ['status', 'Trạng thái'],
                  ].map(([col, label]) => (
                    <th key={col}>
                      <button
                        type="button"
                        className="adm-sort-btn"
                        onClick={() => toggleSort(col)}
                      >
                        {label}
                        <ArrowUpDown size={12} className="opacity-65" aria-hidden="true" />
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {query.data.items.map((item) => (
                  <tr key={item.id}>
                    <td className="font-semibold text-brand-ink tabular-nums">{item.code}</td>
                    <td className="tabular-nums">
                      <div className="font-medium text-ink">{formatDateVN(item.date)}</div>
                      <div className="text-[12px] text-ink-muted">
                        {formatTimeSlot(item.timeSlot)}
                      </div>
                    </td>
                    <td className="text-ink">{item.specialty.name}</td>
                    <td className="font-medium text-ink">
                      {item.doctor.title} {item.doctor.fullName}
                    </td>
                    <td className="font-semibold text-ink tabular-nums">{item.patientCode}</td>
                    <td className="font-semibold text-ink tabular-nums">{formatVND(item.price)}</td>
                    <td>
                      <span
                        className="doc-pill"
                        data-tone={item.status === 'CANCELLED' ? 'HAS' : item.status}
                      >
                        {APPT_STATUS_LABELS[item.status]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <AdminPagination
            page={query.data.page}
            pageSize={query.data.pageSize}
            total={query.data.total}
            onChange={setPage}
          />
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   A6 · Theo dõi giao dịch thanh toán & hoàn tiền (/admin/thanh-toan) — Chỉ xem
   ============================================================================ */
export function AdminPaymentsPage() {
  const today = todayVN();
  const [status, setStatus] = useState<'ALL' | PaymentStatus>('ALL');
  const [period, setPeriod] = useState<'WEEK' | 'MONTH' | 'ALL' | 'CUSTOM'>('MONTH');
  const [fromDate, setFromDate] = useState(dayjs(today).startOf('month').format('YYYY-MM-DD'));
  const [toDate, setToDate] = useState(today);
  const [specialtyId, setSpecialtyId] = useState('');
  const [qDraft, setQDraft] = useState('');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('code');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQ(qDraft.trim());
      setPage(1);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [qDraft]);

  const specialtiesQ = useQuery({
    queryKey: ['admin', 'specialties', 'payments-filter'],
    queryFn: ({ signal }) =>
      api.get<AdminSpecialtiesResponse>('/api/admin/specialties', { signal }),
  });

  const query = useQuery({
    queryKey: [
      'admin',
      'payments',
      status,
      period,
      fromDate,
      toDate,
      specialtyId,
      q,
      sort,
      order,
      page,
    ],
    queryFn: ({ signal }) => {
      const qs = new URLSearchParams({ status, period, sort, order, page: String(page) });
      if (period === 'CUSTOM') {
        qs.set('from', fromDate);
        qs.set('to', toDate);
      }
      if (specialtyId) qs.set('specialtyId', specialtyId);
      if (q) qs.set('q', q);
      return api.get<AdminPaymentsResponse>(`/api/admin/payments?${qs}`, { signal });
    },
  });

  function toggleSort(col: string) {
    if (sort === col) {
      setOrder((o) => (o === 'asc' ? 'desc' : 'asc'));
    } else {
      setSort(col);
      setOrder('desc');
    }
    setPage(1);
  }

  const s = query.data?.summary;

  return (
    <div className="doc-page">
      <div className="doc-head">
        <div>
          <h1 className="doc-head__title">Giao dịch thanh toán &amp; hoàn tiền</h1>
          <p className="doc-head__sub">
            Đối soát doanh thu thực nhận sau hoàn tiền và theo dõi giao dịch theo từng chuyên khoa.
          </p>
        </div>
        <span className="doc-pill" data-tone="ARRIVED">
          <ShieldCheck size={13} aria-hidden="true" />
          Chế độ chỉ xem
        </span>
      </div>

      <div className="adm-kpi-strip">
        <div className="doc-kpi-card">
          <div>
            <span className="doc-kpi-card__label">Tổng thu thực nhận</span>
            <strong className="doc-kpi-card__value text-[22px]">
              {s ? formatVND(s.netRevenue) : '0 đ'}
            </strong>
            {s && (
              <div className="adm-kpi-sub">
                <TrendChip value={s.netRevenueChange} />
                <span>Đã trừ hoàn tiền</span>
              </div>
            )}
          </div>
          <span className="doc-kpi-card__icon">
            <Wallet size={19} aria-hidden="true" />
          </span>
        </div>

        <div className="doc-kpi-card">
          <div>
            <span className="doc-kpi-card__label">Giao dịch thành công</span>
            <strong className="doc-kpi-card__value">{s?.paidCount ?? 0}</strong>
            <div className="adm-kpi-sub">Tỷ lệ {formatDecimalVN(s?.paidRate ?? 0)}%</div>
          </div>
          <span className="doc-kpi-card__icon">
            <CreditCard size={19} aria-hidden="true" />
          </span>
        </div>

        <div className="doc-kpi-card">
          <div>
            <span className="doc-kpi-card__label">Đã hủy · Hoàn tiền</span>
            <strong className="doc-kpi-card__value">{s?.refundedCount ?? 0}</strong>
            <div className="adm-kpi-sub">Tỷ lệ {formatDecimalVN(s?.refundedRate ?? 0)}%</div>
          </div>
          <span className="doc-kpi-card__icon">
            <RotateCcw size={19} aria-hidden="true" />
          </span>
        </div>

        <div className="doc-kpi-card">
          <div>
            <span className="doc-kpi-card__label">Số tiền đã hoàn</span>
            <strong className="doc-kpi-card__value text-[22px]">
              {s ? formatVND(s.refundedAmount) : '0 đ'}
            </strong>
            <div className="adm-kpi-sub">{s?.refundedCount ?? 0} phiếu hủy hợp lệ</div>
          </div>
          <span className="doc-kpi-card__icon">
            <ReceiptText size={19} aria-hidden="true" />
          </span>
        </div>
      </div>

      <div className="doc-toolbar">
        <div className="doc-toolbar__group">
          <div className="doc-search-wrap">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              className="doc-input"
              placeholder="Tìm GD-…, LK-… hoặc mã BN…"
              aria-label="Tìm mã giao dịch hoặc mã phiếu"
              value={qDraft}
              onChange={(e) => setQDraft(e.target.value)}
            />
          </div>

          <div className="w-[155px]">
            <BookingSelect
              size="compact"
              ariaLabel="Kỳ giao dịch"
              value={period}
              options={[
                { value: 'WEEK', label: 'Tuần này' },
                { value: 'MONTH', label: 'Tháng này' },
                { value: 'ALL', label: 'Tất cả thời gian' },
                { value: 'CUSTOM', label: 'Tùy chọn ngày' },
              ]}
              onChange={(v) => {
                setPeriod(v as 'WEEK' | 'MONTH' | 'ALL' | 'CUSTOM');
                setPage(1);
              }}
            />
          </div>

          {period === 'CUSTOM' && (
            <>
              <div className="w-[180px]">
                <BookingDatePicker
                  value={fromDate}
                  enableYearMonthSelect
                  ariaLabel="Từ ngày"
                  onChange={(d) => {
                    setFromDate(d);
                    if (d > toDate) setToDate(d);
                    setPage(1);
                  }}
                />
              </div>
              <div className="w-[180px]">
                <BookingDatePicker
                  value={toDate}
                  minDate={fromDate}
                  enableYearMonthSelect
                  ariaLabel="Đến ngày"
                  onChange={(d) => {
                    setToDate(d);
                    setPage(1);
                  }}
                />
              </div>
            </>
          )}

          <div className="w-[175px]">
            <BookingSelect
              size="compact"
              ariaLabel="Lọc chuyên khoa"
              value={specialtyId}
              options={[
                { value: '', label: 'Tất cả chuyên khoa' },
                ...(specialtiesQ.data?.items ?? []).map((sp) => ({
                  value: String(sp.id),
                  label: sp.name,
                })),
              ]}
              onChange={(v) => {
                setSpecialtyId(v);
                setPage(1);
              }}
            />
          </div>
        </div>

        <div className="doc-tabs" role="group" aria-label="Lọc trạng thái giao dịch">
          {(
            [
              ['ALL', 'Tất cả'],
              ['PAID', 'Đã thanh toán'],
              ['REFUNDED', 'Đã hủy · Hoàn tiền'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={status === key}
              onClick={() => {
                setStatus(key);
                setPage(1);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {!query.data ? (
        <BookingMessage
          loading={query.isPending}
          error={query.error}
          onRetry={() => void query.refetch()}
        />
      ) : query.data.items.length === 0 ? (
        <div className="doc-card">
          <div className="doc-card__body py-10 text-center text-[14px] text-ink-secondary">
            Không có giao dịch nào khớp bộ lọc hiện tại.
          </div>
        </div>
      ) : (
        <div className="doc-card">
          <div className="doc-table-wrap">
            <table className="doc-table">
              <thead>
                <tr>
                  {[
                    ['code', 'Mã giao dịch'],
                    ['paidAt', 'Thời gian'],
                    ['appointmentCode', 'Mã phiếu'],
                    ['specialty', 'Chuyên khoa'],
                    ['patientCode', 'Mã BN'],
                    ['amount', 'Số tiền'],
                    ['status', 'Trạng thái'],
                  ].map(([col, label]) => (
                    <th key={col}>
                      <button
                        type="button"
                        className="adm-sort-btn"
                        onClick={() => toggleSort(col)}
                      >
                        {label}
                        <ArrowUpDown size={12} className="opacity-65" aria-hidden="true" />
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {query.data.items.map((item) => (
                  <tr key={item.id}>
                    <td className="font-semibold text-brand-ink tabular-nums">{item.code}</td>
                    <td className="text-ink-secondary tabular-nums">
                      {formatIssuedDate(item.paidAt)}
                    </td>
                    <td className="font-medium text-ink tabular-nums">{item.appointmentCode}</td>
                    <td className="text-ink">{item.specialty.name}</td>
                    <td className="font-semibold text-ink tabular-nums">{item.patientCode}</td>
                    <td className="tabular-nums">
                      <div className="font-semibold text-ink">{formatVND(item.amount)}</div>
                      {item.isOldPrice && (
                        <span className="mt-0.5 inline-block rounded bg-warning-bg px-1.5 py-0.5 text-[11px] font-semibold text-warning-text">
                          Áp dụng giá cũ
                        </span>
                      )}
                    </td>
                    <td>
                      <span
                        className="doc-pill"
                        data-tone={item.status === 'PAID' ? 'COMPLETED' : 'HAS'}
                      >
                        {item.status === 'PAID' ? 'Đã thanh toán' : 'Đã hủy · Hoàn tiền'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <AdminPagination
            page={query.data.page}
            pageSize={query.data.pageSize}
            total={query.data.total}
            onChange={setPage}
          />
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   A7 + MR10 · Giám sát nhật ký hoạt động (/admin/nhat-ky) — Chỉ metadata
   ============================================================================ */
export function AdminAuditLogsPage() {
  const today = todayVN();
  const [group, setGroup] = useState<'ALL' | AdminAuditGroup>('ALL');
  const [period, setPeriod] = useState<'TODAY' | 'LAST_7_DAYS' | 'ALL' | 'CUSTOM'>('LAST_7_DAYS');
  const [fromDate, setFromDate] = useState(dayjs(today).subtract(7, 'day').format('YYYY-MM-DD'));
  const [toDate, setToDate] = useState(today);
  const [actorUserId, setActorUserId] = useState('');
  const [page, setPage] = useState(1);

  const actorsQ = useQuery({
    queryKey: ['admin', 'audit-logs', 'actors'],
    queryFn: ({ signal }) => api.get<AdminAuditActor[]>('/api/admin/audit-logs/actors', { signal }),
  });

  const query = useQuery({
    queryKey: ['admin', 'audit-logs', group, period, fromDate, toDate, actorUserId, page],
    queryFn: ({ signal }) => {
      const qs = new URLSearchParams({ group, period, page: String(page) });
      if (period === 'CUSTOM') {
        qs.set('from', fromDate);
        qs.set('to', toDate);
      }
      if (actorUserId) qs.set('actorUserId', actorUserId);
      return api.get<AdminAuditLogsResponse>(`/api/admin/audit-logs?${qs}`, { signal });
    },
  });

  function resetFilters() {
    setGroup('ALL');
    setPeriod('LAST_7_DAYS');
    setActorUserId('');
    setPage(1);
  }

  return (
    <div className="doc-page">
      <div className="doc-head">
        <div>
          <h1 className="doc-head__title">Nhật ký hoạt động &amp; phiên bản hồ sơ</h1>
          <p className="doc-head__sub">
            Theo dõi lịch sử đăng nhập, khóa tài khoản, cập nhật danh mục và phiên bản hồ sơ.
          </p>
        </div>
        <span className="doc-pill" data-tone="ARRIVED">
          <Activity size={13} aria-hidden="true" />
          Nhật ký hệ thống
        </span>
      </div>

      <div className="doc-toolbar">
        <div className="doc-tabs" role="group" aria-label="Lọc nhóm hành động">
          {(
            [
              ['ALL', 'Tất cả'],
              ['ACCOUNT', 'Tài khoản'],
              ['RECORD', 'Hồ sơ & Hiệu chỉnh'],
              ['CATALOG', 'Danh mục'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={group === key}
              onClick={() => {
                setGroup(key);
                setPage(1);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="doc-toolbar__group">
          <div className="w-[155px]">
            <BookingSelect
              size="compact"
              ariaLabel="Kỳ nhật ký"
              value={period}
              options={[
                { value: 'TODAY', label: 'Hôm nay' },
                { value: 'LAST_7_DAYS', label: '7 ngày qua' },
                { value: 'ALL', label: 'Tất cả thời gian' },
                { value: 'CUSTOM', label: 'Tùy chọn ngày' },
              ]}
              onChange={(v) => {
                setPeriod(v as 'TODAY' | 'LAST_7_DAYS' | 'ALL' | 'CUSTOM');
                setPage(1);
              }}
            />
          </div>

          {period === 'CUSTOM' && (
            <>
              <div className="w-[180px]">
                <BookingDatePicker
                  value={fromDate}
                  enableYearMonthSelect
                  ariaLabel="Từ ngày"
                  onChange={(d) => {
                    setFromDate(d);
                    if (d > toDate) setToDate(d);
                    setPage(1);
                  }}
                />
              </div>
              <div className="w-[180px]">
                <BookingDatePicker
                  value={toDate}
                  minDate={fromDate}
                  enableYearMonthSelect
                  ariaLabel="Đến ngày"
                  onChange={(d) => {
                    setToDate(d);
                    setPage(1);
                  }}
                />
              </div>
            </>
          )}

          <div className="w-[210px]">
            <BookingSelect
              size="compact"
              align="right"
              ariaLabel="Người thực hiện"
              value={actorUserId}
              options={[
                { value: '', label: 'Mọi người thực hiện' },
                ...(actorsQ.data ?? []).map((a) => ({
                  value: String(a.userId),
                  label: a.name,
                })),
              ]}
              onChange={(v) => {
                setActorUserId(v);
                setPage(1);
              }}
            />
          </div>
        </div>
      </div>

      {!query.data ? (
        <BookingMessage
          loading={query.isPending}
          error={query.error}
          onRetry={() => void query.refetch()}
        />
      ) : query.data.items.length === 0 ? (
        <div className="doc-card">
          <div className="doc-card__body grid justify-items-center gap-3 py-12 text-center">
            <h2 className="m-0 text-[17px] font-semibold text-ink">
              Không có hoạt động nào trong khoảng này
            </h2>
            <p className="m-0 text-[13.5px] text-ink-secondary">
              {period === 'CUSTOM'
                ? `Đang lọc từ ${formatDateVN(fromDate)} đến ${formatDateVN(toDate)}.`
                : 'Thử mở rộng khoảng thời gian hoặc đổi nhóm hành động.'}
            </p>
            <button type="button" className="doc-btn doc-btn--soft" onClick={resetFilters}>
              Đặt lại bộ lọc
            </button>
          </div>
        </div>
      ) : (
        <div className="doc-card">
          <div className="doc-table-wrap">
            <table className="doc-table">
              <thead>
                <tr>
                  <th>Thời gian</th>
                  <th>Người thực hiện</th>
                  <th>Hành động</th>
                  <th>Đối tượng</th>
                </tr>
              </thead>
              <tbody>
                {query.data.items.map((log) => (
                  <tr key={log.id}>
                    <td className="text-ink-secondary tabular-nums">
                      {formatIssuedDate(log.createdAt)}
                    </td>
                    <td>
                      <div className="font-semibold text-ink">{log.actor.name}</div>
                      <div className="text-[12px] text-ink-muted">{log.actor.subtitle}</div>
                    </td>
                    <td>
                      <span
                        className="doc-pill"
                        data-tone={
                          log.action === 'LOCK_ACCOUNT' || log.action === 'REJECT_AMENDMENT'
                            ? 'HAS'
                            : log.action === 'UNLOCK_ACCOUNT' ||
                                log.action === 'COMPLETE_RECORD' ||
                                log.action === 'PUBLISH_VERSION' ||
                                log.action === 'APPROVE_AMENDMENT'
                              ? 'COMPLETED'
                              : log.action === 'UPDATE_CATALOG' || log.action === 'UPDATE_ARTICLE'
                                ? 'NO_SHOW'
                                : 'ARRIVED'
                        }
                      >
                        {AUDIT_ACTION_LABELS[log.action]}
                      </span>
                    </td>
                    <td className="font-medium text-ink">{log.targetLabel}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <AdminPagination
            page={query.data.page}
            pageSize={query.data.pageSize}
            total={query.data.total}
            onChange={setPage}
          />
        </div>
      )}
    </div>
  );
}
