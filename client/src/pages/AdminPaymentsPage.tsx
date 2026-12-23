import { Check, ChevronDown, CreditCard, SearchX, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { AdminPayment, AdminPaymentsResponse } from '../api/types';
import {
  type AdminPaymentFilters,
  PAYMENT_PERIODS,
  PAYMENT_SORTS,
  PAYMENT_STATUS_FILTERS,
  paymentParams,
  useAdminPayments,
} from '../api/useAdminPayments';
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
import { dateRangeErrors, formatPickedRange } from '../lib/dateRange';
import { formatNumberVN, formatPercentChange, formatPercentShare } from '../lib/numbers';
import { formatShortDateVN, formatVND, nowVN } from '../lib/time';

const EMPTY = '—';

const STATUS_FILTER_LABELS = { ALL: 'Tất cả', PAID: 'Đã thanh toán', REFUNDED: 'Đã hủy' };
const STATUS_OPTIONS = PAYMENT_STATUS_FILTERS.map((value) => ({
  value,
  label: STATUS_FILTER_LABELS[value],
}));

const STATUS_CHIPS: Record<
  AdminPayment['status'],
  { tone: AdminStatusChipProps['tone']; label: string }
> = {
  PAID: { tone: 'completed', label: 'Đã thanh toán' },
  // Hủy phiếu đã thanh toán thì tiền được hoàn (mục 5.41).
  REFUNDED: { tone: 'cancelled', label: 'Đã hủy · Hoàn tiền' },
};

function positiveInt(value: string | null): number | null {
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
}

/** Đọc bộ lọc từ địa chỉ trang, giá trị lạ thì dùng mặc định. */
function readFilters(params: URLSearchParams): AdminPaymentFilters {
  const status = PAYMENT_STATUS_FILTERS.find((value) => value === params.get('status')) ?? 'ALL';
  let period = PAYMENT_PERIODS.find((value) => value === params.get('period')) ?? 'WEEK';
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
    q: (params.get('q') ?? '').trim(),
    sort: PAYMENT_SORTS.find((value) => value === params.get('sort')) ?? null,
    order: params.get('order') === 'asc' ? 'asc' : 'desc',
    page: positiveInt(params.get('page')) ?? 1,
  };
}

function PaymentSummary({ summary }: { summary?: AdminPaymentsResponse['summary'] }) {
  const money = (value?: number) => (value === undefined ? EMPTY : formatVND(value));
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
  const change = summary?.netRevenueChange;
  const transactions = summary ? summary.paidCount + summary.refundedCount : 0;

  // Ở 1280 px tổng thu cỡ tỷ đồng không vừa thẻ chia đều nên hai thẻ tiền được rộng hơn.
  return (
    <div className="grid grid-cols-[1.3fr_1fr_1fr_1.1fr] gap-3.5 min-[1440px]:grid-cols-4">
      <AdminStatCard
        label="Tổng thu thực nhận"
        value={money(summary?.netRevenue)}
        chipBelow
        chip={
          change != null && (
            <AdminChangeChip tone={change > 0 ? 'up' : change < 0 ? 'down' : 'neutral'}>
              {formatPercentChange(change)}
            </AdminChangeChip>
          )
        }
        icon={<CreditCard size={18} strokeWidth={1.75} />}
      />
      <AdminStatCard
        label="Giao dịch thành công"
        value={count(summary?.paidCount)}
        tone="up"
        chip={summary && shareChip(summary.paidCount, transactions, 'up')}
        icon={<Check size={18} strokeWidth={1.75} />}
      />
      <AdminStatCard
        label="Đã hủy · Hoàn tiền"
        value={count(summary?.refundedCount)}
        tone="down"
        chip={summary && shareChip(summary.refundedCount, transactions, 'down')}
        icon={<X size={18} strokeWidth={1.75} />}
      />
      <AdminStatCard
        label="Đã hoàn tiền"
        value={money(summary?.refundedAmount)}
        tone="down"
        chipBelow
        chip={
          summary !== undefined &&
          summary.refundedCount > 0 && (
            <AdminChangeChip tone="down" arrow={false}>
              {`${formatNumberVN(summary.refundedCount)} phiếu`}
            </AdminChangeChip>
          )
        }
        icon={<X size={18} strokeWidth={1.75} />}
      />
    </div>
  );
}

