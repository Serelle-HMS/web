import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { Info, TrendingDown, TrendingUp } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type {
  AdminAgeGroupStat,
  AdminPatientsByWeekItem,
  AdminSpecialtyVisitStat,
  AdminStatsCapacity,
  AdminStatsPatients,
  AdminStatsReturnRate,
  AdminUpcomingItem,
  AdminVisitsByMonth,
} from '../api/types';
import { formatDecimalVN } from '../components/AdminCharts';
import {
  AgeGroupsBar,
  ReturnRateGauge,
  SpecialtyVisitBars,
  TrendPill,
  VisitsWaveChart,
  WeeklyPatientsChart,
} from '../components/AdminOverviewCharts';
import { BookingSelect, type BookingSelectOption } from '../components/BookingSelect';
import { dayjs, formatDateVN, nowVN, todayVN } from '../lib/time';
import './AdminOverview.css';

/* Trang Tổng quan Admin, bám khung Figma "A1 · Tổng quan" (814:577):
   lời chào + lưới 3 cột, 8 thẻ số liệu. */

type RecentPeriod = 'LAST_7_DAYS' | 'LAST_30_DAYS';

const RECENT_OPTIONS: BookingSelectOption[] = [
  { value: 'LAST_7_DAYS', label: '7 ngày qua' },
  { value: 'LAST_30_DAYS', label: '30 ngày qua' },
];

