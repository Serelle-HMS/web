import { Calendar, Check, Clock, SearchX, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { AdminAppointment, AdminAppointmentsResponse } from '../api/types';
import {
  type AdminAppointmentFilters,
  APPOINTMENT_PERIODS,
  APPOINTMENT_SORTS,
  APPOINTMENT_STATUS_FILTERS,
  appointmentParams,
  useAdminAppointments,
} from '../api/useAdminAppointments';
import { useAdminDoctors } from '../api/useAdminDoctors';
import { useAdminSpecialties } from '../api/useAdminSpecialties';
import {
  AdminButton,
  AdminChangeChip,
  type AdminColumn,
  AdminEmptyState,
  AdminPagination,
  AdminSearchInput,
  AdminSegmentedFilter,
  AdminStatCard,
  AdminStatusChip,
  type AdminStatusChipProps,
  AdminTable,
} from '../components/admin';
import { AdminDateRangeDialog } from '../components/admin/AdminDateRangeDialog';
import { AdminLoadError } from '../components/admin/AdminLoadError';
import { AdminSelectFilter } from '../components/admin/AdminSelectFilter';
import { useSearchDraft } from '../components/admin/useSearchDraft';
import { dateRangeErrors, formatPickedRange, formatShortRange } from '../lib/dateRange';
import { APPOINTMENT_STATUS_LABELS, VISIT_STATUS_LABELS } from '../lib/labels';
import { formatNumberVN, formatPercentChange, formatPercentShare } from '../lib/numbers';
import { addDays, formatShortDateVN, formatVND, SLOT_END, type TimeSlot } from '../lib/time';
import { doctorName } from './admin-doctors/doctorDisplay';

const EMPTY = '—';

const STATUS_FILTER_LABELS = {
  ALL: 'Tất cả',
  WAITING: VISIT_STATUS_LABELS.WAITING,
  COMPLETED: VISIT_STATUS_LABELS.COMPLETED,
  CANCELLED: APPOINTMENT_STATUS_LABELS.CANCELLED,
  NO_SHOW: VISIT_STATUS_LABELS.NO_SHOW,
};
const STATUS_OPTIONS = APPOINTMENT_STATUS_FILTERS.map((value) => ({
  value,
  label: STATUS_FILTER_LABELS[value],
}));

const STATUS_CHIPS: Record<
  AdminAppointment['status'],
  { tone: AdminStatusChipProps['tone']; label: string }
> = {
  WAITING: { tone: 'neutral', label: VISIT_STATUS_LABELS.WAITING },
  ARRIVED: { tone: 'progress', label: VISIT_STATUS_LABELS.ARRIVED },
  IN_PROGRESS: { tone: 'progress', label: VISIT_STATUS_LABELS.IN_PROGRESS },
  COMPLETED: { tone: 'completed', label: VISIT_STATUS_LABELS.COMPLETED },
  NO_SHOW: { tone: 'cancelled', label: VISIT_STATUS_LABELS.NO_SHOW },
  CANCELLED: { tone: 'cancelled', label: APPOINTMENT_STATUS_LABELS.CANCELLED },
};

const TOTAL_LABELS = {
  WEEK: 'Tổng phiếu tuần này',
  MONTH: 'Tổng phiếu tháng này',
  CUSTOM: 'Tổng phiếu trong khoảng',
};

/** Giá trị riêng trong ô "Kỳ" để mở hộp chọn khoảng ngày. */
const PICK_RANGE = 'PICK';

function positiveInt(value: string | null): number | null {
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
}

/** Đọc bộ lọc từ địa chỉ trang, giá trị lạ thì dùng mặc định. */
function readFilters(params: URLSearchParams): AdminAppointmentFilters {
  const status =
    APPOINTMENT_STATUS_FILTERS.find((value) => value === params.get('status')) ?? 'ALL';
  let period = APPOINTMENT_PERIODS.find((value) => value === params.get('period')) ?? 'WEEK';
  let from = params.get('from') ?? '';
  let to = params.get('to') ?? '';
  const invalid = dateRangeErrors(from, to);
  if (period !== 'CUSTOM' || invalid.from || invalid.to) {
    if (period === 'CUSTOM') period = 'WEEK';
    from = '';
    to = '';
  }
  return {
    status,
    period,
    from,
    to,
    specialtyId: positiveInt(params.get('specialtyId')),
    doctorId: positiveInt(params.get('doctorId')),
    q: (params.get('q') ?? '').trim(),
    sort: APPOINTMENT_SORTS.find((value) => value === params.get('sort')) ?? null,
    order: params.get('order') === 'asc' ? 'asc' : 'desc',
    page: positiveInt(params.get('page')) ?? 1,
  };
}

function AppointmentSummary({
  period,
  summary,
}: {
  period: AdminAppointmentFilters['period'];
  summary?: AdminAppointmentsResponse['summary'];
}) {
  const count = (value?: number) => (value === undefined ? EMPTY : formatNumberVN(value));
  const shareChip = (part: number, total: number, tone: 'up' | 'down') => {
    const text = formatPercentShare(part, total);
    return (
      text && (
        <AdminChangeChip tone={tone} arrow={false}>
          {text}
        </AdminChangeChip>
      )
    );
  };
  const change = summary?.totalChange;
  // Phòng khám chỉ làm việc thứ Hai đến thứ Sáu nên tuần ghi đến thứ Sáu (Figma A2).
  const lastDay = summary && (period === 'WEEK' ? addDays(summary.from, 4) : summary.to);

  return (
    <div className="flex gap-3.5">
      <AdminStatCard
        label={TOTAL_LABELS[period]}
        value={count(summary?.total)}
        chip={
          change != null && (
            <AdminChangeChip tone={change > 0 ? 'up' : change < 0 ? 'down' : 'neutral'}>
              {formatPercentChange(change)}
            </AdminChangeChip>
          )
        }
        icon={<Calendar size={18} strokeWidth={1.75} />}
      />
      <AdminStatCard
        label="Chờ khám"
        value={count(summary?.waiting)}
        chip={
          summary &&
          lastDay && (
            <AdminChangeChip tone="neutral">
              {formatShortRange(summary.from, lastDay)}
            </AdminChangeChip>
          )
        }
        icon={<Clock size={18} strokeWidth={1.75} />}
      />
      <AdminStatCard
        label="Hoàn tất"
        value={count(summary?.completed)}
        tone="up"
        chip={summary && shareChip(summary.completed, summary.total, 'up')}
        icon={<Check size={18} strokeWidth={1.75} />}
      />
      <AdminStatCard
        label="Vắng / Đã hủy"
        value={count(summary?.noShowOrCancelled)}
        tone="down"
        chip={summary && shareChip(summary.noShowOrCancelled, summary.total, 'down')}
        icon={<X size={18} strokeWidth={1.75} />}
      />
    </div>
  );
}

const COLUMNS: AdminColumn<AdminAppointment>[] = [
  {
    key: 'code',
    header: 'Mã phiếu',
    width: 112,
    sortable: true,
    render: (item) => <span className="text-admin-nav">{item.code}</span>,
  },
  {
    key: 'date',
    header: 'Ngày & khung giờ',
    width: 168,
    sortable: true,
    render: (item) => (
      <span className="text-admin-text-secondary">
        {`${formatShortDateVN(item.date)} · ${item.timeSlot}–${SLOT_END[item.timeSlot as TimeSlot]}`}
      </span>
    ),
  },
  {
    key: 'specialty',
    header: 'Chuyên khoa',
    width: 116,
    sortable: true,
    render: (item) => item.specialty.name,
  },
  {
    key: 'doctor',
    header: 'Bác sĩ',
    sortable: true,
    render: (item) => <span className="text-admin-nav">{doctorName(item.doctor)}</span>,
  },
  {
    key: 'patientCode',
    header: 'Mã BN',
    width: 92,
    sortable: true,
    render: (item) => <span className="text-admin-text-secondary">{item.patientCode}</span>,
  },
  {
    key: 'price',
    header: 'Giá khám',
    width: 112,
    align: 'right',
    endPadding: 12,
    sortable: true,
    render: (item) => <span className="text-admin-nav">{formatVND(item.price)}</span>,
  },
  {
    key: 'status',
    header: 'Trạng thái',
    width: 118,
    sortable: true,
    render: (item) => (
      <AdminStatusChip tone={STATUS_CHIPS[item.status].tone}>
        {STATUS_CHIPS[item.status].label}
      </AdminStatusChip>
    ),
  },
];

/** A2 · Lịch đặt khám: xem mọi phiếu đã đặt, chỉ xem, không hiện tên người bệnh. */
export function AdminAppointmentsPage() {
  const [params, setParams] = useSearchParams();
  const filters = readFilters(params);
  const { data, error, isError, refetch } = useAdminAppointments(filters);
  const specialties = useAdminSpecialties('ALL');
  const doctors = useAdminDoctors({ accepting: 'ALL', specialtyId: filters.specialtyId, q: '' });
  const [pickingRange, setPickingRange] = useState(false);

  const update = useCallback(
    (changes: Partial<AdminAppointmentFilters>) => {
      // Đổi bộ lọc, từ khóa hay cách sắp xếp thì quay về trang đầu.
      const next = { ...readFilters(params), page: 1, ...changes };
      setParams(appointmentParams(next), { replace: true });
    },
    [params, setParams],
  );
  const commitSearch = useCallback((q: string) => update({ q }), [update]);
  const [search, setSearch] = useSearchDraft(filters.q, commitSearch);

  // Địa chỉ trỏ quá trang cuối (dữ liệu đã ít đi) thì lùi về trang cuối còn dữ liệu.
  const lastPage = data && data.total > 0 ? Math.ceil(data.total / data.pageSize) : 1;
  const pastLastPage = data !== undefined && data.items.length === 0 && filters.page > lastPage;
  useEffect(() => {
    if (pastLastPage) update({ page: lastPage });
  }, [pastLastPage, lastPage, update]);

  const changeSort = (key: string) => {
    const sort = APPOINTMENT_SORTS.find((value) => value === key)!;
    update({ sort, order: filters.sort === sort && filters.order === 'asc' ? 'desc' : 'asc' });
  };

  const resetFilters = () => {
    setSearch('');
    setParams(new URLSearchParams(), { replace: true });
  };

  const specialtyOptions = (specialties.data?.items ?? []).map(({ id, name }) => ({
    value: String(id),
    label: name,
  }));
  const doctorOptions = (doctors.data?.items ?? []).map((doctor) => ({
    value: String(doctor.doctorId),
    label: doctorName(doctor),
  }));
  const specialtyValue = filters.specialtyId === null ? '' : String(filters.specialtyId);
  const doctorValue = filters.doctorId === null ? '' : String(filters.doctorId);
  const labelOf = (options: { value: string; label: string }[], value: string) =>
    options.find((option) => option.value === value)?.label;

  const custom = filters.period === 'CUSTOM';
  const periodOptions = [
    { value: 'WEEK', label: 'Tuần này' },
    { value: 'MONTH', label: 'Tháng này' },
    ...(custom ? [{ value: 'CUSTOM', label: formatPickedRange(filters.from, filters.to) }] : []),
    { value: PICK_RANGE, label: custom ? 'Tùy chọn khác…' : 'Tùy chọn' },
  ];
  const periodText = {
    WEEK: 'trong tuần',
    MONTH: 'trong tháng',
    CUSTOM: `từ ${formatShortDateVN(filters.from)} đến ${formatShortDateVN(filters.to)}`,
  }[filters.period];

  return (
    <>
      <AppointmentSummary period={filters.period} summary={data?.summary} />

      <section
        aria-label="Danh sách lịch đặt khám"
        // Không có kết quả thì khung kéo hết chiều cao còn lại, màn trống nằm giữa.
        className={`overflow-hidden rounded-lg border border-admin-border bg-admin-surface ${data?.total === 0 ? 'flex flex-1 flex-col' : ''}`}
      >
        {/* Dưới 1440 px thu khoảng cách lại để thanh lọc vẫn nằm trên một dòng ở 1280 px. */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 min-[1440px]:gap-3">
          <div className="flex flex-wrap items-center gap-1.5 min-[1440px]:gap-2.5">
            <AdminSegmentedFilter
              label="Trạng thái"
              options={STATUS_OPTIONS}
              value={filters.status}
              onChange={(status) => update({ status })}
            />
            <AdminSelectFilter
              label="Chuyên khoa"
              text={labelOf(specialtyOptions, specialtyValue) ?? 'Chuyên khoa'}
              options={[{ value: '', label: 'Tất cả chuyên khoa' }, ...specialtyOptions]}
              value={specialtyValue}
              // Đổi khoa thì bỏ bác sĩ đang chọn vì người đó có thể không thuộc khoa mới.
              onChange={(value) => update({ specialtyId: positiveInt(value), doctorId: null })}
            />
            <AdminSelectFilter
              label="Kỳ"
              text={labelOf(periodOptions, filters.period)!}
              options={periodOptions}
              value={filters.period}
              onChange={(value) => {
                if (value === PICK_RANGE) setPickingRange(true);
                else update({ period: value as AdminAppointmentFilters['period'] });
              }}
            />
            <AdminSelectFilter
              label="Bác sĩ"
              text={labelOf(doctorOptions, doctorValue) ?? 'Bác sĩ'}
              options={[{ value: '', label: 'Tất cả bác sĩ' }, ...doctorOptions]}
              value={doctorValue}
              onChange={(value) => update({ doctorId: positiveInt(value) })}
            />
          </div>
          <div className="flex items-center gap-2">
            <AdminSearchInput
              label="Tìm mã phiếu, BN"
              value={search}
              onChange={setSearch}
              widthClass="w-[146px] min-[1440px]:w-[158px]"
            />
            <span className="text-admin-table text-admin-text-secondary min-[1440px]:px-1">
              Chỉ xem
            </span>
          </div>
        </div>

        {isError || !data ? (
          <AdminLoadError error={isError ? error : null} onRetry={() => void refetch()} />
        ) : data.total === 0 ? (
          <div className="flex flex-1 flex-col border-t border-admin-border-soft">
            <AdminEmptyState
              icon={<SearchX size={28} strokeWidth={1.75} />}
              title="Không tìm thấy lịch đặt khám"
              description="Thử tìm bằng mã phiếu hoặc mã người bệnh, hoặc đặt lại bộ lọc."
              action={
                <AdminButton size="lg" onClick={resetFilters}>
                  Đặt lại bộ lọc
                </AdminButton>
              }
            />
          </div>
        ) : (
          <AdminTable
            label="Lịch đặt khám"
            columns={COLUMNS}
            rows={data.items}
            rowKey={(item) => item.id}
            sort={filters.sort ? { key: filters.sort, direction: filters.order } : undefined}
            onSortChange={changeSort}
          />
        )}
      </section>

      {data && !isError && (
        <AdminPagination
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          itemLabel={`lịch đặt khám ${periodText}`}
          onPageChange={(page) => update({ page })}
        />
      )}

      {pickingRange && (
        <AdminDateRangeDialog
          initialFrom={filters.from}
          initialTo={filters.to}
          onClose={() => setPickingRange(false)}
          onApply={(from, to) => {
            setPickingRange(false);
            update({ period: 'CUSTOM', from, to });
          }}
        />
      )}
    </>
  );
}