const COLUMNS: AdminColumn<AdminPayment>[] = [
  {
    key: 'code',
    header: 'Mã giao dịch',
    width: 122,
    sortable: true,
    render: (item) => <span className="text-admin-nav">{item.code}</span>,
  },
  {
    key: 'paidAt',
    header: 'Thời gian',
    width: 138,
    sortable: true,
    render: (item) => (
      <span className="text-admin-text-secondary">
        {nowVN(item.paidAt).format('DD/MM/YYYY HH:mm')}
      </span>
    ),
  },
  {
    key: 'appointmentCode',
    header: 'Mã phiếu',
    width: 114,
    sortable: true,
    render: (item) => item.appointmentCode,
  },
  {
    key: 'specialty',
    header: 'Chuyên khoa',
    sortable: true,
    render: (item) => item.specialty.name,
  },
  {
    key: 'patientCode',
    header: 'Mã BN',
    width: 94,
    sortable: true,
    render: (item) => <span className="text-admin-text-secondary">{item.patientCode}</span>,
  },
  {
    key: 'amount',
    header: 'Số tiền',
    width: 142,
    align: 'right',
    endPadding: 12,
    sortable: true,
    render: (item) => (
      <>
        <p className="text-admin-nav-active">{formatVND(item.amount)}</p>
        {item.isOldPrice && (
          <p className="text-admin-label text-admin-text-secondary">Áp dụng giá cũ</p>
        )}
      </>
    ),
  },
  {
    key: 'status',
    header: 'Trạng thái',
    width: 158,
    sortable: true,
    render: (item) => (
      <AdminStatusChip tone={STATUS_CHIPS[item.status].tone}>
        {STATUS_CHIPS[item.status].label}
      </AdminStatusChip>
    ),
  },
];

/** A6 · Thanh toán: giao dịch tiền khám và hoàn tiền, chỉ xem, không hiện tên người bệnh. */
export function AdminPaymentsPage() {
  const [params, setParams] = useSearchParams();
  const filters = readFilters(params);
  const { data, error, isError, refetch } = useAdminPayments(filters);
  const specialties = useAdminSpecialties('ALL');
  const [pickingRange, setPickingRange] = useState(false);

  const update = useCallback(
    (changes: Partial<AdminPaymentFilters>) => {
      // Đổi bộ lọc, từ khóa hay cách sắp xếp thì quay về trang đầu.
      const next = { ...readFilters(params), page: 1, ...changes };
      setParams(paymentParams(next), { replace: true });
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
    const sort = PAYMENT_SORTS.find((value) => value === key)!;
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
  const specialtyValue = filters.specialtyId === null ? '' : String(filters.specialtyId);

  const custom = filters.period === 'CUSTOM';
  const periodOptions = [
    { value: 'WEEK' as const, label: 'Tuần này' },
    { value: 'MONTH' as const, label: 'Tháng này' },
    {
      value: 'CUSTOM' as const,
      label: custom ? formatPickedRange(filters.from, filters.to) : 'Tùy chọn',
      icon: <ChevronDown size={13} strokeWidth={1.75} aria-hidden="true" />,
    },
  ];
  const periodText = {
    WEEK: 'trong tuần',
    MONTH: 'trong tháng',
    CUSTOM: `từ ${formatShortDateVN(filters.from)} đến ${formatShortDateVN(filters.to)}`,
  }[filters.period];

  return (
    <>
      <PaymentSummary summary={data?.summary} />

      <section
        aria-label="Danh sách giao dịch thanh toán"
        // Không có kết quả thì khung kéo hết chiều cao còn lại, màn trống nằm giữa.
        className={`overflow-hidden rounded-lg border border-admin-border bg-admin-surface ${data?.total === 0 ? 'flex flex-1 flex-col' : ''}`}
      >
        {/* Dưới 1440 px thu khoảng cách lại để thanh lọc vẫn nằm trên một dòng ở 1280 px. */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 min-[1440px]:gap-3">
          <div className="flex flex-wrap items-center gap-1.5 min-[1440px]:gap-3">
            <AdminSegmentedFilter
              label="Trạng thái"
              options={STATUS_OPTIONS}
              value={filters.status}
              onChange={(status) => update({ status })}
            />
            <AdminSegmentedFilter
              label="Kỳ"
              hideLabel
              options={periodOptions}
              value={filters.period}
              onChange={(period) => {
                if (period === 'CUSTOM') setPickingRange(true);
                else update({ period, from: '', to: '' });
              }}
            />
            <AdminSelectFilter
              label="Chuyên khoa"
              text={
                specialtyOptions.find((option) => option.value === specialtyValue)?.label ??
                'Chuyên khoa'
              }
              options={[{ value: '', label: 'Tất cả chuyên khoa' }, ...specialtyOptions]}
              value={specialtyValue}
              onChange={(value) => update({ specialtyId: positiveInt(value) })}
            />
          </div>
          <div className="flex items-center gap-2">
            <AdminSearchInput
              label="Tìm mã GD, phiếu"
              value={search}
              onChange={setSearch}
              widthClass="w-[152px] min-[1440px]:w-[166px]"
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
              title="Không tìm thấy giao dịch"
              description="Thử tìm bằng mã giao dịch hoặc mã phiếu, hoặc đặt lại bộ lọc."
              action={
                <AdminButton size="lg" onClick={resetFilters}>
                  Đặt lại bộ lọc
                </AdminButton>
              }
            />
          </div>
        ) : (
          <AdminTable
            label="Giao dịch thanh toán"
            columns={COLUMNS}
            rows={data.items}
            rowKey={(item) => item.id}
            rowHeight={65}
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
          itemLabel={`giao dịch ${periodText} · Phiếu cũ giữ giá cũ`}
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