/** Giờ và ngày hiện tại ở Việt Nam, cập nhật mỗi 30 giây. */
function useClockVN() {
  const [now, setNow] = useState(() => nowVN());
  useEffect(() => {
    const id = window.setInterval(() => setNow(nowVN()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

function formatCount(value: number): string {
  return value.toLocaleString('vi-VN');
}

function PeriodSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: BookingSelectOption[];
  onChange: (next: string) => void;
}) {
  return (
    <BookingSelect
      size="xs"
      align="right"
      className="adm-ov-period"
      ariaLabel={label}
      value={value}
      options={options}
      onChange={onChange}
    />
  );
}

function OverviewCard({
  title,
  to,
  titleExtra,
  action,
  grow = false,
  className = '',
  children,
}: {
  title: string;
  to?: string;
  titleExtra?: ReactNode;
  action?: ReactNode;
  grow?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={[
        'adm-ov-card',
        to ? 'adm-ov-card--link' : '',
        grow ? 'adm-ov-card--grow' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      aria-label={title}
    >
      <div className="adm-ov-card__head">
        <div className="adm-ov-card__title-wrap">
          <h2 className="adm-ov-card__title">
            {to ? (
              <Link to={to} className="adm-ov-card__link">
                {title}
              </Link>
            ) : (
              title
            )}
          </h2>
          {titleExtra}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function QueryBody<T>({
  query,
  errorText,
  children,
}: {
  query: UseQueryResult<T>;
  errorText: string;
  children: (data: T) => ReactNode;
}) {
  if (query.data !== undefined) return <>{children(query.data)}</>;
  if (query.isError) {
    return (
      <div className="adm-ov-state adm-ov-state--error">
        <span>{errorText}</span>
        <button type="button" className="adm-ov-retry" onClick={() => void query.refetch()}>
          Thử lại
        </button>
      </div>
    );
  }
  return <p className="adm-ov-state">Đang tải…</p>;
}

export function AdminOverviewPage() {
  const today = todayVN();
  const now = useClockVN();
  const currentYear = dayjs(today).year();
  const currentMonth = dayjs(today).month() + 1;

  const [capacityPeriod, setCapacityPeriod] = useState<'WEEK' | 'MONTH'>('WEEK');
  const [patientsPeriod, setPatientsPeriod] = useState<RecentPeriod>('LAST_7_DAYS');
  const [returnPeriod, setReturnPeriod] = useState<RecentPeriod>('LAST_7_DAYS');
  const [visitsYear, setVisitsYear] = useState<string>(String(currentYear));
  const [specialtyPeriod, setSpecialtyPeriod] = useState<RecentPeriod>('LAST_7_DAYS');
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

  const patientsDays = patientsPeriod === 'LAST_7_DAYS' ? 7 : 30;

  return (
    <div className="adm-ov">
      <h1 className="sr-only">Tổng quan</h1>
      <p className="adm-ov-now">
        <time dateTime={now.format('YYYY-MM-DDTHH:mm')}>
          <strong className="tabular-nums">{now.format('HH:mm')}</strong>
          <span aria-hidden="true"> · </span>
          {formatDateVN(now.format('YYYY-MM-DD'))}
        </time>
      </p>

      <div className="adm-ov-grid">
        {/* Cột 1 */}
        <div className="adm-ov-col">
          <OverviewCard
            title="Sức chứa phòng khám"
            action={
              <PeriodSelect
                label="Kỳ sức chứa"
                value={capacityPeriod}
                options={[
                  { value: 'WEEK', label: 'Tuần này' },
                  { value: 'MONTH', label: 'Tháng này' },
                ]}
                onChange={(v) => setCapacityPeriod(v as 'WEEK' | 'MONTH')}
              />
            }
          >
            <QueryBody query={capacityQ} errorText="Không tải được sức chứa phòng khám.">
              {(cap) => {
                // Tỷ lệ = đã đặt / sức chứa, nên nó tăng khi số đã đặt tăng nhanh hơn sức chứa.
                const rateTrend =
                  cap.bookedChange === null || cap.capacityChange === null
                    ? 0
                    : Math.sign(cap.bookedChange - cap.capacityChange);
                const up = rateTrend > 0;
                const TrendIcon = up ? TrendingUp : TrendingDown;
                return (
                  <>
                    <div className="adm-ov-hero">
                      <strong className="adm-ov-hero__value tabular-nums">
                        {formatDecimalVN(cap.rate)}%
                      </strong>
                      {rateTrend !== 0 && (
                        <TrendIcon
                          size={30}
                          strokeWidth={2}
                          className="adm-ov-hero__arrow"
                          data-dir={up ? 'up' : 'down'}
                          aria-label={up ? 'Tăng so với kỳ trước' : 'Giảm so với kỳ trước'}
                        />
                      )}
                    </div>
                    <div
                      className="adm-ov-progress"
                      role="progressbar"
                      aria-label="Tỷ lệ lịch đã đặt trên sức chứa"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(cap.rate)}
                    >
                      <span style={{ width: `${Math.min(100, cap.rate)}%` }} />
                    </div>
                    <div className="adm-ov-tiles">
                      <div className="adm-ov-tile">
                        <span className="adm-ov-tile__label">
                          <i data-tone="booked" aria-hidden="true" />
                          ĐÃ ĐẶT
                        </span>
                        <span className="adm-ov-tile__value">
                          <strong className="tabular-nums">{formatCount(cap.booked)}</strong>
                          <TrendPill value={cap.bookedChange} compact />
                        </span>
                      </div>
                      <div className="adm-ov-tile">
                        <span className="adm-ov-tile__label">
                          <i data-tone="capacity" aria-hidden="true" />
                          SỨC CHỨA
                        </span>
                        <span className="adm-ov-tile__value">
                          <strong className="tabular-nums">{formatCount(cap.capacity)}</strong>
                          <TrendPill value={cap.capacityChange} compact />
                        </span>
                      </div>
                    </div>
                  </>
                );
              }}
            </QueryBody>
          </OverviewCard>

          <OverviewCard
            title="Tổng số hồ sơ bệnh nhân"
            to="/admin/benh-nhan"
            className="adm-ov-card--profiles"
            titleExtra={
              <button
                type="button"
                className="adm-ov-info"
                aria-label="Giải thích cách tính"
                aria-expanded={showPatientInfo}
                onClick={() => setShowPatientInfo((prev) => !prev)}
              >
                <Info size={15} strokeWidth={1.8} aria-hidden="true" />
              </button>
            }
            action={
              <PeriodSelect
                label="Kỳ hồ sơ bệnh nhân"
                value={patientsPeriod}
                options={[
                  { value: 'LAST_7_DAYS', label: '7 ngày' },
                  { value: 'LAST_30_DAYS', label: '30 ngày' },
                ]}
                onChange={(v) => setPatientsPeriod(v as RecentPeriod)}
              />
            }
          >
            {showPatientInfo && (
              <p className="adm-ov-popover" role="note">
                Số hồ sơ bệnh nhân đã khai báo thông tin hành chính tính đến hôm nay. Nhãn xanh là
                số hồ sơ mới trong kỳ đã chọn.
              </p>
            )}
            <QueryBody query={patientsQ} errorText="Không tải được số liệu hồ sơ.">
              {(stats) => (
                <div className="adm-ov-hero adm-ov-hero--end">
                  <strong className="adm-ov-hero__value tabular-nums">
                    {formatCount(stats.totalProfiles)}
                  </strong>
                  <span className="adm-ov-chip tabular-nums">
                    +{formatCount(stats.newProfiles)} trong {patientsDays} ngày
                  </span>
                </div>
              )}
            </QueryBody>
          </OverviewCard>

          <OverviewCard
            title="Tỷ lệ tái khám"
            grow
            action={
              <PeriodSelect
                label="Kỳ tỷ lệ tái khám"
                value={returnPeriod}
                options={RECENT_OPTIONS}
                onChange={(v) => setReturnPeriod(v as RecentPeriod)}
              />
            }
          >
            <QueryBody query={returnQ} errorText="Không tải được tỷ lệ tái khám.">
              {(ret) => (
                <div className="adm-ov-gauge-wrap">
                  <ReturnRateGauge
                    rate={ret.rate}
                    label={`Tỷ lệ tái khám ${formatDecimalVN(ret.rate)}%`}
                  />
                  <p className="adm-ov-gauge-wrap__main tabular-nums">
                    {formatCount(ret.returnVisits)} trên {formatCount(ret.totalVisits)} lượt khám là
                    tái khám
                  </p>
                  <p className="adm-ov-gauge-wrap__sub tabular-nums">
                    Cập nhật lúc {nowVN(ret.updatedAt).format('HH:mm, DD/MM/YYYY')}
                  </p>
                </div>
              )}
            </QueryBody>
          </OverviewCard>
        </div>

        {/* Cột 2 */}
        <div className="adm-ov-col">
          <OverviewCard
            title="Lượt khám"
            action={
              <PeriodSelect
                label="Năm thống kê lượt khám"
                value={visitsYear}
                options={[
                  { value: String(currentYear), label: 'Năm nay' },
                  { value: String(currentYear - 1), label: 'Năm trước' },
                ]}
                onChange={setVisitsYear}
              />
            }
          >
            <QueryBody query={visitsMonthQ} errorText="Không tải được lượt khám theo tháng.">
              {(visits) => (
                <>
                  <VisitsWaveChart
                    months={visits.months}
                    highlightMonth={visits.year === currentYear ? currentMonth : null}
                  />
                  <div className="adm-ov-visits-foot">
                    <div className="adm-ov-visits-foot__total">
                      <strong className="tabular-nums">{formatCount(visits.totalCompleted)}</strong>
                      <TrendPill value={visits.completedChange} />
                    </div>
                    <div className="adm-ov-visits-foot__row">
                      <span className="adm-ov-legend-item">
                        <i data-tone="done" aria-hidden="true" />
                        Đã khám
                      </span>
                      <span className="adm-ov-visits-foot__value">
                        <strong className="tabular-nums">
                          {formatCount(visits.totalCompleted)}
                        </strong>
                        <TrendPill value={visits.completedChange} />
                      </span>
                    </div>
                    <div className="adm-ov-visits-foot__row">
                      <span className="adm-ov-legend-item">
                        <i data-tone="cancel" aria-hidden="true" />
                        Đã hủy
                      </span>
                      <span className="adm-ov-visits-foot__value">
                        <strong className="tabular-nums">
                          {formatCount(visits.totalCancelled)}
                        </strong>
                        <TrendPill value={visits.cancelledChange} />
                      </span>
                    </div>
                  </div>
                </>
              )}
            </QueryBody>
          </OverviewCard>

          <OverviewCard
            title="Lượt khám theo chuyên khoa"
            to="/admin/lich-dat-kham"
            grow
            action={
              <PeriodSelect
                label="Kỳ lượt khám theo chuyên khoa"
                value={specialtyPeriod}
                options={RECENT_OPTIONS}
                onChange={(v) => setSpecialtyPeriod(v as RecentPeriod)}
              />
            }
          >
            <div className="adm-ov-spec-legend">
              <span className="adm-ov-legend-item adm-ov-legend-item--sm">
                <i data-tone="done" aria-hidden="true" />
                Đã khám
              </span>
              <span className="adm-ov-legend-item adm-ov-legend-item--sm">
                <i data-tone="booked-amber" aria-hidden="true" />
                Lịch đặt
              </span>
            </div>
            <QueryBody query={visitsSpecQ} errorText="Không tải được lượt khám theo chuyên khoa.">
              {(items) =>
                items.length > 0 ? (
                  <SpecialtyVisitBars items={items} />
                ) : (
                  <p className="adm-ov-state">Chưa có lượt khám trong kỳ này.</p>
                )
              }
            </QueryBody>
          </OverviewCard>
        </div>

        {/* Cột 3 */}
        <div className="adm-ov-col">
          <OverviewCard
            title="Lịch khám sắp tới"
            to="/admin/lich-dat-kham"
            action={
              <PeriodSelect
                label="Kỳ lịch khám sắp tới"
                value={upcomingPeriod}
                options={[
                  { value: 'WEEK', label: 'Tuần này' },
                  { value: 'NEXT_WEEK', label: 'Tuần sau' },
                ]}
                onChange={(v) => setUpcomingPeriod(v as 'WEEK' | 'NEXT_WEEK')}
              />
            }
          >
            <QueryBody query={upcomingQ} errorText="Không tải được lịch khám sắp tới.">
              {(items) =>
                items.length > 0 ? (
                  <table className="adm-ov-table">
                    <thead>
                      <tr>
                        <th scope="col">Bác sĩ</th>
                        <th scope="col">Chuyên khoa</th>
                        <th scope="col" aria-sort="ascending">
                          Ngày <span aria-hidden="true">▲</span>
                        </th>
                        <th scope="col">Số phiếu</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.slice(0, 3).map((item) => (
                        <tr key={`${item.doctor.id}-${item.date}`}>
                          <td>
                            {item.doctor.title} {item.doctor.fullName}
                          </td>
                          <td>{item.specialty.name}</td>
                          <td className="tabular-nums">{dayjs(item.date).format('DD/MM/YYYY')}</td>
                          <td className="tabular-nums">{formatCount(item.count)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="adm-ov-state">Chưa có lịch khám trong kỳ này.</p>
                )
              }
            </QueryBody>
          </OverviewCard>

          <OverviewCard
            title="Bệnh nhân theo tuần"
            action={
              <PeriodSelect
                label="Số tuần thống kê bệnh nhân"
                value={weeksRange}
                options={[
                  { value: '6', label: '6 tuần qua' },
                  { value: '12', label: '12 tuần qua' },
                ]}
                onChange={(v) => setWeeksRange(v as '6' | '12')}
              />
            }
          >
            <QueryBody query={weeklyQ} errorText="Không tải được số bệnh nhân theo tuần.">
              {(weeks) => (
                <>
                  <WeeklyPatientsChart
                    points={weeks.map((w, i) => ({
                      label: `Tuần ${i + 1}`,
                      title: `Tuần từ ${dayjs(w.weekStart).format('DD/MM')}`,
                      newVisits: w.newVisits,
                      returnVisits: w.returnVisits,
                    }))}
                  />
                  <div className="adm-ov-weekly-legend">
                    <span className="adm-ov-legend-item adm-ov-legend-item--muted">
                      <i data-tone="done" aria-hidden="true" />
                      Mới
                    </span>
                    <span className="adm-ov-legend-item adm-ov-legend-item--muted">
                      <i data-tone="cancel" aria-hidden="true" />
                      Tái khám
                    </span>
                  </div>
                </>
              )}
            </QueryBody>
          </OverviewCard>

          <OverviewCard
            title="Bệnh nhân theo nhóm tuổi"
            grow
            action={<span className="adm-ov-period-static">Tháng này</span>}
          >
            <QueryBody query={ageQ} errorText="Không tải được nhóm tuổi bệnh nhân.">
              {(groups) => <AgeGroupsBar groups={groups} />}
            </QueryBody>
          </OverviewCard>
        </div>
      </div>
    </div>
  );
}
