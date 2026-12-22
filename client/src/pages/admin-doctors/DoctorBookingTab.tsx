import { Calendar, Clock, Search, Stethoscope } from 'lucide-react';
import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { AdminDoctor, AdminDoctorsResponse } from '../../api/types';
import {
  DOCTOR_ACCEPTING,
  type DoctorBookingFilters,
  useAdminDoctors,
  useSetDoctorAccepting,
  useSpecialtyOptions,
} from '../../api/useAdminDoctors';
import {
  AdminButton,
  AdminChangeChip,
  type AdminColumn,
  AdminEmptyState,
  AdminSearchInput,
  AdminSegmentedFilter,
  AdminStatCard,
  AdminTable,
} from '../../components/admin';
import { AdminLoadError } from '../../components/admin/AdminLoadError';
import { AdminSelectFilter } from '../../components/admin/AdminSelectFilter';
import { useSearchDraft } from '../../components/admin/useSearchDraft';
import { useToast } from '../../components/Toast';
import { Toggle } from '../../components/Toggle';
import { formatNumberVN, formatPercentShare } from '../../lib/numbers';
import { DOCTOR_WEEKLY_CAPACITY } from '../../lib/rules';
import { doctorExperience, doctorInitials, doctorName } from './doctorDisplay';

const ACCEPTING_LABELS = { ALL: 'Tất cả', ACCEPTING: 'Đang nhận', PAUSED: 'Tạm ngưng' };
const ACCEPTING_OPTIONS = DOCTOR_ACCEPTING.map((value) => ({
  value,
  label: ACCEPTING_LABELS[value],
}));

/** Đọc bộ lọc từ địa chỉ trang, giá trị lạ thì dùng mặc định. */
function readFilters(params: URLSearchParams): DoctorBookingFilters {
  const accepting = DOCTOR_ACCEPTING.find((value) => value === params.get('accepting')) ?? 'ALL';
  const specialtyId = Number(params.get('specialtyId'));
  return {
    accepting,
    specialtyId: Number.isInteger(specialtyId) && specialtyId > 0 ? specialtyId : null,
    q: (params.get('q') ?? '').trim(),
  };
}

function BookingSummary({ summary }: { summary?: AdminDoctorsResponse['summary'] }) {
  const ofTotal = (value: number, total: number) =>
    `${formatNumberVN(value)} / ${formatNumberVN(total)}`;
  const share = summary && formatPercentShare(summary.accepting, summary.total);

  return (
    <div className="flex gap-3.5">
      <AdminStatCard
        label="Bác sĩ đang nhận khám"
        value={summary ? ofTotal(summary.accepting, summary.total) : '—'}
        chip={
          share && (
            <AdminChangeChip tone="up" arrow={false}>
              {share}
            </AdminChangeChip>
          )
        }
        icon={<Stethoscope size={18} strokeWidth={1.75} />}
      />
      <AdminStatCard
        label="Đang tạm ngưng nhận khám"
        value={summary ? ofTotal(summary.paused, summary.total) : '—'}
        tone="down"
        chip={
          summary && (
            <AdminChangeChip tone="down" arrow={false}>
              {`${formatNumberVN(summary.pausedLocked)} đã khóa`}
            </AdminChangeChip>
          )
        }
        icon={<Clock size={18} strokeWidth={1.75} />}
      />
      <AdminStatCard
        label="Sức chứa lịch khám tuần"
        value={summary ? `${formatNumberVN(summary.weeklyCapacity)} chỗ` : '—'}
        chip={
          <AdminChangeChip tone="neutral">
            {`${formatNumberVN(DOCTOR_WEEKLY_CAPACITY)} chỗ / bác sĩ`}
          </AdminChangeChip>
        }
        chipBelow
        icon={<Calendar size={18} strokeWidth={1.75} />}
      />
    </div>
  );
}

function AcceptingToggle({ doctor }: { doctor: AdminDoctor }) {
  const { showToast } = useToast();
  const setAccepting = useSetDoctorAccepting();
  // Đang gửi thì hiện vị trí người dùng vừa chọn; lỗi thì tự về vị trí cũ.
  const checked = setAccepting.isPending
    ? setAccepting.variables.isAcceptingBookings
    : doctor.isActive && doctor.isAcceptingBookings;

  return (
    <Toggle
      tone="admin"
      className="align-middle"
      checked={checked}
      // Tài khoản bị khóa luôn là tạm ngưng, mở khóa ở tab Tài khoản rồi mới bật lại được.
      disabled={!doctor.isActive || setAccepting.isPending}
      ariaLabel={`Nhận khám của ${doctorName(doctor)}`}
      onChange={(isAcceptingBookings) =>
        setAccepting.mutate(
          { doctorId: doctor.doctorId, isAcceptingBookings },
          {
            onError: (error) =>
              showToast({ tone: 'error', title: 'Có lỗi xảy ra', description: error.message }),
          },
        )
      }
    />
  );
}

