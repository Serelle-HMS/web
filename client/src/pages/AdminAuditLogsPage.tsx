import { Activity, ChevronDown } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { AuditActor, AuditLogItem } from '../api/types';
import {
  type AdminAuditLogFilters,
  AUDIT_GROUPS,
  AUDIT_PERIODS,
  useAdminAuditLogs,
  useAuditActors,
} from '../api/useAdminAuditLogs';
import {
  AdminButton,
  type AdminColumn,
  AdminEmptyState,
  AdminPagination,
  AdminSegmentedFilter,
  AdminTable,
} from '../components/admin';
import { AdminDateRangeDialog } from '../components/admin/AdminDateRangeDialog';
import { AdminLoadError } from '../components/admin/AdminLoadError';
import { AdminSelectFilter } from '../components/admin/AdminSelectFilter';
import { dateRangeErrors, formatPickedRange } from '../lib/dateRange';
import { addDays, formatShortDateVN, nowVN, todayVN } from '../lib/time';
import { AuditActionChip } from './admin-audit-logs/auditDisplay';

const GROUP_LABELS = { ALL: 'Tất cả', ACCOUNT: 'Tài khoản', RECORD: 'Hồ sơ', CATALOG: 'Danh mục' };
const GROUP_OPTIONS = AUDIT_GROUPS.map((value) => ({ value, label: GROUP_LABELS[value] }));

/** Đọc bộ lọc từ địa chỉ trang, giá trị lạ thì dùng mặc định. */
function readFilters(params: URLSearchParams): AdminAuditLogFilters {
  const group = AUDIT_GROUPS.find((value) => value === params.get('group')) ?? 'ALL';
  let period = AUDIT_PERIODS.find((value) => value === params.get('period')) ?? 'LAST_7_DAYS';
  let from = params.get('from') ?? '';
  let to = params.get('to') ?? '';
  const invalid = dateRangeErrors(from, to);
  if (period !== 'CUSTOM' || invalid.from || invalid.to) {
    if (period === 'CUSTOM') period = 'LAST_7_DAYS';
    from = '';
    to = '';
  }
  const actorUserId = Number(params.get('actorUserId'));
  const page = Number(params.get('page'));
  return {
    group,
    period,
    from,
    to,
    actorUserId: Number.isSafeInteger(actorUserId) && actorUserId > 0 ? actorUserId : null,
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
  };
}

/** Câu mô tả khoảng ngày đang lọc ở màn trống. */
function emptyDescription({ period, from, to }: AdminAuditLogFilters): string {
  const prefix = 'Không có hoạt động nào trong';
  const today = todayVN();
  if (period === 'TODAY') return `${prefix} ngày ${formatShortDateVN(today)}.`;
  if (period === 'CUSTOM') return `${prefix} khoảng ${formatPickedRange(from, to)}.`;
  return `${prefix} khoảng ${formatPickedRange(addDays(today, -6), today)}.`;
}

function actorOptions(actors: AuditActor[] | undefined, selected: number | null) {
  const options = [
    { value: '', label: 'Tất cả' },
    ...(actors ?? []).map((actor) => ({ value: String(actor.userId), label: actor.name })),
  ];
  // Đang tải danh sách (hoặc id gõ tay) thì không được hiện nhầm là "Tất cả".
  if (selected !== null && !options.some((option) => option.value === String(selected))) {
    options.push({ value: String(selected), label: '…' });
  }
  return options;
}

const columns: AdminColumn<AuditLogItem>[] = [
  {
    key: 'time',
    header: 'Thời gian',
    width: 174,
    render: (item) => (
      <span className="text-admin-text-secondary">
        {nowVN(item.createdAt).format('DD/MM/YYYY HH:mm')}
      </span>
    ),
  },
  {
    key: 'actor',
    header: 'Người thực hiện',
    width: 262,
    render: ({ actor }) => (
      <div className="min-w-0">
        <p className="truncate text-admin-nav">{actor.name}</p>
        <p className="truncate text-admin-label text-admin-text-secondary">{actor.subtitle}</p>
      </div>
    ),
  },
  {
    key: 'action',
    header: 'Hành động',
    width: 214,
    render: (item) => <AuditActionChip action={item.action} />,
  },
  {
    key: 'target',
    header: 'Đối tượng',
    render: (item) => (
      <span className="text-admin-text-secondary" title={item.targetLabel}>
        {item.targetLabel}
      </span>
    ),
  },
];

