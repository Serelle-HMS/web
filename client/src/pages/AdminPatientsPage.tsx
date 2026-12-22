import { Check, FileText, Lock, LockOpen, SearchX, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { AdminPatient, AdminPatientsResponse } from '../api/types';
import {
  type AdminPatientFilters,
  PATIENT_PROFILES,
  PATIENT_STATUSES,
  useAdminPatients,
} from '../api/useAdminPatients';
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
} from '../components/admin';
import { formatNumberVN, formatPercentChange, formatPercentShare } from '../lib/numbers';
import { formatShortDateVN, nowVN } from '../lib/time';

const SEARCH_DELAY_MS = 300;
const EMPTY = '—';

const STATUS_LABELS = { ALL: 'Tất cả', ACTIVE: 'Hoạt động', LOCKED: 'Đã khóa' };
const PROFILE_LABELS = { ALL: 'Tất cả', DECLARED: 'Đã khai', UNDECLARED: 'Chưa khai' };

const STATUS_OPTIONS = PATIENT_STATUSES.map((value) => ({ value, label: STATUS_LABELS[value] }));
const PROFILE_OPTIONS = PATIENT_PROFILES.map((value) => ({ value, label: PROFILE_LABELS[value] }));

/** Đọc bộ lọc từ địa chỉ trang, giá trị lạ thì dùng mặc định. */
function readFilters(params: URLSearchParams): AdminPatientFilters {
  const status = PATIENT_STATUSES.find((value) => value === params.get('status')) ?? 'ALL';
  const profile = PATIENT_PROFILES.find((value) => value === params.get('profile')) ?? 'ALL';
  const page = Number(params.get('page'));
  return {
    status,
    profile,
    q: (params.get('q') ?? '').trim(),
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

/** "0901234567" thành "0901 234 567". */
function formatPhone(phone: string): string {
  return phone.replace(/^(\d{4})(\d{3})(\d{3})$/, '$1 $2 $3');
}

function muted(value: string | null) {
  return value ?? <span className="text-admin-text-secondary">{EMPTY}</span>;
}

function PatientSummary({ summary }: { summary?: AdminPatientsResponse['summary'] }) {
  const count = (value?: number) => (value === undefined ? EMPTY : formatNumberVN(value));
  const shareChip = (part: number, total: number, tone: 'up' | 'down' | 'neutral') => {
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

  return (
    <div className="flex gap-3.5">
      <AdminStatCard
        label="Tổng bệnh nhân"
        value={count(summary?.total)}
        chip={
          change != null && (
            <AdminChangeChip tone={change > 0 ? 'up' : change < 0 ? 'down' : 'neutral'}>
              {formatPercentChange(change)}
            </AdminChangeChip>
          )
        }
        icon={<Users size={18} strokeWidth={1.75} />}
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
        label="Chưa khai hồ sơ"
        value={count(summary?.undeclared)}
        chip={summary && shareChip(summary.undeclared, summary.total, 'neutral')}
        icon={<FileText size={18} strokeWidth={1.75} />}
      />
    </div>
  );
}

function patientColumns(
  onToggleLock: (patient: AdminPatient) => void,
): AdminColumn<AdminPatient>[] {
  return [
    {
      key: 'name',
      header: 'Người bệnh',
      render: (patient) => (
        <div className="min-w-0">
          <p className="truncate text-admin-nav">{patient.fullName ?? patient.email}</p>
          <p className="truncate text-admin-label text-admin-text-secondary">
            {patient.fullName === null ? 'Chưa khai hồ sơ' : patient.email}
          </p>
        </div>
      ),
    },
    { key: 'code', header: 'Mã BN', width: 88, render: (patient) => muted(patient.patientCode) },
    {
      key: 'dob',
      header: 'Ngày sinh',
      width: 96,
      render: (patient) => muted(patient.dateOfBirth && formatShortDateVN(patient.dateOfBirth)),
    },
    {
      key: 'phone',
      header: 'Số điện thoại',
      width: 114,
      render: (patient) => muted(patient.phone && formatPhone(patient.phone)),
    },
    {
      key: 'registered',
      header: 'Ngày đăng ký',
      width: 96,
      render: (patient) => nowVN(patient.registeredAt).format('DD/MM/YYYY'),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      width: 114,
      render: (patient) => (
        <AdminStatusChip tone={patient.isActive ? 'success' : 'danger'}>
          {patient.isActive ? 'Hoạt động' : 'Đã khóa'}
        </AdminStatusChip>
      ),
    },
    {
      key: 'action',
      header: 'Thao tác',
      width: 116,
      align: 'right',
      hideHeader: true,
      render: (patient) => {
        const Icon = patient.isActive ? Lock : LockOpen;
        return (
          <AdminButton
            icon={<Icon size={16} strokeWidth={1.75} aria-hidden="true" />}
            onClick={() => onToggleLock(patient)}
          >
            {patient.isActive ? 'Khóa' : 'Mở khóa'}
          </AdminButton>
        );
      },
    },
  ];
}

/** A3 · Bệnh nhân: tra cứu, lọc và khóa, mở khóa tài khoản người bệnh. */
export function AdminPatientsPage() {
  const [params, setParams] = useSearchParams();
  const filters = readFilters(params);
  const { data, error, isError, refetch } = useAdminPatients(filters);
  const [target, setTarget] = useState<LockTarget | null>(null);

  const [search, setSearch] = useState(filters.q);
  const [seenQuery, setSeenQuery] = useState(filters.q);
  // Địa chỉ đổi từ bên ngoài (bấm lại mục ở thanh bên, đặt lại bộ lọc) thì ô tìm đổi theo.
  if (filters.q !== seenQuery) {
    setSeenQuery(filters.q);
    if (search.trim() !== filters.q) setSearch(filters.q);
  }

  const update = useCallback(
    (changes: Partial<AdminPatientFilters>) => {
      // Đổi bộ lọc hay từ khóa thì quay về trang đầu.
      const next = { ...readFilters(params), page: 1, ...changes };
      const query = new URLSearchParams();
      if (next.status !== 'ALL') query.set('status', next.status);
      if (next.profile !== 'ALL') query.set('profile', next.profile);
      if (next.q) query.set('q', next.q);
      if (next.page > 1) query.set('page', String(next.page));
      setParams(query, { replace: true });
    },
    [params, setParams],
  );

  useEffect(() => {
    const value = search.trim();
    if (value === filters.q) return;
    const timer = setTimeout(() => update({ q: value }), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [search, filters.q, update]);

  // Khóa hết người ở trang cuối (đang lọc theo trạng thái) thì lùi về trang cuối còn dữ liệu.
  const lastPage = data && data.total > 0 ? Math.ceil(data.total / data.pageSize) : 1;
  const pastLastPage = data !== undefined && data.items.length === 0 && filters.page > lastPage;
  useEffect(() => {
    if (pastLastPage) update({ page: lastPage });
  }, [pastLastPage, lastPage, update]);

  const columns = patientColumns((patient) =>
    setTarget({
      userId: patient.userId,
      name: patient.fullName ?? patient.email,
      isActive: patient.isActive,
    }),
  );

  const resetFilters = () => {
    setSearch('');
    setParams(new URLSearchParams(), { replace: true });
  };

  return (
    <>
      <PatientSummary summary={data?.summary} />

      <section
        aria-label="Danh sách tài khoản bệnh nhân"
        className="overflow-hidden rounded-lg border border-admin-border bg-admin-surface"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <AdminSegmentedFilter
              label="Trạng thái"
              options={STATUS_OPTIONS}
              value={filters.status}
              onChange={(status) => update({ status })}
            />
            <AdminSegmentedFilter
              label="Hồ sơ"
              options={PROFILE_OPTIONS}
              value={filters.profile}
              onChange={(profile) => update({ profile })}
            />
          </div>
          <AdminSearchInput label="Tìm tên, email hoặc mã BN" value={search} onChange={setSearch} />
        </div>

        {isError ? (
          <div className="flex flex-col items-center gap-3 border-t border-admin-border-soft p-12">
            <p role="alert">{error.message}</p>
            <AdminButton size="lg" onClick={() => void refetch()}>
              Thử lại
            </AdminButton>
          </div>
        ) : !data ? (
          <p
            role="status"
            className="border-t border-admin-border-soft p-12 text-center text-admin-text-secondary"
          >
            Đang tải danh sách…
          </p>
        ) : data.total === 0 ? (
          <div className="border-t border-admin-border-soft">
            <AdminEmptyState
              icon={<SearchX size={28} strokeWidth={1.75} />}
              title="Không tìm thấy tài khoản"
              description="Thử tìm bằng tên, email hoặc mã người bệnh, hoặc đặt lại bộ lọc."
              action={
                <AdminButton size="lg" onClick={resetFilters}>
                  Đặt lại bộ lọc
                </AdminButton>
              }
            />
          </div>
        ) : (
          <AdminTable
            label="Tài khoản bệnh nhân"
            columns={columns}
            rows={data.items}
            rowKey={(patient) => patient.userId}
          />
        )}
      </section>

      {data && !isError && (
        <AdminPagination
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          itemLabel="tài khoản bệnh nhân"
          onPageChange={(page) => update({ page })}
        />
      )}

      <LockAccountDialog target={target} onClose={() => setTarget(null)} />
    </>
  );
}