function DoctorAvatar({ doctor }: { doctor: AdminDoctor }) {
  return doctor.avatarUrl ? (
    <img src={doctor.avatarUrl} alt="" className="size-9 shrink-0 rounded-pill object-cover" />
  ) : (
    <span
      aria-hidden="true"
      className="flex size-9 shrink-0 items-center justify-center rounded-pill bg-admin-accent-soft text-admin-table-medium text-admin-accent"
    >
      {doctorInitials(doctor.fullName)}
    </span>
  );
}

const COLUMNS: AdminColumn<AdminDoctor>[] = [
  {
    key: 'name',
    header: 'Bác sĩ',
    render: (doctor) => (
      <div className="flex min-w-0 items-center gap-3">
        <DoctorAvatar doctor={doctor} />
        <div className="min-w-0">
          <p className="truncate text-admin-nav">{doctorName(doctor)}</p>
          <p className="truncate text-admin-label text-admin-text-secondary">{doctor.email}</p>
        </div>
      </div>
    ),
  },
  { key: 'specialty', header: 'Chuyên khoa', width: 150, render: (d) => d.specialty.name },
  {
    key: 'room',
    header: 'Phòng, tầng',
    width: 170,
    render: (doctor) => (
      <span className="text-admin-text-secondary">
        {[doctor.room, doctor.floor].filter(Boolean).join(', ') || '—'}
      </span>
    ),
  },
  {
    key: 'experience',
    header: 'Kinh nghiệm',
    width: 118,
    render: (doctor) => (
      <span title={doctor.experience || undefined} className="text-admin-text-secondary">
        {doctorExperience(doctor.experience) ?? '—'}
      </span>
    ),
  },
  {
    key: 'accepting',
    header: 'Đang nhận khám',
    // Gồm cả chỗ của cột nút sửa trên Figma (đợt này chưa làm) để các cột khác đứng đúng vị trí.
    width: 194,
    render: (doctor) => <AcceptingToggle doctor={doctor} />,
  },
];

/** Tab Nhận khám của A5: bật tắt nhận đặt lịch của từng bác sĩ. */
export function DoctorBookingTab() {
  const [params, setParams] = useSearchParams();
  const filters = readFilters(params);
  const { data, error, isError, refetch } = useAdminDoctors(filters);
  const specialties = useSpecialtyOptions();

  const update = useCallback(
    (changes: Partial<DoctorBookingFilters>) => {
      const next = { ...readFilters(params), ...changes };
      const query = new URLSearchParams({ tab: 'nhan-kham' });
      if (next.accepting !== 'ALL') query.set('accepting', next.accepting);
      if (next.specialtyId !== null) query.set('specialtyId', String(next.specialtyId));
      if (next.q) query.set('q', next.q);
      setParams(query, { replace: true });
    },
    [params, setParams],
  );
  const commitSearch = useCallback((q: string) => update({ q }), [update]);
  const [search, setSearch] = useSearchDraft(filters.q, commitSearch);

  const specialtyOptions = [
    { value: '', label: 'Tất cả' },
    ...(specialties.data ?? []).map(({ id, name }) => ({ value: String(id), label: name })),
  ];

  const resetFilters = () => {
    setSearch('');
    update({ accepting: 'ALL', specialtyId: null, q: '' });
  };

  return (
    <>
      <BookingSummary summary={data?.summary} />

      <section
        aria-label="Danh sách bác sĩ nhận khám"
        // Không có kết quả thì khung kéo hết chiều cao còn lại, màn trống nằm giữa (Figma A2c).
        className={`overflow-hidden rounded-lg border border-admin-border bg-admin-surface ${data?.total === 0 ? 'flex flex-1 flex-col' : ''}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <AdminSegmentedFilter
              label="Nhận khám"
              options={ACCEPTING_OPTIONS}
              value={filters.accepting}
              onChange={(accepting) => update({ accepting })}
            />
            <AdminSelectFilter
              label="Chuyên khoa"
              options={specialtyOptions}
              value={filters.specialtyId === null ? '' : String(filters.specialtyId)}
              onChange={(value) => update({ specialtyId: value ? Number(value) : null })}
            />
          </div>
          <AdminSearchInput
            label="Tìm bác sĩ hoặc phòng"
            value={search}
            onChange={setSearch}
            widthClass="w-[220px]"
          />
        </div>

        {isError || !data ? (
          <AdminLoadError error={isError ? error : null} onRetry={() => void refetch()} />
        ) : data.total === 0 ? (
          <div className="flex flex-1 flex-col border-t border-admin-border-soft">
            <AdminEmptyState
              icon={<Search size={28} strokeWidth={1.75} />}
              title="Không tìm thấy bác sĩ"
              description="Thử tìm bằng tên bác sĩ hoặc phòng, hoặc đặt lại bộ lọc."
              action={
                <AdminButton size="lg" onClick={resetFilters}>
                  Đặt lại bộ lọc
                </AdminButton>
              }
            />
          </div>
        ) : (
          <AdminTable
            label="Bác sĩ nhận khám"
            columns={COLUMNS}
            rows={data.items}
            rowKey={(doctor) => doctor.doctorId}
            rowHeight={52}
          />
        )}
      </section>
    </>
  );
}