/** A7 · Nhật ký hoạt động: xem ai đã làm gì, khi nào. API luôn trả mới nhất trước. */
export function AdminAuditLogsPage() {
  const [params, setParams] = useSearchParams();
  const filters = readFilters(params);
  const { data, error, isError, refetch } = useAdminAuditLogs(filters);
  const actors = useAuditActors();
  const [pickingRange, setPickingRange] = useState(false);

  const update = useCallback(
    (changes: Partial<AdminAuditLogFilters>) => {
      // Đổi bộ lọc thì quay về trang đầu.
      const next = { ...readFilters(params), page: 1, ...changes };
      const query = new URLSearchParams();
      if (next.group !== 'ALL') query.set('group', next.group);
      if (next.period !== 'LAST_7_DAYS') query.set('period', next.period);
      if (next.period === 'CUSTOM') {
        query.set('from', next.from);
        query.set('to', next.to);
      }
      if (next.actorUserId !== null) query.set('actorUserId', String(next.actorUserId));
      if (next.page > 1) query.set('page', String(next.page));
      setParams(query, { replace: true });
    },
    [params, setParams],
  );

  const lastPage = data && data.total > 0 ? Math.ceil(data.total / data.pageSize) : 1;
  const pastLastPage = data !== undefined && data.items.length === 0 && filters.page > lastPage;
  useEffect(() => {
    if (pastLastPage) update({ page: lastPage });
  }, [pastLastPage, lastPage, update]);

  const periodOptions = [
    { value: 'TODAY' as const, label: 'Hôm nay' },
    { value: 'LAST_7_DAYS' as const, label: '7 ngày qua' },
    {
      value: 'CUSTOM' as const,
      label: filters.period === 'CUSTOM' ? formatPickedRange(filters.from, filters.to) : 'Tùy chọn',
      icon: <ChevronDown size={13} strokeWidth={1.75} aria-hidden="true" />,
    },
  ];

  const isEmpty = !isError && data?.total === 0;

  return (
    <>
      {/* Khung Figma A7: khi không có kết quả thì thẻ cao hết phần còn lại của trang. */}
      <section
        aria-label="Danh sách nhật ký hoạt động"
        className={`overflow-hidden rounded-lg border border-admin-border bg-admin-surface ${
          isEmpty ? 'flex flex-1 flex-col' : ''
        }`}
      >
        <div className="flex flex-wrap items-center gap-3 px-5 py-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <AdminSegmentedFilter
              label="Hành động"
              options={GROUP_OPTIONS}
              value={filters.group}
              onChange={(group) => update({ group })}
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
          </div>
          {/* Tên bác sĩ dài thì cắt bớt để thanh công cụ không xuống dòng. */}
          <div className="flex min-w-[200px] flex-1 justify-end [&_span]:max-w-[260px] [&_span]:min-w-0 [&_span]:truncate [&>div]:min-w-0">
            <AdminSelectFilter
              label="Người thực hiện"
              options={actorOptions(actors.data, filters.actorUserId)}
              value={filters.actorUserId === null ? '' : String(filters.actorUserId)}
              onChange={(value) => update({ actorUserId: value ? Number(value) : null })}
            />
          </div>
        </div>

        {isError || !data ? (
          <AdminLoadError error={isError ? error : null} onRetry={() => void refetch()} />
        ) : data.total === 0 ? (
          <div className="flex flex-1">
            <AdminEmptyState
              icon={<Activity size={28} strokeWidth={1.75} />}
              title="Không có hoạt động nào trong khoảng này"
              description={emptyDescription(filters)}
              action={
                <AdminButton
                  size="lg"
                  onClick={() => setParams(new URLSearchParams(), { replace: true })}
                >
                  Đặt lại bộ lọc
                </AdminButton>
              }
            />
          </div>
        ) : (
          <AdminTable
            label="Nhật ký hoạt động"
            columns={columns}
            rows={data.items}
            rowKey={(item) => item.id}
            rowHeight={64}
          />
        )}
      </section>

      {data && !isError && (
        <AdminPagination
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          itemLabel="bản ghi · Không lưu nội dung lâm sàng"
          onPageChange={(page) => update({ page })}
        />
      )}

      {pickingRange && (
        <AdminDateRangeDialog
          initialFrom={filters.from}
          initialTo={filters.to}
          onClose={() => setPickingRange(false)}
          onApply={(from, to) => {
            update({ period: 'CUSTOM', from, to });
            setPickingRange(false);
          }}
        />
      )}
    </>
  );
}
