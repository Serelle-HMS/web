import { CreditCard, Pencil, Stethoscope, Users } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { AdminSpecialtiesResponse, AdminSpecialty } from '../api/types';
import {
  SPECIALTY_ACCEPTING,
  type SpecialtyAccepting,
  useAdminSpecialties,
  useUpdateSpecialty,
} from '../api/useAdminSpecialties';
import {
  AdminButton,
  AdminChangeChip,
  type AdminColumn,
  AdminEmptyState,
  AdminSegmentedFilter,
  type AdminSort,
  AdminStatCard,
  AdminTable,
} from '../components/admin';
import { AdminLoadError } from '../components/admin/AdminLoadError';
import { useToast } from '../components/Toast';
import { Toggle } from '../components/Toggle';
import { formatNumberVN, formatPercentShare } from '../lib/numbers';
import { formatVND } from '../lib/time';
import { EditSpecialtyDialog } from './admin-specialties/EditSpecialtyDialog';

const ACCEPTING_LABELS = { ALL: 'Tất cả', ACTIVE: 'Đang nhận', PAUSED: 'Tạm ngưng' };
const ACCEPTING_OPTIONS = SPECIALTY_ACCEPTING.map((value) => ({
  value,
  label: ACCEPTING_LABELS[value],
}));

const EMPTY_MESSAGES: Record<SpecialtyAccepting, string> = {
  ALL: 'Chưa có dữ liệu chuyên khoa.',
  ACTIVE: 'Không có chuyên khoa nào đang nhận khám.',
  PAUSED: 'Không có chuyên khoa nào đang tạm ngưng nhận khám.',
};

const SORT_VALUES: Record<string, (specialty: AdminSpecialty) => string | number> = {
  name: (specialty) => specialty.name,
  scope: (specialty) => specialty.shortDescription,
  price: (specialty) => specialty.price,
  doctors: (specialty) => specialty.doctorCount,
};

/** Bảng không phân trang nên sắp xếp ngay trên giao diện; chưa chọn cột thì giữ thứ tự máy chủ. */
function sortRows(rows: AdminSpecialty[], sort?: AdminSort): AdminSpecialty[] {
  if (!sort) return rows;
  const valueOf = SORT_VALUES[sort.key];
  const sign = sort.direction === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    const left = valueOf(a);
    const right = valueOf(b);
    return (
      sign *
      (typeof left === 'number'
        ? left - (right as number)
        : left.localeCompare(right as string, 'vi'))
    );
  });
}

function priceRange({ totalSpecialties, minPrice, maxPrice }: AdminSpecialtiesResponse['summary']) {
  if (totalSpecialties === 0) return '—';
  if (minPrice === maxPrice) return formatVND(minPrice);
  return `${formatNumberVN(minPrice)} – ${formatVND(maxPrice)}`;
}

function ShareChip({ part, total }: { part: number; total: number }) {
  const share = formatPercentShare(part, total);
  return (
    share && (
      <AdminChangeChip tone="up" arrow={false}>
        {share}
      </AdminChangeChip>
    )
  );
}

function SpecialtySummary({ summary }: { summary?: AdminSpecialtiesResponse['summary'] }) {
  const ofTotal = (value: number, total: number) =>
    `${formatNumberVN(value)} / ${formatNumberVN(total)}`;

  return (
    <div className="flex gap-3.5">
      <AdminStatCard
        label="Chuyên khoa đang nhận khám"
        value={summary ? ofTotal(summary.activeSpecialties, summary.totalSpecialties) : '—'}
        chip={
          summary && <ShareChip part={summary.activeSpecialties} total={summary.totalSpecialties} />
        }
        icon={<Stethoscope size={18} strokeWidth={1.75} />}
      />
      <AdminStatCard
        label="Bác sĩ đang nhận khám"
        value={summary ? ofTotal(summary.acceptingDoctors, summary.totalDoctors) : '—'}
        chip={summary && <ShareChip part={summary.acceptingDoctors} total={summary.totalDoctors} />}
        tone="up"
        icon={<Users size={18} strokeWidth={1.75} />}
      />
      <AdminStatCard
        label="Khung giá khám niêm yết"
        value={summary ? priceRange(summary) : '—'}
        chip={
          summary && (
            <AdminChangeChip tone="neutral">
              {`${formatNumberVN(summary.totalSpecialties)} danh mục`}
            </AdminChangeChip>
          )
        }
        chipBelow
        icon={<CreditCard size={18} strokeWidth={1.75} />}
      />
    </div>
  );
}

function ActiveToggle({ specialty }: { specialty: AdminSpecialty }) {
  const { showToast } = useToast();
  const update = useUpdateSpecialty();
  // Đang gửi thì hiện vị trí người dùng vừa chọn; lỗi thì tự về vị trí cũ.
  const checked = update.isPending ? Boolean(update.variables.body.isActive) : specialty.isActive;

  return (
    <Toggle
      tone="admin"
      className="align-middle"
      checked={checked}
      disabled={update.isPending}
      ariaLabel={`Nhận khám của khoa ${specialty.name}`}
      onChange={(isActive) =>
        update.mutate(
          { id: specialty.id, body: { isActive } },
          {
            onError: (error) =>
              showToast({ tone: 'error', title: 'Có lỗi xảy ra', description: error.message }),
          },
        )
      }
    />
  );
}

