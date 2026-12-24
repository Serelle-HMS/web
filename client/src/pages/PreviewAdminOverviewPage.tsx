import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  ArrowRight,
  CalendarClock,
  Info,
  Stethoscope,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type {
  AdminAgeGroupStat,
  AdminAppointmentsResponse,
  AdminAuditLogsResponse,
  AdminPatientsByWeekItem,
  AdminSpecialtyVisitStat,
  AdminSpecialtiesResponse,
  AdminStatsCapacity,
  AdminStatsPatients,
  AdminStatsReturnRate,
  AdminUpcomingItem,
  AdminVisitsByMonth,
} from '../api/previewTypes';
import {
  AgeGroupsStackedBar,
  DualLineChart,
  formatDecimalVN,
  SemiGaugeChart,
  SpecialtyHorizontalBars,
  TrendChip,
} from '../components/PreviewAdminCharts';
import { BookingSelect } from '../components/BookingSelect';
import { AUDIT_ACTION_LABELS } from '../lib/previewAdminLabels';
import { dayjs, formatDateVN, formatIssuedDate, todayVN } from '../lib/time';
import './PreviewAdminPortal.css';
import './DoctorPortal.css';

function greetingByHour(): string {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      hour12: false,
      timeZone: 'Asia/Ho_Chi_Minh',
    }).format(new Date()),
  );
  if (hour < 12) return 'Chào buổi sáng';
  if (hour < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

export function AdminOverviewPage() {
  const today = todayVN();
  const currentYear = dayjs(today).year();
  const currentMonthNum = dayjs(today).month() + 1;

  const [capacityPeriod, setCapacityPeriod] = useState<'WEEK' | 'MONTH'>('WEEK');
  const [patientsPeriod, setPatientsPeriod] = useState<'LAST_7_DAYS' | 'LAST_30_DAYS'>(
    'LAST_7_DAYS',
  );
  const [returnPeriod, setReturnPeriod] = useState<'LAST_7_DAYS' | 'LAST_30_DAYS'>('LAST_30_DAYS');
  const [visitsYear, setVisitsYear] = useState<string>(String(currentYear));
  const [specialtyPeriod, setSpecialtyPeriod] = useState<'LAST_7_DAYS' | 'LAST_30_DAYS'>(
    'LAST_7_DAYS',
  );
  const [upcomingPeriod, setUpcomingPeriod] = useState<'WEEK' | 'NEXT_WEEK'>('WEEK');
  const [weeksRange, setWeeksRange] = useState<'6' | '12'>('6');
  const [showPatientInfo, setShowPatientInfo] = useState(false);

  const capacityQ = useQuery({
    queryKey: ['admin', 'stats', 'capacity', capacityPeriod],
    queryFn: ({ signal }) =>
      api.get<AdminStatsCapacity>(`/api/admin/stats/capacity?period=${capacityPeriod}`, { signal }),
  });

  const patientsQ = useQuery({
    queryKey: ['admin', 'stats', 'patients', patientsPeriod],
    queryFn: ({ signal }) =>
      api.get<AdminStatsPatients>(`/api/admin/stats/patients?period=${patientsPeriod}`, { signal }),
  });

  const returnQ = useQuery({
    queryKey: ['admin', 'stats', 'return-rate', returnPeriod],
    queryFn: ({ signal }) =>
      api.get<AdminStatsReturnRate>(`/api/admin/stats/return-rate?period=${returnPeriod}`, {
        signal,
      }),
  });

  const visitsMonthQ = useQuery({
    queryKey: ['admin', 'stats', 'visits-by-month', visitsYear],
    queryFn: ({ signal }) =>
      api.get<AdminVisitsByMonth>(`/api/admin/stats/visits-by-month?year=${visitsYear}`, {
        signal,
      }),
  });

  const visitsSpecQ = useQuery({
    queryKey: ['admin', 'stats', 'visits-by-specialty', specialtyPeriod],
    queryFn: ({ signal }) =>
      api.get<AdminSpecialtyVisitStat[]>(
        `/api/admin/stats/visits-by-specialty?period=${specialtyPeriod}`,
        { signal },
      ),
  });

  const upcomingQ = useQuery({
    queryKey: ['admin', 'stats', 'upcoming', upcomingPeriod],
    queryFn: ({ signal }) =>
      api.get<AdminUpcomingItem[]>(`/api/admin/stats/upcoming?period=${upcomingPeriod}`, {
        signal,
      }),
  });

  const weeklyQ = useQuery({
    queryKey: ['admin', 'stats', 'patients-by-week', weeksRange],
    queryFn: ({ signal }) =>
      api.get<AdminPatientsByWeekItem[]>(`/api/admin/stats/patients-by-week?weeks=${weeksRange}`, {
        signal,
      }),
  });

  const ageQ = useQuery({
    queryKey: ['admin', 'stats', 'age-groups'],
    queryFn: ({ signal }) =>
      api.get<AdminAgeGroupStat[]>('/api/admin/stats/age-groups', { signal }),
  });

  const specialtiesQ = useQuery({
    queryKey: ['admin', 'specialties', 'ALL'],
    queryFn: ({ signal }) =>
      api.get<AdminSpecialtiesResponse>('/api/admin/specialties?accepting=ALL', { signal }),
  });

  const todayApptsQ = useQuery({
    queryKey: ['admin', 'appointments', 'overview-today', today],
    queryFn: ({ signal }) =>
      api.get<AdminAppointmentsResponse>(
        `/api/admin/appointments?period=CUSTOM&from=${today}&to=${today}&page=1`,
        { signal },
      ),
  });

  const auditQ = useQuery({
    queryKey: ['admin', 'audit-logs', 'overview-recent'],
    queryFn: ({ signal }) =>
      api.get<AdminAuditLogsResponse>('/api/admin/audit-logs?period=ALL&page=1', { signal }),
  });

  const monthlyPoints = (visitsMonthQ.data?.months ?? []).map((m) => ({
    label: `T${m.month}`,
    primary: m.completed,
    secondary: m.cancelled,
    highlight: Number(visitsYear) === currentYear && m.month === currentMonthNum,
  }));

  const weeklyPoints = (weeklyQ.data ?? []).map((w) => ({
    label: dayjs(w.weekStart).format('DD/MM'),
    primary: w.newVisits,
    secondary: w.returnVisits,
  }));

  const cap = capacityQ.data;
  const specSummary = specialtiesQ.data?.summary;

  return (
    <div className="doc-page">
      <div className="doc-head">
        <div>
          <h1 className="doc-head__title">{greetingByHour()}, Quản trị viên</h1>
          <p className="doc-head__sub">
            Theo dõi sức chứa lịch khám, tình trạng tiếp nhận chuyên khoa và hoạt động phòng khám.
          </p>
        </div>
        <div className="doc-head__right">
          <span className="doc-head__date">{formatDateVN(today)}</span>
          <span className="doc-head__hint">Cập nhật hôm nay</span>
        </div>
      </div>

      {/* Hàng 1: 3 thẻ vận hành cốt lõi (A1 ô 1, 2, 3) */}
      <div className="adm-overview-grid">
        {/* (1) Sức chứa phòng khám */}
        <section className="doc-card adm-span-4" aria-label="Sức chứa phòng khám">
          <div className="doc-card__head">
            <div>
              <h2 className="doc-card__title">Sức chứa lịch khám</h2>
              <p className="doc-card__sub tabular-nums">
                {cap
                  ? `${dayjs(cap.from).format('DD/MM')}–${dayjs(cap.to).format('DD/MM')} · ${cap.acceptingDoctors} BS nhận`
                  : 'Đang tải kỳ thống kê'}
              </p>
            </div>
            <div className="w-[108px]">
              <BookingSelect
                size="xs"
                align="right"
                ariaLabel="Kỳ sức chứa"
                value={capacityPeriod}
                options={[
                  { value: 'WEEK', label: 'Tuần này' },
                  { value: 'MONTH', label: 'Tháng này' },
                ]}
                onChange={(v) => setCapacityPeriod(v as 'WEEK' | 'MONTH')}
              />
            </div>
          </div>
          <div className="doc-card__body flex flex-col justify-between gap-4">
            {cap ? (
              <>
                <div className="grid gap-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <strong className="text-[34px] font-semibold leading-none tracking-[-0.02em] text-brand-ink tabular-nums">
                      {formatDecimalVN(cap.rate)}%
                    </strong>
                    <TrendChip value={cap.bookedChange} />
                  </div>
                  <div className="doc-cap-bar h-2">
                    <div
                      className="doc-cap-bar__fill"
                      style={{ width: `${Math.min(100, cap.rate)}%` }}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 rounded-[10px] border border-[#e3eef1] bg-[#f8fbfc] px-3.5 py-2.5">
                  <div>
                    <span className="block text-[11.5px] font-normal text-ink-muted">Đã đặt</span>
                    <strong className="mt-0.5 block text-[17px] font-semibold text-ink tabular-nums">
                      {cap.booked.toLocaleString('vi-VN')}
                    </strong>
                  </div>
                  <div>
                    <span className="block text-[11.5px] font-normal text-ink-muted">Sức chứa</span>
                    <strong className="mt-0.5 block text-[17px] font-semibold text-ink tabular-nums">
                      {cap.capacity.toLocaleString('vi-VN')}
                    </strong>
                  </div>
                </div>
              </>
            ) : capacityQ.isError ? (
              <div className="grid gap-2 text-[13px] text-danger-text">
                <span>Không tải được sức chứa phòng khám.</span>
                <button
                  type="button"
                  className="doc-btn w-fit"
                  onClick={() => void capacityQ.refetch()}
                >
                  Thử lại
                </button>
              </div>
            ) : (
              <p className="m-0 text-[13px] text-ink-secondary">Đang tải…</p>
            )}
          </div>
        </section>

        {/* (2) Tổng số hồ sơ bệnh nhân */}
        <section className="doc-card adm-span-4" aria-label="Tổng số hồ sơ bệnh nhân">
          <div className="doc-card__head">
            <div>
              <div className="flex items-center gap-1">
                <h2 className="doc-card__title">Tổng hồ sơ bệnh nhân</h2>
                <button
                  type="button"
                  className="cursor-pointer rounded-full p-0.5 text-ink-muted hover:bg-brand-wash hover:text-brand-ink"
                  aria-label="Giải thích cách tính"
                  aria-expanded={showPatientInfo}
                  onClick={() => setShowPatientInfo((prev) => !prev)}
                >
                  <Info size={14} aria-hidden="true" />
                </button>
              </div>
              <p className="doc-card__sub">Đã khai báo hành chính</p>
            </div>
            <div className="w-[100px]">
              <BookingSelect
                size="xs"
                align="right"
                ariaLabel="Kỳ hồ sơ bệnh nhân"
                value={patientsPeriod}
                options={[
                  { value: 'LAST_7_DAYS', label: '7 ngày' },
                  { value: 'LAST_30_DAYS', label: '30 ngày' },
                ]}
                onChange={(v) => setPatientsPeriod(v as 'LAST_7_DAYS' | 'LAST_30_DAYS')}
              />
            </div>
          </div>
          <div className="doc-card__body flex flex-col justify-between gap-4">
            {showPatientInfo && (
              <p className="m-0 rounded-lg border border-[#d6e6ea] bg-[#f6fbfc] px-3 py-2 text-[12px] text-brand-ink">
                Tổng hồ sơ bệnh nhân đã khai báo thông tin hành chính tính đến hôm nay và hồ sơ mới
                trong kỳ.
              </p>
            )}
            {patientsQ.data ? (
              <>
                <div className="flex items-baseline justify-between gap-2">
                  <strong className="text-[34px] font-semibold leading-none tracking-[-0.02em] text-brand-ink tabular-nums">
                    {patientsQ.data.totalProfiles.toLocaleString('vi-VN')}
                  </strong>
                  <span className="doc-pill" data-tone="COMPLETED">
                    +{patientsQ.data.newProfiles} hồ sơ mới
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-[10px] border border-[#e3eef1] bg-[#f8fbfc] px-3.5 py-3">
                  <div className="min-w-0">
                    <span className="block text-[11.5px] font-normal text-ink-muted">
                      Tài khoản bệnh nhân
                    </span>
                    <span className="mt-0.5 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink">
                      <Users size={14} className="text-brand-ink shrink-0" aria-hidden="true" />
                      Tra cứu &amp; khóa
                    </span>
                  </div>
                  <Link
                    to="/admin/benh-nhan"
                    className="doc-link shrink-0 whitespace-nowrap text-[12.5px]"
                  >
                    Danh sách <ArrowRight size={13} aria-hidden="true" />
                  </Link>
                </div>
              </>
            ) : patientsQ.isError ? (
              <div className="grid gap-2 text-[13px] text-danger-text">
                <span>Không tải được số liệu hồ sơ.</span>
                <button
                  type="button"
                  className="doc-btn w-fit"
                  onClick={() => void patientsQ.refetch()}
                >
                  Thử lại
                </button>
              </div>
            ) : (
              <p className="m-0 text-[13px] text-ink-secondary">Đang tải…</p>
            )}
          </div>
        </section>

        {/* (3) Tỷ lệ tái khám */}
        <section className="doc-card adm-span-4" aria-label="Tỷ lệ tái khám">
          <div className="doc-card__head">
            <div>
              <h2 className="doc-card__title">Tỷ lệ tái khám</h2>
              <p className="doc-card__sub">Khám lại cùng chuyên khoa</p>
            </div>
            <div className="w-[116px]">
              <BookingSelect
                size="xs"
                align="right"
                ariaLabel="Kỳ tỷ lệ tái khám"
                value={returnPeriod}
                options={[
                  { value: 'LAST_7_DAYS', label: '7 ngày qua' },
                  { value: 'LAST_30_DAYS', label: '30 ngày qua' },
                ]}
                onChange={(v) => setReturnPeriod(v as 'LAST_7_DAYS' | 'LAST_30_DAYS')}
              />
            </div>
          </div>
          <div className="doc-card__body flex flex-col justify-between gap-3">
            {returnQ.data ? (
              <>
                <div className="my-auto flex justify-center">
                  <SemiGaugeChart
                    rate={returnQ.data.rate}
                    label={`Tỷ lệ tái khám ${formatDecimalVN(returnQ.data.rate)}%`}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 rounded-[10px] border border-[#e3eef1] bg-[#f8fbfc] px-3.5 py-2.5 text-[12px] text-ink-secondary tabular-nums">
                  <span>
                    <strong className="font-semibold text-ink">
                      {returnQ.data.returnVisits.toLocaleString('vi-VN')}
                    </strong>{' '}
                    / {returnQ.data.totalVisits.toLocaleString('vi-VN')} lượt tái khám
                  </span>
                  <span className="text-[11px] text-ink-muted">
                    {formatIssuedDate(returnQ.data.updatedAt)}
                  </span>
                </div>
              </>
            ) : returnQ.isError ? (
              <div className="grid gap-2 text-[13px] text-danger-text">
                <span>Không tải được tỷ lệ tái khám.</span>
                <button
                  type="button"
                  className="doc-btn w-fit"
                  onClick={() => void returnQ.refetch()}
                >
                  Thử lại
                </button>
              </div>
            ) : (
              <p className="m-0 text-[13px] text-ink-secondary">Đang tải…</p>
            )}
          </div>
        </section>

        {/* Lịch khám hôm nay + Bác sĩ đang nhận khám */}
        <section className="doc-card adm-span-8" aria-label="Lịch khám hôm nay">
          <div className="doc-card__head">
            <div>
              <h2 className="doc-card__title">Lịch khám ngày {dayjs(today).format('DD/MM')}</h2>
              {todayApptsQ.data && (
                <p className="doc-card__sub tabular-nums">
                  <strong className="text-ink">{todayApptsQ.data.summary.total} phiếu</strong> đã
                  thanh toán trong ngày
                </p>
              )}
            </div>
            <Link to="/admin/lich-dat-kham" className="doc-link text-[13px]">
              Xem lịch khám <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          {todayApptsQ.data ? (
            todayApptsQ.data.items.length === 0 ? (
              <div className="doc-card__body text-[13.5px] text-ink-secondary">
                Hôm nay chưa có phiếu đặt khám nào.
              </div>
            ) : (
              <div className="doc-table-wrap">
                <table className="doc-table">
                  <thead>
                    <tr>
                      <th>Giờ khám</th>
                      <th>Mã BN</th>
                      <th>Bác sĩ / Khoa</th>
                      <th>Thanh toán</th>
                      <th>Khám</th>
                    </tr>
                  </thead>
                  <tbody>
                    {todayApptsQ.data.items.slice(0, 6).map((item) => (
                      <tr key={item.id}>
                        <td className="font-medium text-ink tabular-nums">{item.timeSlot}</td>
                        <td className="font-semibold text-brand-ink tabular-nums">
                          {item.patientCode}
                        </td>
                        <td>
                          <div className="font-semibold text-ink">
                            {item.doctor.title} {item.doctor.fullName}
                          </div>
                          <div className="text-[12px] text-ink-muted">{item.specialty.name}</div>
                        </td>
                        <td>
                          <span
                            className="doc-pill"
                            data-tone={item.paymentStatus === 'REFUNDED' ? 'MUTED' : 'COMPLETED'}
                          >
                            {item.paymentStatus === 'REFUNDED' ? 'Đã hoàn tiền' : 'Đã thanh toán'}
                          </span>
                        </td>
                        <td>
                          <span
                            className="doc-pill"
                            data-tone={item.status === 'CANCELLED' ? 'HAS' : item.status}
                          >
                            {item.status === 'WAITING'
                              ? 'Chờ khám'
                              : item.status === 'ARRIVED'
                                ? 'Đã đến'
                                : item.status === 'IN_PROGRESS'
                                  ? 'Đang khám'
                                  : item.status === 'COMPLETED'
                                    ? 'Hoàn tất'
                                    : item.status === 'NO_SHOW'
                                      ? 'Vắng mặt'
                                      : 'Đã hủy'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : (
            <div className="doc-card__body text-[13px] text-ink-secondary">Đang tải…</div>
          )}
        </section>

        <section className="doc-card adm-span-4" aria-label="Bác sĩ nhận khám theo chuyên khoa">
          <div className="doc-card__head">
            <div>
              <h2 className="doc-card__title">Bác sĩ nhận khám</h2>
              <p className="doc-card__sub">Đội ngũ đang tiếp nhận</p>
            </div>
            <Stethoscope size={17} className="text-brand-ink mt-0.5" aria-hidden="true" />
          </div>
          <div className="doc-card__body flex flex-col justify-between gap-4">
            <div className="grid gap-4">
              {specSummary && (
                <div className="flex items-baseline gap-3">
                  <strong className="text-[32px] font-semibold leading-none tracking-[-0.02em] text-brand-ink tabular-nums">
                    {specSummary.acceptingDoctors}/{specSummary.totalDoctors}
                  </strong>
                  <span className="text-[12.5px] text-ink-secondary tabular-nums">
                    Đang nhận · {specSummary.totalDoctors - specSummary.acceptingDoctors} tạm ngưng
                  </span>
                </div>
              )}
              <div className="grid gap-3">
                {(specialtiesQ.data?.items ?? []).map((spec) => {
                  const acceptingCount = spec.acceptingDoctorCount ?? spec.doctorCount;
                  const pct =
                    spec.doctorCount > 0
                      ? Math.round((acceptingCount / spec.doctorCount) * 100)
                      : 0;
                  return (
                    <div
                      key={spec.id}
                      className="grid grid-cols-[1fr_76px_44px] items-center gap-2.5 text-[13px] tabular-nums"
                    >
                      <span className="truncate font-medium text-ink">
                        {spec.name}
                        {!spec.isActive && (
                          <span className="ml-1 text-[11px] font-medium text-danger-text">
                            (Ngưng)
                          </span>
                        )}
                      </span>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e6eff1]">
                        <div
                          className="h-full rounded-full bg-[#007889]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-right text-[12.5px] font-medium text-brand-ink">
                        {acceptingCount}/{spec.doctorCount}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-[#ebf2f4] pt-3">
              <Link to="/admin/chuyen-khoa" className="doc-link text-[12.5px]">
                Quản lý chuyên khoa <ArrowRight size={13} aria-hidden="true" />
              </Link>
              <Link to="/admin/bac-si" className="doc-link text-[12.5px]">
                Bác sĩ <ArrowRight size={13} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* (4) Lượt khám theo tháng + (5) Lượt khám theo chuyên khoa */}
        <section className="doc-card adm-span-7" aria-label="Lượt khám theo tháng">
          <div className="doc-card__head">
            <div>
              <h2 className="doc-card__title">Lượt khám theo tháng</h2>
              {visitsMonthQ.data && (
                <div className="mt-1 flex flex-wrap items-center gap-3 text-[12.5px] text-ink-secondary tabular-nums">
                  <span>
                    Đã khám:{' '}
                    <strong className="text-ink">
                      {visitsMonthQ.data.totalCompleted.toLocaleString('vi-VN')}
                    </strong>{' '}
                    <TrendChip value={visitsMonthQ.data.completedChange} />
                  </span>
                  <span>
                    Đã hủy:{' '}
                    <strong className="text-ink">
                      {visitsMonthQ.data.totalCancelled.toLocaleString('vi-VN')}
                    </strong>
                  </span>
                </div>
              )}
            </div>
            <div className="w-[122px]">
              <BookingSelect
                size="xs"
                align="right"
                ariaLabel="Năm thống kê"
                value={visitsYear}
                options={[
                  { value: String(currentYear), label: 'Năm nay' },
                  { value: String(currentYear - 1), label: 'Năm trước' },
                ]}
                onChange={setVisitsYear}
              />
            </div>
          </div>
          <div className="doc-card__body">
            {visitsMonthQ.data ? (
              <DualLineChart
                points={monthlyPoints}
                primaryLabel="Đã khám"
                secondaryLabel="Đã hủy"
              />
            ) : (
              <p className="m-0 text-[13px] text-ink-secondary">Đang tải biểu đồ…</p>
            )}
          </div>
        </section>

        <section className="doc-card adm-span-5" aria-label="Lượt khám theo chuyên khoa">
          <div className="doc-card__head">
            <div>
              <h2 className="doc-card__title">Lượt khám theo chuyên khoa</h2>
              <p className="doc-card__sub">Đặt khám &amp; hoàn tất theo 6 chuyên khoa</p>
            </div>
            <div className="w-[116px]">
              <BookingSelect
                size="xs"
                align="right"
                ariaLabel="Kỳ lượt khám chuyên khoa"
                value={specialtyPeriod}
                options={[
                  { value: 'LAST_7_DAYS', label: '7 ngày qua' },
                  { value: 'LAST_30_DAYS', label: '30 ngày qua' },
                ]}
                onChange={(v) => setSpecialtyPeriod(v as 'LAST_7_DAYS' | 'LAST_30_DAYS')}
              />
            </div>
          </div>
          <div className="doc-card__body">
            {visitsSpecQ.data ? (
              <SpecialtyHorizontalBars items={visitsSpecQ.data} />
            ) : (
              <p className="m-0 text-[13px] text-ink-secondary">Đang tải…</p>
            )}
          </div>
        </section>

        {/* (6) Lịch khám sắp tới + (7) Bệnh nhân theo tuần + (8) Nhóm tuổi */}
        <section className="doc-card adm-span-4" aria-label="Lịch khám sắp tới">
          <div className="doc-card__head">
            <div>
              <h2 className="doc-card__title">Lịch khám sắp tới</h2>
              <p className="doc-card__sub">Số phiếu đã thanh toán theo bác sĩ</p>
            </div>
            <div className="w-[108px]">
              <BookingSelect
                size="xs"
                align="right"
                ariaLabel="Kỳ lịch sắp tới"
                value={upcomingPeriod}
                options={[
                  { value: 'WEEK', label: 'Tuần này' },
                  { value: 'NEXT_WEEK', label: 'Tuần sau' },
                ]}
                onChange={(v) => setUpcomingPeriod(v as 'WEEK' | 'NEXT_WEEK')}
              />
            </div>
          </div>
          <div className="doc-card__body flex flex-col gap-3">
            {(upcomingQ.data ?? []).map((item) => (
              <div
                key={`${item.doctor.id}-${item.date}`}
                className="flex items-center justify-between gap-3 rounded-[10px] border border-[#e4eef1] bg-[#f8fbfc] px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <div className="truncate font-semibold text-ink text-[13.5px]">
                    {item.doctor.title} {item.doctor.fullName}
                  </div>
                  <div className="text-[12px] text-ink-secondary tabular-nums">
                    {item.specialty.name} · {dayjs(item.date).format('DD/MM/YYYY')}
                  </div>
                </div>
                <span className="doc-pill" data-tone="ARRIVED">
                  <CalendarClock size={12} aria-hidden="true" />
                  {item.count} phiếu
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="doc-card adm-span-4" aria-label="Bệnh nhân theo tuần">
          <div className="doc-card__head">
            <div>
              <h2 className="doc-card__title">Bệnh nhân theo tuần</h2>
              <p className="doc-card__sub">So sánh lượt mới &amp; tái khám</p>
            </div>
            <div className="w-[116px]">
              <BookingSelect
                size="xs"
                align="right"
                ariaLabel="Số tuần thống kê"
                value={weeksRange}
                options={[
                  { value: '6', label: '6 tuần qua' },
                  { value: '12', label: '12 tuần qua' },
                ]}
                onChange={(v) => setWeeksRange(v as '6' | '12')}
              />
            </div>
          </div>
          <div className="doc-card__body">
            {weeklyQ.data ? (
              <DualLineChart
                points={weeklyPoints}
                primaryLabel="Bệnh nhân mới"
                secondaryLabel="Tái khám"
                primaryColor="#07556b"
                secondaryColor="#0ea5a5"
              />
            ) : (
              <p className="m-0 text-[13px] text-ink-secondary">Đang tải…</p>
            )}
          </div>
        </section>

        <section className="doc-card adm-span-4" aria-label="Bệnh nhân theo nhóm tuổi">
          <div className="doc-card__head">
            <div>
              <h2 className="doc-card__title">Bệnh nhân theo nhóm tuổi</h2>
              <p className="doc-card__sub">Tháng này · 5 nhóm độ tuổi</p>
            </div>
            <TrendingUp size={17} className="text-brand-ink" aria-hidden="true" />
          </div>
          <div className="doc-card__body">
            {ageQ.data ? (
              <AgeGroupsStackedBar groups={ageQ.data} />
            ) : (
              <p className="m-0 text-[13px] text-ink-secondary">Đang tải…</p>
            )}
          </div>
        </section>

        {/* Nhật ký hoạt động mới nhất (A7 + MR10 metadata) */}
        <section
          className="doc-card adm-span-12 col-span-12"
          aria-label="Nhật ký hoạt động gần đây"
        >
          <div className="doc-card__head">
            <div className="flex items-center gap-2">
              <Activity size={17} className="text-brand-ink" aria-hidden="true" />
              <h2 className="doc-card__title">Nhật ký hoạt động gần đây</h2>
            </div>
            <Link to="/admin/nhat-ky" className="doc-link text-[13px]">
              Xem tất cả nhật ký <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <div className="doc-card__body grid gap-2.5 sm:grid-cols-3">
            {(auditQ.data?.items ?? []).slice(0, 3).map((log) => (
              <div
                key={log.id}
                className="rounded-[10px] border border-[#e3eef1] bg-[#f8fbfc] px-3.5 py-2.5"
              >
                <div className="flex items-center justify-between gap-2 text-[12px] text-ink-muted tabular-nums">
                  <span className="font-semibold text-brand-ink">
                    {AUDIT_ACTION_LABELS[log.action]}
                  </span>
                  <span>{formatIssuedDate(log.createdAt)}</span>
                </div>
                <p className="mt-1 mb-0 truncate text-[13px] font-semibold text-ink">
                  {log.actor.name}
                </p>
                <p className="mt-0.5 mb-0 truncate text-[12px] text-ink-secondary">
                  {log.targetLabel}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
