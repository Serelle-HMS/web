import { Calendar, Check, Lock, LockOpen, Search, Stethoscope, UserPlus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { AdminDoctor, AdminDoctorsResponse } from '../../api/types';
import {
  DOCTOR_STATUSES,
  type DoctorAccountFilters,
  useAdminDoctors,
} from '../../api/useAdminDoctors';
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
  AdminTable,
  LockAccountDialog,
  type LockTarget,
} from '../../components/admin';
import { AdminLoadError } from '../../components/admin/AdminLoadError';
import { useSearchDraft } from '../../components/admin/useSearchDraft';
import { formatNumberVN, formatPercentShare } from '../../lib/numbers';
import { nowVN } from '../../lib/time';
import { CreateDoctorDialog } from './CreateDoctorDialog';
import { doctorName } from './doctorDisplay';

const STATUS_LABELS = { ALL: 'Tất cả', ACTIVE: 'Hoạt động', LOCKED: 'Đã khóa' };
const STATUS_OPTIONS = DOCTOR_STATUSES.map((value) => ({ value, label: STATUS_LABELS[value] }));

/** Đọc bộ lọc từ địa chỉ trang, giá trị lạ thì dùng mặc định. */
function readFilters(params: URLSearchParams): DoctorAccountFilters {
  const status = DOCTOR_STATUSES.find((value) => value === params.get('status')) ?? 'ALL';
  const page = Number(params.get('page'));
  return {
    status,
    q: (params.get('q') ?? '').trim(),
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

function AccountSummary({ summary }: { summary?: AdminDoctorsResponse['summary'] }) {
  const count = (value?: number) => (value === undefined ? '—' : formatNumberVN(value));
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

  return (
    <div className="flex gap-3.5">
      <AdminStatCard
        label="Tổng bác sĩ"
        value={count(summary?.total)}
        chip={
          summary && (
            <AdminChangeChip tone="neutral">
              {`${formatNumberVN(summary.specialtyCount)} khoa`}
            </AdminChangeChip>
          )
        }
        icon={<Stethoscope size={18} strokeWidth={1.75} />}
      />
      <AdminStatCard
        label="Đang hoạt động"
        value={count(summary?.active)}
        tone="up"
        chip={summary && shareChip(summary.active, summary.total, 'up')}
        icon={<Check size={18} strokeWidth={1.75} />}
      />
      <AdminStatCard
        label="Đã khóa"
        value={count(summary?.locked)}
        tone="down"
        chip={summary && shareChip(summary.locked, summary.total, 'down')}
        icon={<Lock size={18} strokeWidth={1.75} />}
      />
      <AdminStatCard
        label="Đang nhận khám"
        value={summary ? `${count(summary.accepting)} / ${count(summary.total)}` : '—'}
        chip={summary && shareChip(summary.accepting, summary.total, 'up')}
        icon={<Calendar size={18} strokeWidth={1.75} />}
      />
    </div>
  );
}

function accountColumns(onToggleLock: (doctor: AdminDoctor) => void): AdminColumn<AdminDoctor>[] {
  return [
    {
      key: 'name',
      header: 'Họ tên và email',
      render: (doctor) => (
        <div className="min-w-0">
          <p className="truncate text-admin-nav">{doctorName(doctor)}</p>
          <p className="truncate text-admin-label text-admin-text-secondary">{doctor.email}</p>
        </div>
      ),
    },
    { key: 'specialty', header: 'Chuyên khoa', width: 162, render: (d) => d.specialty.name },
    {
      key: 'room',
      header: 'Phòng',
      width: 122,
      render: (doctor) => <span className="text-admin-text-secondary">{doctor.room || '—'}</span>,
    },
    {
      key: 'created',
      header: 'Ngày tạo',
      width: 130,
      render: (doctor) => (
        <span className="text-admin-text-secondary">
          {nowVN(doctor.createdAt).format('DD/MM/YYYY')}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      width: 130,
      render: (doctor) => (
        <AdminStatusChip tone={doctor.isActive ? 'success' : 'danger'}>
          {doctor.isActive ? 'Hoạt động' : 'Đã khóa'}
        </AdminStatusChip>
      ),
    },
    {
      key: 'action',
      header: 'Thao tác',
      width: 116,
      align: 'right',
      hideHeader: true,
      render: (doctor) => {
        const Icon = doctor.isActive ? Lock : LockOpen;
        return (
          <AdminButton
            icon={<Icon size={16} strokeWidth={1.75} aria-hidden="true" />}
            onClick={() => onToggleLock(doctor)}
          >
            {doctor.isActive ? 'Khóa' : 'Mở khóa'}
          </AdminButton>
        );
      },
    },
  ];
}

/** Tab Tài khoản của A5: tra cứu, tạo, khóa và mở khóa tài khoản bác sĩ. */
export function DoctorAccountsTab() {
  const [params, setParams] = useSearchParams();
  const filters = readFilters(params);
  const { data, error, isError, refetch } = useAdminDoctors(filters);
  const [target, setTarget] = useState<LockTarget | null>(null);
  const [creating, setCreating] = useState(false);

  const update = useCallback(
    (changes: Partial<DoctorAccountFilters>) => {
      // Đổi bộ lọc hay từ khóa thì quay về trang đầu.
      const next = { ...readFilters(params), page: 1, ...changes };
      const query = new URLSearchParams();
      if (next.status !== 'ALL') query.set('status', next.status);
      if (next.q) query.set('q', next.q);
      if (next.page > 1) query.set('page', String(next.page));
      setParams(query, { replace: true });
    },
    [params, setParams],
  );
  const commitSearch = useCallback((q: string) => update({ q }), [update]);
  const [search, setSearch] = useSearchDraft(filters.q, commitSearch);

  // Khóa hết người ở trang cuối (đang lọc theo trạng thái) thì lùi về trang cuối còn dữ liệu.
  const lastPage = data && data.total > 0 ? Math.ceil(data.total / data.pageSize) : 1;
  const pastLastPage = data !== undefined && data.items.length === 0 && filters.page > lastPage;
  useEffect(() => {
    if (pastLastPage) update({ page: lastPage });
  }, [pastLastPage, lastPage, update]);

  const columns = accountColumns((doctor) =>
    setTarget({ userId: doctor.userId, name: doctorName(doctor), isActive: doctor.isActive }),
  );

  const clearSearch = () => {
    // Không có từ khóa thì màn trống là do bộ lọc trạng thái.
    if (!filters.q) return update({ status: 'ALL' });
    setSearch('');
    update({ q: '' });
  };

  return (
    <>
      <AccountSummary summary={data?.summary} />

      <section
        aria-label="Danh sách tài khoản bác sĩ"
        // Không có kết quả thì khung kéo hết chiều cao còn lại, màn trống nằm giữa (Figma A2c).
        className={`overflow-hidden rounded-lg border border-admin-border bg-admin-surface ${data?.total === 0 ? 'flex flex-1 flex-col' : ''}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <AdminSegmentedFilter
              label="Trạng thái"
              options={STATUS_OPTIONS}
              value={filters.status}
              onChange={(status) => update({ status })}
            />
            <AdminSearchInput label="Tìm họ tên hoặc email" value={search} onChange={setSearch} />
          </div>
          <AdminButton
            variant="primary"
            className="px-5"
            icon={<UserPlus size={18} strokeWidth={1.75} aria-hidden="true" />}
            onClick={() => setCreating(true)}
          >
            Tạo tài khoản bác sĩ
          </AdminButton>
        </div>

        {isError || !data ? (
          <AdminLoadError error={isError ? error : null} onRetry={() => void refetch()} />
        ) : data.total === 0 ? (
          <div className="flex flex-1 flex-col border-t border-admin-border-soft">
            <AdminEmptyState
              icon={<Search size={28} strokeWidth={1.75} />}
              title="Không tìm thấy tài khoản"
              description="Thử tìm bằng họ tên hoặc email bác sĩ."
              action={
                <AdminButton size="lg" onClick={clearSearch}>
                  Xóa tìm kiếm
                </AdminButton>
              }
            />
          </div>
        ) : (
          <AdminTable
            label="Tài khoản bác sĩ"
            columns={columns}
            rows={data.items}
            rowKey={(doctor) => doctor.doctorId}
            rowHeight={62}
          />
        )}
      </section>

      {data && !isError && (
        <AdminPagination
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          itemLabel="tài khoản bác sĩ"
          onPageChange={(page) => update({ page })}
        />
      )}

      <LockAccountDialog target={target} onClose={() => setTarget(null)} />
      {creating && <CreateDoctorDialog onClose={() => setCreating(false)} />}
    </>
  );
}