/** Bề rộng theo Figma, cộng 2 px vì Figma để hai cột cách nhau 16 px còn AdminTable là 14 px. */
function buildColumns(onEdit: (specialty: AdminSpecialty) => void): AdminColumn<AdminSpecialty>[] {
  return [
    {
      key: 'name',
      header: 'Chuyên khoa',
      width: 150,
      sortable: true,
      render: ({ name }) => (
        <span title={name} className="text-admin-nav">
          {name}
        </span>
      ),
    },
    {
      key: 'scope',
      header: 'Phạm vi khám',
      sortable: true,
      render: ({ shortDescription }) => (
        <span title={shortDescription || undefined} className="text-admin-text-secondary">
          {shortDescription || '—'}
        </span>
      ),
    },
    {
      key: 'price',
      header: 'Giá khám',
      width: 122,
      sortable: true,
      render: ({ price }) => <span className="text-admin-nav-active">{formatVND(price)}</span>,
    },
    {
      key: 'doctors',
      header: 'Số bác sĩ',
      width: 98,
      sortable: true,
      render: ({ doctorCount }) => (
        <span className="rounded-sm border border-admin-border bg-admin-bg px-2 py-0.5 text-admin-table-medium text-admin-text-secondary">
          {`${formatNumberVN(doctorCount)} bác sĩ`}
        </span>
      ),
    },
    {
      key: 'accepting',
      header: 'Đang nhận khám',
      width: 132,
      render: (specialty) => <ActiveToggle specialty={specialty} />,
    },
    {
      key: 'edit',
      header: 'Sửa',
      hideHeader: true,
      width: 48,
      align: 'right',
      render: (specialty) => (
        <button
          type="button"
          aria-label={`Sửa chuyên khoa ${specialty.name}`}
          onClick={() => onEdit(specialty)}
          className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[8px] bg-admin-bg align-middle hover:bg-admin-accent-soft"
        >
          <Pencil size={15} strokeWidth={1.75} aria-hidden="true" />
        </button>
      ),
    },
  ];
}

/** A4: danh mục chuyên khoa, bật tắt nhận khám và sửa thông tin, giá. */
export function AdminSpecialtiesPage() {
  const [params, setParams] = useSearchParams();
  const accepting = SPECIALTY_ACCEPTING.find((value) => value === params.get('accepting')) ?? 'ALL';
  const { data, error, isError, refetch } = useAdminSpecialties(accepting);
  const [sort, setSort] = useState<AdminSort>();
  const [editing, setEditing] = useState<AdminSpecialty | null>(null);

  const setAccepting = (value: SpecialtyAccepting) =>
    setParams(value === 'ALL' ? {} : { accepting: value }, { replace: true });
  const changeSort = (key: string) =>
    setSort((current) => ({
      key,
      direction: current?.key === key && current.direction === 'asc' ? 'desc' : 'asc',
    }));

  const isEmpty = data?.items.length === 0;

  return (
    <>
      <SpecialtySummary summary={data?.summary} />

      <section
        aria-label="Danh sách chuyên khoa"
        // Không có kết quả thì khung kéo hết chiều cao còn lại, màn trống nằm giữa.
        className={`overflow-hidden rounded-lg border border-admin-border bg-admin-surface ${isEmpty ? 'flex flex-1 flex-col' : ''}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
          <AdminSegmentedFilter
            label="Nhận khám"
            options={ACCEPTING_OPTIONS}
            value={accepting}
            onChange={setAccepting}
          />
          {data && (
            <p className="px-2.5 py-1 text-admin-table-medium text-admin-text-secondary">
              {`${formatNumberVN(data.items.length)} chuyên khoa`}
            </p>
          )}
        </div>

        {isError || !data ? (
          <AdminLoadError error={isError ? error : null} onRetry={() => void refetch()} />
        ) : isEmpty ? (
          <div className="flex flex-1 flex-col border-t border-admin-border-soft">
            <AdminEmptyState
              icon={<Stethoscope size={28} strokeWidth={1.75} />}
              title="Không có chuyên khoa nào"
              description={EMPTY_MESSAGES[accepting]}
              action={
                accepting !== 'ALL' && (
                  <AdminButton size="lg" onClick={() => setAccepting('ALL')}>
                    Đặt lại bộ lọc
                  </AdminButton>
                )
              }
            />
          </div>
        ) : (
          <AdminTable
            label="Chuyên khoa"
            columns={buildColumns(setEditing)}
            rows={sortRows(data.items, sort)}
            rowKey={(specialty) => specialty.id}
            sort={sort}
            onSortChange={changeSort}
            rowHeight={58}
          />
        )}
      </section>

      {editing && <EditSpecialtyDialog specialty={editing} onClose={() => setEditing(null)} />}
    </>
  );
}
