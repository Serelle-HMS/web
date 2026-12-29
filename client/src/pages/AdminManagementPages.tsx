import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, FilePlus2, Lock, Pencil, Plus, Search, Unlock, UserPlus } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { api, ApiError } from '../api/client';
import type {
  AdminAppointmentsResponse,
  AdminArticleItem,
  AdminArticlesResponse,
  AdminDoctorItem,
  AdminDoctorsResponse,
  AdminPackageItem,
  AdminPackagesResponse,
  AdminPatientAccountItem,
  AdminPatientsResponse,
  AdminSpecialtiesResponse,
  AdminSpecialtyItem,
  ArticlePublishStatus,
  LockUserResponse,
} from '../api/types';
import { Modal, useToast } from '../components';
import { AdminPagination, TrendChip } from '../components/AdminCharts';
import { BookingSelect } from '../components/BookingSelect';
import { FEATURES } from '../lib/features';
import { ARTICLE_STATUS_LABELS } from '../lib/labels';
import { BOOKING_WINDOW_DAYS } from '../lib/rules';
import { addDays, formatIssuedDate, formatShortDateVN, formatVND, todayVN } from '../lib/time';
import { BookingMessage } from './BookingFrame';
import './AdminPortal.css';
import './DoctorPortal.css';

/* ============================================================================
   A3 · Quản lý tài khoản bệnh nhân (/admin/benh-nhan)
   ============================================================================ */
export function AdminPatientsPage() {
  const client = useQueryClient();
  const { showToast } = useToast();
  const [status, setStatus] = useState<'ALL' | 'ACTIVE' | 'LOCKED'>('ALL');
  const [profile, setProfile] = useState<'ALL' | 'DECLARED' | 'UNDECLARED'>('ALL');
  const [qDraft, setQDraft] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [lockTarget, setLockTarget] = useState<AdminPatientAccountItem | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQ(qDraft.trim());
      setPage(1);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [qDraft]);

  const query = useQuery({
    queryKey: ['admin', 'patients', status, profile, q, page],
    queryFn: ({ signal }) => {
      const qs = new URLSearchParams({ status, profile, page: String(page) });
      if (q) qs.set('q', q);
      return api.get<AdminPatientsResponse>(`/api/admin/patients?${qs}`, { signal });
    },
  });

  const lockMutation = useMutation({
    mutationFn: (payload: { userId: number; locked: boolean }) =>
      api.patch<LockUserResponse>(`/api/admin/users/${payload.userId}/lock`, {
        locked: payload.locked,
      }),
    onSuccess: (res, vars) => {
      void client.invalidateQueries({ queryKey: ['admin', 'patients'] });
      void client.invalidateQueries({ queryKey: ['admin', 'audit-logs'] });
      setLockTarget(null);
      showToast({
        tone: 'success',
        title: vars.locked ? 'Đã khóa tài khoản bệnh nhân' : 'Đã mở khóa tài khoản bệnh nhân',
        description: res.isActive
          ? 'Tài khoản có thể đăng nhập trở lại bình thường.'
          : 'Phiên đăng nhập của tài khoản này đã bị vô hiệu hóa; hồ sơ cũ được giữ nguyên.',
      });
    },
    onError: (err) => {
      showToast({
        tone: 'danger',
        title: 'Không thể cập nhật trạng thái tài khoản',
        description: err instanceof Error ? err.message : 'Vui lòng thử lại.',
      });
    },
  });

  const s = query.data?.summary;
  const undeclaredRate = s && s.total > 0 ? Math.round((s.undeclared / s.total) * 1000) / 10 : 0;

  return (
    <div className="doc-page">
      <div className="doc-head">
        <div>
          <h1 className="doc-head__title">Quản lý tài khoản bệnh nhân</h1>
          <p className="doc-head__sub">
            Tìm kiếm tài khoản, theo dõi tình trạng khai hồ sơ và khóa hoặc mở khóa khi cần (không
            xóa hồ sơ đã lưu).
          </p>
        </div>
      </div>

      <div className="adm-metric-bar" aria-label="Thống kê tài khoản bệnh nhân">
        <div className="adm-metric-cell">
          <span className="adm-metric-cell__label">Tổng tài khoản bệnh nhân</span>
          <strong className="adm-metric-cell__value">
            {(s?.total ?? 0).toLocaleString('vi-VN')}
          </strong>
          {s && (
            <div className="adm-metric-cell__sub">
              <TrendChip value={s.totalChange} />
              <span>So với 30 ngày trước</span>
            </div>
          )}
        </div>

        <div className="adm-metric-cell">
          <span className="adm-metric-cell__label">Đang hoạt động</span>
          <strong className="adm-metric-cell__value">
            {(s?.active ?? 0).toLocaleString('vi-VN')}
          </strong>
        </div>

        <div className="adm-metric-cell">
          <span className="adm-metric-cell__label">Đã khóa</span>
          <strong className="adm-metric-cell__value">
            {(s?.locked ?? 0).toLocaleString('vi-VN')}
          </strong>
        </div>

        <div className="adm-metric-cell">
          <span className="adm-metric-cell__label">Chưa khai hồ sơ</span>
          <strong className="adm-metric-cell__value">
            {(s?.undeclared ?? 0).toLocaleString('vi-VN')}
          </strong>
          <div className="adm-metric-cell__sub">
            Chiếm {String(undeclaredRate).replace('.', ',')}%
          </div>
        </div>
      </div>

      <div className="doc-toolbar">
        <div className="doc-toolbar__group">
          <div className="doc-search-wrap">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              className="doc-input min-w-[270px]"
              placeholder="Tìm tên, email hoặc mã BN…"
              aria-label="Tìm tên, email hoặc mã bệnh nhân"
              value={qDraft}
              onChange={(e) => setQDraft(e.target.value)}
            />
          </div>

          <div className="w-[180px]">
            <BookingSelect
              size="compact"
              ariaLabel="Lọc tình trạng hồ sơ"
              value={profile}
              options={[
                { value: 'ALL', label: 'Mọi hồ sơ' },
                { value: 'DECLARED', label: 'Đã khai hồ sơ' },
                { value: 'UNDECLARED', label: 'Chưa khai hồ sơ' },
              ]}
              onChange={(v) => {
                setProfile(v as 'ALL' | 'DECLARED' | 'UNDECLARED');
                setPage(1);
              }}
            />
          </div>
        </div>

        <div className="doc-tabs" role="group" aria-label="Lọc trạng thái tài khoản">
          {(
            [
              ['ALL', 'Tất cả'],
              ['ACTIVE', 'Hoạt động'],
              ['LOCKED', 'Đã khóa'],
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
          <div className="doc-card__body grid justify-items-center gap-2.5 py-10 text-center">
            <p className="m-0 text-[14px] text-ink-secondary">
              Không tìm thấy tài khoản bệnh nhân phù hợp bộ lọc hiện tại.
            </p>
            <button
              type="button"
              className="doc-btn doc-btn--soft"
              onClick={() => {
                setStatus('ALL');
                setProfile('ALL');
                setQDraft('');
                setQ('');
                setPage(1);
              }}
            >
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
                  <th>Người bệnh / Email</th>
                  <th>Mã BN</th>
                  <th>Ngày sinh</th>
                  <th>Số điện thoại</th>
                  <th>Ngày đăng ký</th>
                  <th>Trạng thái</th>
                  <th className="text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {query.data.items.map((item) => (
                  <tr key={item.userId}>
                    <td>
                      {item.fullName ? (
                        <div className="font-medium text-ink">{item.fullName}</div>
                      ) : (
                        <span className="doc-pill" data-tone="UNDECLARED">
                          Chưa khai hồ sơ
                        </span>
                      )}
                      <div className="text-[12px] text-ink-muted">{item.email}</div>
                    </td>
                    <td className="font-medium text-brand-ink tabular-nums">
                      {item.patientCode ?? '—'}
                    </td>
                    <td className="text-ink-secondary tabular-nums">
                      {item.dateOfBirth ? formatShortDateVN(item.dateOfBirth) : '—'}
                    </td>
                    <td className="text-ink-secondary tabular-nums">{item.phone ?? '—'}</td>
                    <td className="text-ink-secondary tabular-nums">
                      {formatIssuedDate(item.registeredAt)}
                    </td>
                    <td>
                      <span className="doc-pill" data-tone={item.isActive ? 'COMPLETED' : 'HAS'}>
                        {item.isActive ? 'Hoạt động' : 'Đã khóa'}
                      </span>
                    </td>
                    <td className="text-right">
                      <button
                        type="button"
                        className={
                          item.isActive
                            ? 'doc-btn doc-btn--danger-outline min-w-[110px] justify-center'
                            : 'doc-btn min-w-[110px] justify-center'
                        }
                        onClick={() => setLockTarget(item)}
                      >
                        {item.isActive ? (
                          <>
                            <Lock size={14} aria-hidden="true" />
                            Khóa
                          </>
                        ) : (
                          <>
                            <Unlock size={14} aria-hidden="true" />
                            Mở khóa
                          </>
                        )}
                      </button>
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

      <Modal
        open={Boolean(lockTarget)}
        onClose={() => setLockTarget(null)}
        title={lockTarget?.isActive ? 'Khóa tài khoản này?' : 'Mở khóa tài khoản này?'}
        actions={
          lockTarget && (
            <>
              <button type="button" className="doc-btn" onClick={() => setLockTarget(null)}>
                Hủy
              </button>
              <button
                type="button"
                className="doc-btn doc-btn--primary"
                disabled={lockMutation.isPending}
                onClick={() =>
                  lockMutation.mutate({
                    userId: lockTarget.userId,
                    locked: lockTarget.isActive,
                  })
                }
              >
                {lockTarget.isActive ? 'Xác nhận khóa' : 'Xác nhận mở khóa'}
              </button>
            </>
          )
        }
      >
        {lockTarget && (
          <p className="m-0 leading-relaxed text-ink-secondary">
            {lockTarget.isActive ? (
              <>
                <strong className="text-ink">{lockTarget.fullName ?? lockTarget.email}</strong> sẽ
                không đăng nhập được cho đến khi được mở khóa. Hồ sơ khám đã lưu không bị xóa.
              </>
            ) : (
              <>
                <strong className="text-ink">{lockTarget.fullName ?? lockTarget.email}</strong> sẽ
                được khôi phục quyền đăng nhập hệ thống.
              </>
            )}
          </p>
        )}
      </Modal>
    </div>
  );
}

/* ============================================================================
   A4 · Quản lý chuyên khoa & bảng giá gói khám (/admin/chuyen-khoa)
   ============================================================================ */
export function AdminSpecialtiesPage() {
  const client = useQueryClient();
  const { showToast } = useToast();
  const [tab, setTab] = useState<'SPECIALTIES' | 'PACKAGES'>('SPECIALTIES');
  const [accepting, setAccepting] = useState<'ALL' | 'ACTIVE' | 'PAUSED'>('ALL');
  const [editing, setEditing] = useState<AdminSpecialtyItem | null>(null);

  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editNote, setEditNote] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editActive, setEditActive] = useState(true);
  const [editError, setEditError] = useState('');

  // Tab Bảng giá gói khám
  const [pkgStatus, setPkgStatus] = useState<'ALL' | 'ACTIVE' | 'PAUSED'>('ALL');
  const [pkgQDraft, setPkgQDraft] = useState('');
  const [pkgQ, setPkgQ] = useState('');
  const [editingPkg, setEditingPkg] = useState<AdminPackageItem | null>(null);
  const [pkgName, setPkgName] = useState('');
  const [pkgAudience, setPkgAudience] = useState('');
  const [pkgDesc, setPkgDesc] = useState('');
  const [pkgConsultPrice, setPkgConsultPrice] = useState(false);
  const [pkgPrice, setPkgPrice] = useState('');
  const [pkgActive, setPkgActive] = useState(true);
  const [pkgError, setPkgError] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPkgQ(pkgQDraft.trim());
    }, 220);
    return () => window.clearTimeout(timer);
  }, [pkgQDraft]);

  const query = useQuery({
    queryKey: ['admin', 'specialties', accepting],
    queryFn: ({ signal }) =>
      api.get<AdminSpecialtiesResponse>(`/api/admin/specialties?accepting=${accepting}`, {
        signal,
      }),
  });

  const packagesQuery = useQuery({
    queryKey: ['admin', 'packages', pkgStatus, pkgQ],
    queryFn: ({ signal }) => {
      const qs = new URLSearchParams({ status: pkgStatus });
      if (pkgQ) qs.set('q', pkgQ);
      return api.get<AdminPackagesResponse>(`/api/admin/packages?${qs}`, { signal });
    },
    enabled: FEATURES.healthPackages,
  });

  function openEdit(item: AdminSpecialtyItem) {
    setEditing(item);
    setEditName(item.name);
    setEditDesc(item.shortDescription);
    setEditNote(item.note);
    setEditPrice(String(item.price));
    setEditActive(item.isActive);
    setEditError('');
  }

  function openEditPkg(item: AdminPackageItem) {
    setEditingPkg(item);
    setPkgName(item.name);
    setPkgAudience(item.audience);
    setPkgDesc(item.description);
    setPkgConsultPrice(item.price === null);
    setPkgPrice(item.price !== null ? String(item.price) : '');
    setPkgActive(item.isActive);
    setPkgError('');
  }

  const updateMutation = useMutation({
    mutationFn: (payload: { id: number; body: Partial<AdminSpecialtyItem> }) =>
      api.patch<AdminSpecialtyItem>(`/api/admin/specialties/${payload.id}`, payload.body),
    onSuccess: (updated) => {
      void client.invalidateQueries({ queryKey: ['admin', 'specialties'] });
      void client.invalidateQueries({ queryKey: ['specialties'] });
      void client.invalidateQueries({ queryKey: ['admin', 'stats'] });
      void client.invalidateQueries({ queryKey: ['admin', 'payments'] });
      void client.invalidateQueries({ queryKey: ['admin', 'audit-logs'] });
      setEditing(null);
      showToast({
        tone: 'success',
        title: `Đã cập nhật chuyên khoa ${updated.name}`,
        description: updated.isActive
          ? `Giá niêm yết hiện tại: ${formatVND(updated.price)}`
          : 'Chuyên khoa đã tạm ngưng nhận đặt lịch mới.',
      });
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.message : 'Không thể lưu thay đổi chuyên khoa.';
      if (editing) setEditError(msg);
      else showToast({ tone: 'danger', title: msg });
    },
  });

  const updatePackageMutation = useMutation({
    mutationFn: (payload: { slug: string; body: Partial<AdminPackageItem> }) =>
      api.patch<AdminPackageItem>(`/api/admin/packages/${payload.slug}`, payload.body),
    onSuccess: (updated) => {
      void client.invalidateQueries({ queryKey: ['admin', 'packages'] });
      void client.invalidateQueries({ queryKey: ['health-packages'] });
      void client.invalidateQueries({ queryKey: ['admin', 'audit-logs'] });
      setEditingPkg(null);
      showToast({
        tone: 'success',
        title: `Đã cập nhật ${updated.name}`,
        description: !updated.isActive
          ? 'Gói khám đã tạm ngưng hiển thị trên danh mục đặt lịch.'
          : updated.price !== null
            ? `Giá gói niêm yết: ${formatVND(updated.price)}`
            : 'Đang hiển thị trạng thái Liên hệ tư vấn.',
      });
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.message : 'Không thể lưu thay đổi gói khám.';
      if (editingPkg) setPkgError(msg);
      else showToast({ tone: 'danger', title: msg });
    },
  });

  const s = query.data?.summary;
  const ps = packagesQuery.data?.summary;

  return (
    <div className="doc-page">
      <div className="doc-head">
        <div>
          <h1 className="doc-head__title">Quản lý chuyên khoa &amp; bảng giá</h1>
          <p className="doc-head__sub">
            {FEATURES.healthPackages
              ? 'Điều chỉnh giá khám chuyên khoa, bảng giá gói khám sức khỏe và trạng thái áp dụng đặt lịch mới.'
              : 'Điều chỉnh giá khám chuyên khoa và trạng thái áp dụng đặt lịch mới.'}
          </p>
        </div>
        {FEATURES.healthPackages && (
          <div className="doc-tabs" role="tablist" aria-label="Phân loại bảng giá dịch vụ">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'SPECIALTIES'}
              aria-pressed={tab === 'SPECIALTIES'}
              onClick={() => setTab('SPECIALTIES')}
            >
              Khám chuyên khoa{s ? ` (${s.totalSpecialties})` : ''}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'PACKAGES'}
              aria-pressed={tab === 'PACKAGES'}
              onClick={() => setTab('PACKAGES')}
            >
              Bảng giá gói khám{ps ? ` (${ps.total})` : ''}
            </button>
          </div>
        )}
      </div>

      {tab === 'SPECIALTIES' ? (
        <>
          <div className="adm-metric-bar adm-metric-bar--3" aria-label="Thống kê chuyên khoa">
            <div className="adm-metric-cell">
              <span className="adm-metric-cell__label">Chuyên khoa đang nhận khám</span>
              <strong className="adm-metric-cell__value">
                {s ? `${s.activeSpecialties}/${s.totalSpecialties}` : '—'}
              </strong>
            </div>

            <div className="adm-metric-cell">
              <span className="adm-metric-cell__label">Bác sĩ đang nhận khám</span>
              <strong className="adm-metric-cell__value">
                {s ? `${s.acceptingDoctors}/${s.totalDoctors}` : '—'}
              </strong>
              {s && <div className="adm-metric-cell__sub">Trên tổng {s.totalDoctors} bác sĩ</div>}
            </div>

            <div className="adm-metric-cell">
              <span className="adm-metric-cell__label">Khung giá chuyên khoa</span>
              <strong className="adm-metric-cell__value adm-metric-cell__value--range">
                {s ? `${formatVND(s.minPrice)} – ${formatVND(s.maxPrice)}` : '—'}
              </strong>
              {s && <div className="adm-metric-cell__sub">{s.totalSpecialties} chuyên khoa</div>}
            </div>
          </div>

          <div className="doc-toolbar">
            <div className="doc-tabs" role="group" aria-label="Lọc trạng thái nhận khám">
              {(
                [
                  ['ALL', 'Tất cả'],
                  ['ACTIVE', 'Đang nhận'],
                  ['PAUSED', 'Tạm ngưng'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={accepting === key}
                  onClick={() => setAccepting(key)}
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
              <div className="doc-card__body grid justify-items-center gap-2.5 py-10 text-center">
                <p className="m-0 text-[14px] text-ink-secondary">
                  Không có chuyên khoa nào phù hợp bộ lọc hiện tại.
                </p>
                <button
                  type="button"
                  className="doc-btn doc-btn--soft"
                  onClick={() => setAccepting('ALL')}
                >
                  Xem tất cả chuyên khoa
                </button>
              </div>
            </div>
          ) : (
            <div className="doc-card">
              <div className="doc-table-wrap">
                <table className="doc-table">
                  <thead>
                    <tr>
                      <th>Chuyên khoa</th>
                      <th>Phạm vi khám</th>
                      <th>Giá khám</th>
                      <th>Số bác sĩ</th>
                      <th>Đang nhận khám</th>
                      <th className="text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {query.data.items.map((item) => (
                      <tr key={item.id}>
                        <td className="font-medium text-ink">{item.name}</td>
                        <td className="max-w-[340px] text-ink-secondary">
                          <span className="line-clamp-1">{item.shortDescription}</span>
                        </td>
                        <td className="font-medium text-brand-ink tabular-nums">
                          {formatVND(item.price)}
                        </td>
                        <td className="tabular-nums text-ink">{item.doctorCount} bác sĩ</td>
                        <td>
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              role="switch"
                              aria-checked={item.isActive}
                              aria-label={`Bật hoặc tắt nhận khám khoa ${item.name}`}
                              className="adm-switch"
                              disabled={updateMutation.isPending}
                              onClick={() =>
                                updateMutation.mutate({
                                  id: item.id,
                                  body: { isActive: !item.isActive },
                                })
                              }
                            >
                              <span className="adm-switch__thumb" />
                            </button>
                            <span className="text-[12.5px] font-medium text-ink-secondary">
                              {item.isActive ? 'Đang nhận' : 'Tạm ngưng'}
                            </span>
                          </div>
                        </td>
                        <td className="text-right">
                          <button type="button" className="doc-btn" onClick={() => openEdit(item)}>
                            <Pencil size={14} aria-hidden="true" />
                            Sửa
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="adm-metric-bar adm-metric-bar--3" aria-label="Thống kê gói khám sức khỏe">
            <div className="adm-metric-cell">
              <span className="adm-metric-cell__label">Gói khám đang áp dụng</span>
              <strong className="adm-metric-cell__value">
                {ps ? `${ps.active}/${ps.total}` : '—'}
              </strong>
              <div className="adm-metric-cell__sub">
                {ps?.paused ? `${ps.paused} gói đang tạm ngưng` : 'Đồng bộ với danh mục công khai'}
              </div>
            </div>

            <div className="adm-metric-cell">
              <span className="adm-metric-cell__label">Gói đã niêm yết giá</span>
              <strong className="adm-metric-cell__value">
                {ps ? `${ps.pricedCount}/${ps.total}` : '—'}
              </strong>
              <div className="adm-metric-cell__sub">
                {ps ? `${ps.total - ps.pricedCount} gói báo giá tư vấn` : ''}
              </div>
            </div>

            <div className="adm-metric-cell">
              <span className="adm-metric-cell__label">Khung giá gói khám</span>
              <strong className="adm-metric-cell__value adm-metric-cell__value--range">
                {ps && ps.minPrice !== null && ps.maxPrice !== null
                  ? `${formatVND(ps.minPrice)} – ${formatVND(ps.maxPrice)}`
                  : '—'}
              </strong>
              <div className="adm-metric-cell__sub">Áp dụng khi đặt lịch theo gói</div>
            </div>
          </div>

          <div className="doc-toolbar">
            <div className="doc-tabs" role="group" aria-label="Lọc trạng thái gói khám">
              {(
                [
                  ['ALL', 'Tất cả'],
                  ['ACTIVE', 'Đang áp dụng'],
                  ['PAUSED', 'Tạm ngưng'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={pkgStatus === key}
                  onClick={() => setPkgStatus(key)}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="doc-search-wrap">
              <Search size={15} aria-hidden="true" />
              <input
                type="search"
                className="doc-input"
                placeholder="Tìm tên gói, đối tượng, khoa…"
                value={pkgQDraft}
                onChange={(e) => setPkgQDraft(e.target.value)}
              />
            </div>
          </div>

          {!packagesQuery.data ? (
            <BookingMessage
              loading={packagesQuery.isPending}
              error={packagesQuery.error}
              onRetry={() => void packagesQuery.refetch()}
            />
          ) : packagesQuery.data.items.length === 0 ? (
            <div className="doc-card">
              <div className="doc-empty">Không có gói khám phù hợp bộ lọc hiện tại.</div>
            </div>
          ) : (
            <div className="doc-card">
              <div className="doc-table-wrap">
                <table className="doc-table">
                  <thead>
                    <tr>
                      <th>Gói khám sức khỏe</th>
                      <th>Đối tượng áp dụng</th>
                      <th>Danh mục</th>
                      <th>Giá gói niêm yết</th>
                      <th>Trạng thái</th>
                      <th className="text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {packagesQuery.data.items.map((pkg) => (
                      <tr key={pkg.slug}>
                        <td>
                          <div className="font-medium text-ink">{pkg.name}</div>
                          <div className="text-[12px] text-ink-muted">
                            {pkg.specialties.join(' · ')}
                          </div>
                        </td>
                        <td className="max-w-[260px] text-ink-secondary">
                          <span className="line-clamp-2">{pkg.audience}</span>
                        </td>
                        <td className="tabular-nums text-ink">{pkg.itemCount} hạng mục</td>
                        <td className="tabular-nums">
                          {pkg.price !== null ? (
                            <span className="font-medium text-brand-ink">
                              {formatVND(pkg.price)}
                            </span>
                          ) : (
                            <span className="doc-pill" data-tone="MUTED">
                              Liên hệ tư vấn
                            </span>
                          )}
                        </td>
                        <td>
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              role="switch"
                              aria-checked={pkg.isActive}
                              aria-label={`Bật hoặc tắt gói ${pkg.name}`}
                              className="adm-switch"
                              disabled={updatePackageMutation.isPending}
                              onClick={() =>
                                updatePackageMutation.mutate({
                                  slug: pkg.slug,
                                  body: { isActive: !pkg.isActive },
                                })
                              }
                            >
                              <span className="adm-switch__thumb" />
                            </button>
                            <span className="text-[12.5px] font-medium text-ink-secondary">
                              {pkg.isActive ? 'Đang áp dụng' : 'Tạm ngưng'}
                            </span>
                          </div>
                        </td>
                        <td className="text-right">
                          <button
                            type="button"
                            className="doc-btn"
                            onClick={() => openEditPkg(pkg)}
                          >
                            <Pencil size={14} aria-hidden="true" />
                            Sửa giá
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing ? `Sửa chuyên khoa · ${editing.name}` : 'Sửa chuyên khoa'}
        maxWidthClass="max-w-[560px]"
      >
        {editing && (
          <form
            noValidate
            className="grid gap-4"
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              const cleanName = editName.trim();
              const parsedPrice = Number(editPrice);
              if (!cleanName) {
                setEditError('Tên chuyên khoa không được để trống.');
                return;
              }
              if (
                !Number.isFinite(parsedPrice) ||
                !Number.isInteger(parsedPrice) ||
                parsedPrice < 1000 ||
                parsedPrice > 10_000_000
              ) {
                setEditError('Giá khám phải là số nguyên từ 1.000 đ đến 10.000.000 đ.');
                return;
              }
              setEditError('');
              updateMutation.mutate({
                id: editing.id,
                body: {
                  name: cleanName,
                  shortDescription: editDesc.trim(),
                  note: editNote.trim(),
                  price: parsedPrice,
                  isActive: editActive,
                },
              });
            }}
          >
            <label className="grid gap-1.5 text-[13px] font-semibold text-ink">
              Tên chuyên khoa *
              <input
                type="text"
                required
                className="doc-input"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
            </label>

            <label className="grid gap-1.5 text-[13px] font-semibold text-ink">
              Phạm vi khám
              <textarea
                rows={2}
                className="doc-textarea"
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
              />
            </label>

            <label className="grid gap-1.5 text-[13px] font-semibold text-ink">
              Lưu ý trước khi khám
              <textarea
                rows={2}
                className="doc-textarea"
                value={editNote}
                onChange={(e) => setEditNote(e.target.value)}
              />
            </label>

            <div>
              <label className="grid gap-1.5 text-[13px] font-semibold text-ink">
                Giá khám niêm yết (đồng) *
                <input
                  type="number"
                  min={1000}
                  max={10000000}
                  step={1000}
                  required
                  className="doc-input tabular-nums"
                  value={editPrice}
                  onChange={(e) => setEditPrice(e.target.value)}
                />
              </label>
              <p className="mt-1 mb-0 text-[12px] text-brand-ink">
                Giá mới chỉ áp dụng cho lịch đặt sau khi lưu.
              </p>
            </div>

            <div className="flex items-center justify-between rounded-[10px] border border-[#dce7ea] bg-[#f8fbfc] px-3.5 py-2.5">
              <div>
                <strong className="block text-[13px] text-ink">Đang nhận khám</strong>
                <span className="text-[12px] text-ink-secondary">
                  Khi tạm ngưng, chuyên khoa sẽ ẩn ở bước đặt lịch mới.
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={editActive}
                className="adm-switch"
                onClick={() => setEditActive((v) => !v)}
              >
                <span className="adm-switch__thumb" />
              </button>
            </div>

            {editError && (
              <p role="alert" className="m-0 text-[13px] font-medium text-danger-text">
                {editError}
              </p>
            )}

            <div className="flex justify-end gap-2.5 pt-2">
              <button type="button" className="doc-btn" onClick={() => setEditing(null)}>
                Hủy
              </button>
              <button
                type="submit"
                className="doc-btn doc-btn--primary"
                disabled={updateMutation.isPending}
              >
                {updateMutation.isPending ? 'Đang lưu…' : 'Lưu thay đổi'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(editingPkg)}
        onClose={() => setEditingPkg(null)}
        title={editingPkg ? `Cập nhật giá gói · ${editingPkg.name}` : 'Cập nhật giá gói khám'}
        maxWidthClass="max-w-[560px]"
      >
        {editingPkg && (
          <form
            noValidate
            className="grid gap-4"
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              const cleanName = pkgName.trim();
              if (!cleanName) {
                setPkgError('Tên gói khám không được để trống.');
                return;
              }
              let nextPrice: number | null = null;
              if (!pkgConsultPrice) {
                const parsed = Number(pkgPrice);
                if (
                  !pkgPrice.trim() ||
                  !Number.isFinite(parsed) ||
                  !Number.isInteger(parsed) ||
                  parsed < 1000 ||
                  parsed > 50_000_000
                ) {
                  setPkgError('Giá gói khám phải là số nguyên từ 1.000 đ đến 50.000.000 đ.');
                  return;
                }
                nextPrice = parsed;
              }
              setPkgError('');
              updatePackageMutation.mutate({
                slug: editingPkg.slug,
                body: {
                  name: cleanName,
                  audience: pkgAudience.trim(),
                  description: pkgDesc.trim(),
                  price: nextPrice,
                  isActive: pkgActive,
                },
              });
            }}
          >
            <label className="grid gap-1.5 text-[13px] font-semibold text-ink">
              Tên gói khám *
              <input
                type="text"
                required
                className="doc-input"
                value={pkgName}
                onChange={(e) => setPkgName(e.target.value)}
              />
            </label>

            <label className="grid gap-1.5 text-[13px] font-semibold text-ink">
              Đối tượng áp dụng
              <input
                type="text"
                className="doc-input"
                value={pkgAudience}
                onChange={(e) => setPkgAudience(e.target.value)}
              />
            </label>

            <label className="grid gap-1.5 text-[13px] font-semibold text-ink">
              Mô tả ngắn
              <textarea
                rows={2}
                className="doc-textarea"
                value={pkgDesc}
                onChange={(e) => setPkgDesc(e.target.value)}
              />
            </label>

            <div className="grid gap-2">
              <label className="flex cursor-pointer items-center gap-2 text-[13px] font-medium text-ink">
                <input
                  type="checkbox"
                  checked={pkgConsultPrice}
                  onChange={(e) => setPkgConsultPrice(e.target.checked)}
                />
                Báo giá &ldquo;Liên hệ tư vấn&rdquo; thay cho giá cố định
              </label>

              {!pkgConsultPrice && (
                <label className="grid gap-1.5 text-[13px] font-semibold text-ink">
                  Giá gói niêm yết (đồng) *
                  <input
                    type="number"
                    min={1000}
                    max={50000000}
                    step={1000}
                    required
                    className="doc-input tabular-nums"
                    value={pkgPrice}
                    onChange={(e) => setPkgPrice(e.target.value)}
                  />
                </label>
              )}
              <p className="m-0 text-[12px] text-brand-ink">
                Thay đổi sẽ cập nhật ngay trên trang Gói khám công khai và áp dụng cho lịch đặt mới.
              </p>
            </div>

            <div className="flex items-center justify-between rounded-[10px] border border-[#dce7ea] bg-[#f8fbfc] px-3.5 py-2.5">
              <div>
                <strong className="block text-[13px] text-ink">Đang áp dụng gói</strong>
                <span className="text-[12px] text-ink-secondary">
                  Khi tạm ngưng, gói khám sẽ ẩn khỏi trang Gói khám và đặt lịch theo gói.
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={pkgActive}
                className="adm-switch"
                onClick={() => setPkgActive((v) => !v)}
              >
                <span className="adm-switch__thumb" />
              </button>
            </div>

            {pkgError && (
              <p role="alert" className="m-0 text-[13px] font-medium text-danger-text">
                {pkgError}
              </p>
            )}

            <div className="flex justify-end gap-2.5 pt-2">
              <button type="button" className="doc-btn" onClick={() => setEditingPkg(null)}>
                Hủy
              </button>
              <button
                type="submit"
                className="doc-btn doc-btn--primary"
                disabled={updatePackageMutation.isPending}
              >
                {updatePackageMutation.isPending ? 'Đang lưu…' : 'Lưu thay đổi'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

/* ============================================================================
   A5 · Quản lý bác sĩ (/admin/bac-si) — Tab Tài khoản & Tab Nhận khám
   ============================================================================ */
export function AdminDoctorsPage() {
  const client = useQueryClient();
  const { showToast } = useToast();
  const [tab, setTab] = useState<'ACCOUNTS' | 'ACCEPTING'>('ACCOUNTS');

  // Bộ lọc tab Tài khoản (có phân trang 8 dòng)
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'LOCKED'>('ALL');
  const [qDraft, setQDraft] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  // Bộ lọc tab Nhận khám (hiển thị toàn bộ, không phân trang)
  const [acceptingFilter, setAcceptingFilter] = useState<'ALL' | 'ACCEPTING' | 'PAUSED'>('ALL');
  const [specFilter, setSpecFilter] = useState('');

  // Modal tạo bác sĩ mới & xác nhận khóa
  const [createOpen, setCreateOpen] = useState(false);
  const [lockTarget, setLockTarget] = useState<AdminDoctorItem | null>(null);
  const [formName, setFormName] = useState('');
  const [formTitle, setFormTitle] = useState('BS.');
  const [formEmail, setFormEmail] = useState('');
  const [formPass, setFormPass] = useState('');
  const [formSpecId, setFormSpecId] = useState('1');
  const [formRoom, setFormRoom] = useState('');
  const [formFloor, setFormFloor] = useState('Tầng 1');
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQ(qDraft.trim());
      setPage(1);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [qDraft]);

  const specialtiesQ = useQuery({
    queryKey: ['admin', 'specialties', 'doc-tab'],
    queryFn: ({ signal }) =>
      api.get<AdminSpecialtiesResponse>('/api/admin/specialties', { signal }),
  });

  const accountsQ = useQuery({
    queryKey: ['admin', 'doctors', 'ACCOUNTS', statusFilter, q, page],
    queryFn: ({ signal }) => {
      const qs = new URLSearchParams({ status: statusFilter, page: String(page) });
      if (q) qs.set('q', q);
      return api.get<AdminDoctorsResponse>(`/api/admin/doctors?${qs}`, { signal });
    },
    enabled: tab === 'ACCOUNTS',
  });

  const acceptingQ = useQuery({
    queryKey: ['admin', 'doctors', 'ACCEPTING', acceptingFilter, specFilter, q],
    queryFn: ({ signal }) => {
      const qs = new URLSearchParams({ accepting: acceptingFilter });
      if (specFilter) qs.set('specialtyId', specFilter);
      if (q) qs.set('q', q);
      return api.get<AdminDoctorsResponse>(`/api/admin/doctors?${qs}`, { signal });
    },
    enabled: tab === 'ACCEPTING',
  });

  // Khóa tài khoản không hủy lịch đã thanh toán, nên admin cần biết còn bao nhiêu trước khi xác nhận.
  const lockingDoctorId = lockTarget?.isActive ? lockTarget.doctorId : null;
  const visitsBeforeLockQ = useQuery({
    queryKey: ['admin', 'appointments', 'before-lock', lockingDoctorId],
    queryFn: ({ signal }) => {
      const today = todayVN();
      // Chỉ đặt được trong BOOKING_WINDOW_DAYS ngày tới nên khoảng này chứa mọi lịch sắp tới.
      const qs = new URLSearchParams({
        doctorId: String(lockingDoctorId),
        status: 'WAITING',
        period: 'CUSTOM',
        from: today,
        to: addDays(today, BOOKING_WINDOW_DAYS),
        sort: 'date',
        order: 'asc',
      });
      return api.get<AdminAppointmentsResponse>(`/api/admin/appointments?${qs}`, { signal });
    },
    enabled: lockingDoctorId !== null,
    // Mỗi lần mở hộp thoại đều hỏi lại, không dùng số cũ.
    gcTime: 0,
  });
  const checkingVisits = lockingDoctorId !== null && visitsBeforeLockQ.isPending;

  const lockMutation = useMutation({
    mutationFn: (payload: { userId: number; locked: boolean }) =>
      api.patch<LockUserResponse>(`/api/admin/users/${payload.userId}/lock`, {
        locked: payload.locked,
      }),
    onSuccess: (_, vars) => {
      void client.invalidateQueries({ queryKey: ['admin', 'doctors'] });
      void client.invalidateQueries({ queryKey: ['admin', 'specialties'] });
      void client.invalidateQueries({ queryKey: ['admin', 'stats'] });
      void client.invalidateQueries({ queryKey: ['admin', 'audit-logs'] });
      setLockTarget(null);
      showToast({
        tone: 'success',
        title: vars.locked ? 'Đã khóa tài khoản bác sĩ' : 'Đã mở khóa tài khoản bác sĩ',
        description: vars.locked
          ? 'Tài khoản bị khóa đã tự động tạm ngưng nhận khám mới.'
          : 'Tài khoản đã mở khóa (mục Nhận khám vẫn giữ tạm ngưng cho đến khi bật lại thủ công).',
      });
    },
    onError: (err) => {
      showToast({
        tone: 'danger',
        title: 'Không thể cập nhật trạng thái tài khoản',
        description: err instanceof Error ? err.message : 'Vui lòng thử lại.',
      });
    },
  });

  const acceptingMutation = useMutation({
    mutationFn: (payload: { doctorId: number; next: boolean }) =>
      api.patch<AdminDoctorItem>(`/api/admin/doctors/${payload.doctorId}/accepting`, {
        isAcceptingBookings: payload.next,
      }),
    onSuccess: (updated) => {
      void client.invalidateQueries({ queryKey: ['admin', 'doctors'] });
      void client.invalidateQueries({ queryKey: ['admin', 'specialties'] });
      void client.invalidateQueries({ queryKey: ['admin', 'stats'] });
      void client.invalidateQueries({ queryKey: ['admin', 'audit-logs'] });
      showToast({
        tone: 'success',
        title: `${updated.title} ${updated.fullName}`,
        description: updated.isAcceptingBookings
          ? 'Đã bật nhận đặt lịch khám mới.'
          : 'Đã tạm ngưng nhận đặt lịch mới.',
      });
    },
    onError: (err) => {
      showToast({
        tone: 'danger',
        title: 'Không thể cập nhật trạng thái nhận khám',
        description: err instanceof Error ? err.message : 'Vui lòng thử lại.',
      });
    },
  });

  const createMutation = useMutation({
    mutationFn: () =>
      api.post<AdminDoctorItem>('/api/admin/doctors', {
        fullName: formName,
        title: formTitle,
        email: formEmail,
        tempPassword: formPass,
        specialtyId: Number(formSpecId),
        room: formRoom,
        floor: formFloor,
      }),
    onSuccess: (created) => {
      void client.invalidateQueries({ queryKey: ['admin', 'doctors'] });
      void client.invalidateQueries({ queryKey: ['admin', 'specialties'] });
      void client.invalidateQueries({ queryKey: ['admin', 'stats'] });
      void client.invalidateQueries({ queryKey: ['admin', 'audit-logs'] });
      setCreateOpen(false);
      setFormName('');
      setFormTitle('BS.');
      setFormEmail('');
      setFormPass('');
      setFormSpecId('1');
      setFormRoom('');
      setFormFloor('Tầng 1');
      showToast({
        tone: 'success',
        title: `Đã tạo tài khoản ${created.title} ${created.fullName}`,
        description: `Bác sĩ có thể đăng nhập bằng ${created.email} và mật khẩu tạm thời đã cấp.`,
      });
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        setFormError(err.message);
        if (err.fields) setFieldErrors(err.fields);
      } else {
        setFormError('Không thể tạo tài khoản bác sĩ.');
      }
    },
  });

  const activeData = tab === 'ACCOUNTS' ? accountsQ.data : acceptingQ.data;
  const activeLoading = tab === 'ACCOUNTS' ? accountsQ.isPending : acceptingQ.isPending;
  const activeError = tab === 'ACCOUNTS' ? accountsQ.error : acceptingQ.error;
  const s = activeData?.summary;

  return (
    <div className="doc-page">
      <div className="doc-head">
        <div>
          <h1 className="doc-head__title">Quản lý đội ngũ bác sĩ</h1>
          <p className="doc-head__sub">
            Cấp tài khoản bác sĩ mới, khóa hoặc mở khóa tài khoản và điều phối trạng thái nhận khám.
          </p>
        </div>
        <button
          type="button"
          className="doc-btn doc-btn--primary"
          onClick={() => {
            setFormError('');
            setFieldErrors({});
            setCreateOpen(true);
          }}
        >
          <UserPlus size={16} aria-hidden="true" />
          Tạo tài khoản bác sĩ
        </button>
      </div>

      <div className="doc-tabs" role="tablist" aria-label="Phân mục quản lý bác sĩ">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'ACCOUNTS'}
          aria-pressed={tab === 'ACCOUNTS'}
          onClick={() => setTab('ACCOUNTS')}
        >
          Tài khoản
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'ACCEPTING'}
          aria-pressed={tab === 'ACCEPTING'}
          onClick={() => setTab('ACCEPTING')}
        >
          Nhận khám
        </button>
      </div>

      {tab === 'ACCOUNTS' ? (
        <div className="adm-metric-bar" aria-label="Thống kê tài khoản bác sĩ">
          <div className="adm-metric-cell">
            <span className="adm-metric-cell__label">Tổng bác sĩ</span>
            <strong className="adm-metric-cell__value">{s?.total ?? 0}</strong>
            {s && <div className="adm-metric-cell__sub">Thuộc {s.specialtyCount} chuyên khoa</div>}
          </div>
          <div className="adm-metric-cell">
            <span className="adm-metric-cell__label">Đang hoạt động</span>
            <strong className="adm-metric-cell__value">{s?.active ?? 0}</strong>
          </div>
          <div className="adm-metric-cell">
            <span className="adm-metric-cell__label">Đã khóa</span>
            <strong className="adm-metric-cell__value">{s?.locked ?? 0}</strong>
          </div>
          <div className="adm-metric-cell">
            <span className="adm-metric-cell__label">Đang nhận khám</span>
            <strong className="adm-metric-cell__value">{s?.accepting ?? 0}</strong>
          </div>
        </div>
      ) : (
        <div className="adm-metric-bar adm-metric-bar--3" aria-label="Thống kê tiếp nhận khám">
          <div className="adm-metric-cell">
            <span className="adm-metric-cell__label">Bác sĩ đang nhận khám</span>
            <strong className="adm-metric-cell__value">{s?.accepting ?? 0}</strong>
          </div>
          <div className="adm-metric-cell">
            <span className="adm-metric-cell__label">Đang tạm ngưng</span>
            <strong className="adm-metric-cell__value">{s?.paused ?? 0}</strong>
            <div className="adm-metric-cell__sub">
              Bao gồm {s?.pausedLocked ?? 0} tài khoản đang khóa
            </div>
          </div>
          <div className="adm-metric-cell">
            <span className="adm-metric-cell__label">Sức chứa lịch khám tuần</span>
            <strong className="adm-metric-cell__value">
              {(s?.weeklyCapacity ?? 0).toLocaleString('vi-VN')}
            </strong>
            <div className="adm-metric-cell__sub">300 chỗ / bác sĩ / tuần</div>
          </div>
        </div>
      )}

      <div className="doc-toolbar">
        <div className="doc-toolbar__group">
          <div className="doc-search-wrap">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              className="doc-input min-w-[270px]"
              placeholder={
                tab === 'ACCOUNTS' ? 'Tìm họ tên hoặc email bác sĩ…' : 'Tìm tên bác sĩ hoặc phòng…'
              }
              value={qDraft}
              onChange={(e) => setQDraft(e.target.value)}
            />
          </div>

          {tab === 'ACCEPTING' && (
            <div className="w-[180px]">
              <BookingSelect
                size="compact"
                ariaLabel="Lọc chuyên khoa"
                value={specFilter}
                options={[
                  { value: '', label: 'Tất cả chuyên khoa' },
                  ...(specialtiesQ.data?.items ?? []).map((sp) => ({
                    value: String(sp.id),
                    label: sp.name,
                  })),
                ]}
                onChange={setSpecFilter}
              />
            </div>
          )}
        </div>

        {tab === 'ACCOUNTS' ? (
          <div className="doc-tabs" role="group" aria-label="Lọc trạng thái tài khoản">
            {(
              [
                ['ALL', 'Tất cả'],
                ['ACTIVE', 'Hoạt động'],
                ['LOCKED', 'Đã khóa'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={statusFilter === key}
                onClick={() => {
                  setStatusFilter(key);
                  setPage(1);
                }}
              >
                {label}
              </button>
            ))}
          </div>
        ) : (
          <div className="doc-tabs" role="group" aria-label="Lọc trạng thái nhận khám">
            {(
              [
                ['ALL', 'Tất cả'],
                ['ACCEPTING', 'Đang nhận'],
                ['PAUSED', 'Tạm ngưng'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={acceptingFilter === key}
                onClick={() => setAcceptingFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {!activeData ? (
        <BookingMessage
          loading={activeLoading}
          error={activeError}
          onRetry={() => void (tab === 'ACCOUNTS' ? accountsQ.refetch() : acceptingQ.refetch())}
        />
      ) : activeData.items.length === 0 ? (
        <div className="doc-card">
          <div className="doc-card__body grid justify-items-center gap-2.5 py-12 text-center">
            {q ? (
              <>
                <h2 className="m-0 text-[16px] font-semibold text-ink">Không tìm thấy tài khoản</h2>
                <p className="m-0 text-[13.5px] text-ink-secondary">
                  Thử tìm bằng họ tên hoặc email bác sĩ.
                </p>
              </>
            ) : (
              <p className="m-0 text-[14px] text-ink-secondary">
                Không có bác sĩ nào khớp bộ lọc hiện tại.
              </p>
            )}
            <button
              type="button"
              className="doc-btn doc-btn--soft mt-1"
              onClick={() => {
                setQDraft('');
                setQ('');
                setStatusFilter('ALL');
                setAcceptingFilter('ALL');
                setSpecFilter('');
              }}
            >
              {q ? 'Xóa tìm kiếm' : 'Đặt lại bộ lọc'}
            </button>
          </div>
        </div>
      ) : tab === 'ACCOUNTS' ? (
        <div className="doc-card">
          <div className="doc-table-wrap">
            <table className="doc-table">
              <thead>
                <tr>
                  <th>Họ tên &amp; Email</th>
                  <th>Chuyên khoa</th>
                  <th>Phòng</th>
                  <th>Ngày tạo</th>
                  <th>Trạng thái</th>
                  <th className="text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {activeData.items.map((doc) => (
                  <tr key={doc.doctorId}>
                    <td>
                      <div className="font-medium text-ink">
                        {doc.title} {doc.fullName}
                      </div>
                      <div className="text-[12px] text-ink-muted">{doc.email}</div>
                    </td>
                    <td className="text-ink">{doc.specialty.name}</td>
                    <td className="text-ink-secondary">{doc.room}</td>
                    <td className="text-ink-secondary tabular-nums">
                      {formatIssuedDate(doc.createdAt)}
                    </td>
                    <td>
                      <span className="doc-pill" data-tone={doc.isActive ? 'COMPLETED' : 'HAS'}>
                        {doc.isActive ? 'Hoạt động' : 'Đã khóa'}
                      </span>
                    </td>
                    <td className="text-right">
                      <button
                        type="button"
                        className={
                          doc.isActive
                            ? 'doc-btn doc-btn--danger-outline min-w-[110px] justify-center'
                            : 'doc-btn min-w-[110px] justify-center'
                        }
                        onClick={() => setLockTarget(doc)}
                      >
                        {doc.isActive ? (
                          <>
                            <Lock size={14} aria-hidden="true" />
                            Khóa
                          </>
                        ) : (
                          <>
                            <Unlock size={14} aria-hidden="true" />
                            Mở khóa
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <AdminPagination
            page={activeData.page}
            pageSize={activeData.pageSize}
            total={activeData.total}
            onChange={setPage}
          />
        </div>
      ) : (
        <div className="doc-card">
          <div className="doc-table-wrap">
            <table className="doc-table">
              <thead>
                <tr>
                  <th>Bác sĩ</th>
                  <th>Chuyên khoa</th>
                  <th>Phòng &amp; tầng</th>
                  <th>Kinh nghiệm</th>
                  <th>Đang nhận khám</th>
                </tr>
              </thead>
              <tbody>
                {activeData.items.map((doc) => (
                  <tr key={doc.doctorId}>
                    <td>
                      <div className="font-medium text-ink">
                        {doc.title} {doc.fullName}
                      </div>
                      {!doc.isActive && (
                        <span className="text-[11.5px] font-medium text-danger-text">
                          Tài khoản đang khóa
                        </span>
                      )}
                    </td>
                    <td className="text-ink">{doc.specialty.name}</td>
                    <td className="text-ink-secondary">
                      {doc.room} · {doc.floor}
                    </td>
                    <td className="max-w-[320px] text-ink-secondary">
                      <span className="line-clamp-1">{doc.experience}</span>
                    </td>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={doc.isAcceptingBookings}
                          disabled={!doc.isActive || acceptingMutation.isPending}
                          title={
                            !doc.isActive ? 'Mở khóa tài khoản trước khi bật nhận khám' : undefined
                          }
                          className="adm-switch"
                          onClick={() =>
                            acceptingMutation.mutate({
                              doctorId: doc.doctorId,
                              next: !doc.isAcceptingBookings,
                            })
                          }
                        >
                          <span className="adm-switch__thumb" />
                        </button>
                        <span className="text-[12.5px] font-medium text-ink-secondary">
                          {doc.isAcceptingBookings ? 'Đang nhận' : 'Tạm ngưng'}
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal tạo tài khoản bác sĩ (A2a) */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tạo tài khoản bác sĩ"
        maxWidthClass="max-w-[560px]"
      >
        <form
          noValidate
          className="grid gap-3.5"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            const nextFields: Record<string, string> = {};
            const cleanName = formName.trim();
            const cleanEmail = formEmail.trim();
            const cleanRoom = formRoom.trim();
            const cleanFloor = formFloor.trim();
            if (cleanName.length < 2 || cleanName.length > 100) {
              nextFields.fullName = 'Họ và tên phải từ 2 đến 100 ký tự.';
            }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
              nextFields.email = 'Email đăng nhập chưa đúng định dạng.';
            }
            if (formPass.length < 6) {
              nextFields.tempPassword = 'Mật khẩu tạm thời tối thiểu 6 ký tự.';
            }
            if (!cleanRoom) nextFields.room = 'Vui lòng nhập phòng khám.';
            if (!cleanFloor) nextFields.floor = 'Vui lòng nhập tầng.';

            if (Object.keys(nextFields).length > 0) {
              setFieldErrors(nextFields);
              setFormError('Vui lòng kiểm tra lại thông tin tài khoản bác sĩ.');
              return;
            }
            setFormError('');
            setFieldErrors({});
            createMutation.mutate();
          }}
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[150px_1fr]">
            <div className="grid gap-1.5 text-[13px] font-semibold text-ink">
              <span>Học hàm *</span>
              <BookingSelect
                size="compact"
                ariaLabel="Học hàm"
                value={formTitle}
                options={[
                  { value: 'BS.', label: 'BS.' },
                  { value: 'ThS. BS.', label: 'ThS. BS.' },
                  { value: 'TS. BS.', label: 'TS. BS.' },
                ]}
                onChange={setFormTitle}
              />
            </div>
            <label className="grid gap-1.5 text-[13px] font-semibold text-ink">
              Họ và tên *
              <input
                type="text"
                required
                className="doc-input"
                placeholder="VD: Trần Minh Khoa"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
              />
              {fieldErrors.fullName && (
                <span className="text-[12px] font-normal text-danger-text">
                  {fieldErrors.fullName}
                </span>
              )}
            </label>
          </div>

          <label className="grid gap-1.5 text-[13px] font-semibold text-ink">
            Email đăng nhập *
            <input
              type="email"
              required
              className="doc-input"
              placeholder="bs.tieuhoa6@serelle.test"
              value={formEmail}
              onChange={(e) => setFormEmail(e.target.value)}
            />
            {fieldErrors.email && (
              <span className="text-[12px] font-normal text-danger-text">{fieldErrors.email}</span>
            )}
          </label>

          <div>
            <label className="grid gap-1.5 text-[13px] font-semibold text-ink">
              Mật khẩu tạm thời *
              <input
                type="password"
                minLength={6}
                required
                className="doc-input"
                placeholder="Tối thiểu 6 ký tự"
                value={formPass}
                onChange={(e) => setFormPass(e.target.value)}
              />
            </label>
            <p className="mt-1 mb-0 text-[12px] text-ink-secondary">
              Bác sĩ dùng mật khẩu tạm thời để đăng nhập lần đầu.
            </p>
            {fieldErrors.tempPassword && (
              <span className="text-[12px] text-danger-text">{fieldErrors.tempPassword}</span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="grid gap-1.5 text-[13px] font-semibold text-ink">
              <span>Chuyên khoa *</span>
              <BookingSelect
                size="compact"
                ariaLabel="Chuyên khoa"
                value={formSpecId}
                options={(specialtiesQ.data?.items ?? []).map((sp) => ({
                  value: String(sp.id),
                  label: sp.name,
                }))}
                onChange={setFormSpecId}
              />
            </div>
            <label className="grid gap-1.5 text-[13px] font-semibold text-ink">
              Phòng *
              <input
                type="text"
                required
                className="doc-input"
                placeholder="VD: Phòng 110"
                value={formRoom}
                onChange={(e) => setFormRoom(e.target.value)}
              />
              {fieldErrors.room && (
                <span className="text-[12px] font-normal text-danger-text">{fieldErrors.room}</span>
              )}
            </label>
            <label className="grid gap-1.5 text-[13px] font-semibold text-ink">
              Tầng *
              <input
                type="text"
                required
                className="doc-input"
                placeholder="VD: Tầng 1"
                value={formFloor}
                onChange={(e) => setFormFloor(e.target.value)}
              />
              {fieldErrors.floor && (
                <span className="text-[12px] font-normal text-danger-text">
                  {fieldErrors.floor}
                </span>
              )}
            </label>
          </div>

          {formError && (
            <p role="alert" className="m-0 text-[13px] font-medium text-danger-text">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" className="doc-btn" onClick={() => setCreateOpen(false)}>
              Hủy
            </button>
            <button
              type="submit"
              className="doc-btn doc-btn--primary"
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? 'Đang tạo…' : 'Tạo tài khoản'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal xác nhận khóa / mở khóa bác sĩ */}
      <Modal
        open={Boolean(lockTarget)}
        onClose={() => setLockTarget(null)}
        title={lockTarget?.isActive ? 'Khóa tài khoản này?' : 'Mở khóa tài khoản này?'}
        actions={
          lockTarget && (
            <>
              <button type="button" className="doc-btn" onClick={() => setLockTarget(null)}>
                Hủy
              </button>
              <button
                type="button"
                className="doc-btn doc-btn--primary"
                disabled={lockMutation.isPending || checkingVisits}
                onClick={() =>
                  lockMutation.mutate({
                    userId: lockTarget.userId,
                    locked: lockTarget.isActive,
                  })
                }
              >
                {lockTarget.isActive ? 'Xác nhận khóa' : 'Xác nhận mở khóa'}
              </button>
            </>
          )
        }
      >
        {lockTarget && (
          <p className="m-0 leading-relaxed text-ink-secondary">
            {lockTarget.isActive ? (
              <>
                <strong className="text-ink">
                  {lockTarget.title} {lockTarget.fullName}
                </strong>{' '}
                sẽ không đăng nhập được và tự động tạm ngưng nhận đặt lịch mới. Hồ sơ khám đã lưu
                không bị xóa.
              </>
            ) : (
              <>
                Mở khóa tài khoản cho{' '}
                <strong className="text-ink">
                  {lockTarget.title} {lockTarget.fullName}
                </strong>
                . Sau khi mở khóa, vui lòng bật lại công tắc ở tab Nhận khám nếu muốn tiếp nhận lịch
                mới.
              </>
            )}
          </p>
        )}
        {lockTarget?.isActive && (
          <p
            role="status"
            className={[
              'mb-0 mt-3 leading-relaxed',
              visitsBeforeLockQ.isError || (visitsBeforeLockQ.data?.total ?? 0) > 0
                ? 'rounded-lg bg-warning-bg p-3 text-warning-text'
                : 'text-ink-secondary',
            ].join(' ')}
          >
            {visitsBeforeLockQ.isPending
              ? 'Đang kiểm tra lịch hẹn…'
              : visitsBeforeLockQ.isError
                ? 'Chưa kiểm tra được lịch hẹn của bác sĩ này. Hãy xem mục Lịch đặt khám trước khi khóa.'
                : visitsBeforeLockQ.data.total === 0
                  ? 'Không còn lịch đã thanh toán nào chưa khám.'
                  : `Còn ${visitsBeforeLockQ.data.total} lịch đã thanh toán chưa khám, sớm nhất ngày ${formatShortDateVN(visitsBeforeLockQ.data.items[0]?.date ?? '')}. Khóa tài khoản không hủy các lịch này và hệ thống chưa tự báo cho người bệnh. Xem chi tiết ở mục Lịch đặt khám.`}
          </p>
        )}
      </Modal>
    </div>
  );
}

/* ============================================================================
   MR11 · Quản lý bài viết sức khỏe (/admin/bai-viet)
   ============================================================================ */
export function AdminArticlesPage() {
  const client = useQueryClient();
  const { showToast } = useToast();
  const [statusFilter, setStatusFilter] = useState<'ALL' | ArticlePublishStatus>('ALL');
  const [specFilter, setSpecFilter] = useState('');
  const [qDraft, setQDraft] = useState('');
  const [q, setQ] = useState('');

  const [editing, setEditing] = useState<AdminArticleItem | null>(null);
  const [creating, setCreating] = useState(false);
  const [previewArticle, setPreviewArticle] = useState<AdminArticleItem | null>(null);

  const [title, setTitle] = useState('');
  const [specId, setSpecId] = useState('1');
  const [category, setCategory] = useState('Chuẩn bị khám');
  const [readingMinutes, setReadingMinutes] = useState('4');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [status, setStatus] = useState<ArticlePublishStatus>('DRAFT');
  const [isFeatured, setIsFeatured] = useState(false);
  const [articleError, setArticleError] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => setQ(qDraft.trim()), 220);
    return () => window.clearTimeout(timer);
  }, [qDraft]);

  const specialtiesQ = useQuery({
    queryKey: ['admin', 'specialties', 'articles'],
    queryFn: ({ signal }) =>
      api.get<AdminSpecialtiesResponse>('/api/admin/specialties', { signal }),
  });

  const query = useQuery({
    queryKey: ['admin', 'articles', statusFilter, specFilter, q],
    queryFn: ({ signal }) => {
      const qs = new URLSearchParams({ status: statusFilter });
      if (specFilter) qs.set('specialtyId', specFilter);
      if (q) qs.set('q', q);
      return api.get<AdminArticlesResponse>(`/api/admin/articles?${qs}`, { signal });
    },
  });

  function openNew() {
    setEditing(null);
    setCreating(true);
    setTitle('');
    setSpecId('1');
    setCategory('Chuẩn bị khám');
    setReadingMinutes('4');
    setExcerpt('');
    setContent('');
    setStatus('DRAFT');
    setIsFeatured(false);
    setArticleError('');
  }

  function openEdit(item: AdminArticleItem) {
    setCreating(false);
    setEditing(item);
    setTitle(item.title);
    setSpecId(String(item.specialtyId));
    setCategory(item.category);
    setReadingMinutes(String(item.readingMinutes));
    setExcerpt(item.excerpt);
    setContent(item.content);
    setStatus(item.status);
    setIsFeatured(item.isFeatured);
    setArticleError('');
  }

  const saveMutation = useMutation({
    mutationFn: (payload: { id: number | null; body: Partial<AdminArticleItem> }) =>
      payload.id !== null
        ? api.patch<AdminArticleItem>(`/api/admin/articles/${payload.id}`, payload.body)
        : api.post<AdminArticleItem>('/api/admin/articles', payload.body),
    onSuccess: (saved) => {
      void client.invalidateQueries({ queryKey: ['admin', 'articles'] });
      void client.invalidateQueries({ queryKey: ['public', 'articles'] });
      void client.invalidateQueries({ queryKey: ['admin', 'audit-logs'] });
      setEditing(null);
      setCreating(false);
      setArticleError('');
      showToast({
        tone: 'success',
        title: `Đã lưu bài viết (${ARTICLE_STATUS_LABELS[saved.status]})`,
        description:
          saved.status === 'PUBLISHED'
            ? 'Bài viết đã xuất bản và hiển thị tại Góc sức khỏe công khai.'
            : 'Bài viết chỉ quản trị viên thấy, không hiển thị trên trang công khai.',
      });
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.message : 'Không thể lưu bài viết.';
      if (creating || editing) setArticleError(msg);
      else showToast({ tone: 'danger', title: msg });
    },
  });

  const s = query.data?.summary;

  return (
    <div className="doc-page">
      <div className="doc-head">
        <div>
          <h1 className="doc-head__title">Quản lý bài viết Góc sức khỏe</h1>
          <p className="doc-head__sub">
            Tạo mới, chỉnh sửa, lưu nháp, xuất bản hoặc ẩn bài viết đồng bộ với mục Góc sức khỏe.
          </p>
        </div>
        <button type="button" className="doc-btn doc-btn--primary" onClick={openNew}>
          <FilePlus2 size={16} aria-hidden="true" />
          Soạn bài viết mới
        </button>
      </div>

      <div className="adm-metric-bar adm-metric-bar--3" aria-label="Thống kê bài viết sức khỏe">
        <div className="adm-metric-cell">
          <span className="adm-metric-cell__label">Tổng bài viết</span>
          <strong className="adm-metric-cell__value">{s?.total ?? 0}</strong>
        </div>
        <div className="adm-metric-cell">
          <span className="adm-metric-cell__label">Đang xuất bản</span>
          <strong className="adm-metric-cell__value">{s?.published ?? 0}</strong>
        </div>
        <div className="adm-metric-cell">
          <span className="adm-metric-cell__label">Bản nháp / Đang ẩn</span>
          <strong className="adm-metric-cell__value">{(s?.draft ?? 0) + (s?.hidden ?? 0)}</strong>
        </div>
      </div>

      <div className="doc-toolbar">
        <div className="doc-toolbar__group">
          <div className="doc-search-wrap">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              className="doc-input min-w-[270px]"
              placeholder="Tìm tiêu đề hoặc chuyên khoa…"
              value={qDraft}
              onChange={(e) => setQDraft(e.target.value)}
            />
          </div>
          <div className="w-[195px]">
            <BookingSelect
              size="compact"
              ariaLabel="Lọc chuyên khoa"
              value={specFilter}
              options={[
                { value: '', label: 'Tất cả chuyên khoa' },
                ...(specialtiesQ.data?.items ?? []).map((sp) => ({
                  value: String(sp.id),
                  label: sp.name,
                })),
              ]}
              onChange={setSpecFilter}
            />
          </div>
        </div>

        <div className="doc-tabs" role="group" aria-label="Lọc trạng thái bài viết">
          {(
            [
              ['ALL', 'Tất cả'],
              ['PUBLISHED', 'Đã xuất bản'],
              ['DRAFT', 'Bản nháp'],
              ['HIDDEN', 'Đang ẩn'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={statusFilter === key}
              onClick={() => setStatusFilter(key)}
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
            Không có bài viết nào phù hợp bộ lọc hiện tại.
          </div>
        </div>
      ) : (
        <div className="doc-card">
          <div className="doc-table-wrap">
            <table className="doc-table">
              <thead>
                <tr>
                  <th>Tiêu đề bài viết</th>
                  <th>Chuyên khoa &amp; nhóm</th>
                  <th>Trạng thái</th>
                  <th>Cập nhật</th>
                  <th className="text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {query.data.items.map((art) => (
                  <tr key={art.id}>
                    <td className="max-w-[380px]">
                      <div className="font-medium text-ink">{art.title}</div>
                      <div className="text-[12px] text-ink-muted line-clamp-1">{art.excerpt}</div>
                    </td>
                    <td>
                      <div className="font-medium text-ink">{art.specialtyName}</div>
                      <div className="text-[12px] text-ink-muted">{art.category}</div>
                    </td>
                    <td>
                      <span
                        className="doc-pill"
                        data-tone={
                          art.status === 'PUBLISHED'
                            ? 'COMPLETED'
                            : art.status === 'DRAFT'
                              ? 'NO_SHOW'
                              : 'MUTED'
                        }
                      >
                        {ARTICLE_STATUS_LABELS[art.status]}
                      </span>
                    </td>
                    <td className="text-ink-secondary tabular-nums">
                      {formatIssuedDate(art.updatedAt)}
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          className="doc-btn whitespace-nowrap"
                          onClick={() => setPreviewArticle(art)}
                        >
                          <Eye size={14} aria-hidden="true" />
                          Xem
                        </button>
                        <button
                          type="button"
                          className="doc-btn whitespace-nowrap"
                          onClick={() => openEdit(art)}
                        >
                          <Pencil size={14} aria-hidden="true" />
                          Sửa
                        </button>
                        <button
                          type="button"
                          className="doc-btn doc-btn--soft min-w-[94px] justify-center whitespace-nowrap"
                          onClick={() =>
                            saveMutation.mutate({
                              id: art.id,
                              body: {
                                status: art.status === 'PUBLISHED' ? 'HIDDEN' : 'PUBLISHED',
                              },
                            })
                          }
                        >
                          {art.status === 'PUBLISHED' ? 'Ẩn bài' : 'Xuất bản'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal soạn / sửa bài viết */}
      <Modal
        open={creating || Boolean(editing)}
        onClose={() => {
          setCreating(false);
          setEditing(null);
        }}
        title={creating ? 'Soạn bài viết mới' : 'Chỉnh sửa bài viết'}
        maxWidthClass="max-w-[680px]"
      >
        <form
          noValidate
          className="grid gap-3.5"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!title.trim() || !content.trim()) {
              setArticleError('Vui lòng nhập đầy đủ tiêu đề và nội dung bài viết.');
              return;
            }
            setArticleError('');
            saveMutation.mutate({
              id: editing ? editing.id : null,
              body: {
                title: title.trim(),
                specialtyId: Number(specId),
                category,
                readingMinutes: Math.max(1, Math.min(30, Number(readingMinutes) || 3)),
                excerpt: excerpt.trim(),
                content: content.trim(),
                status,
                isFeatured,
              },
            });
          }}
        >
          <label className="grid gap-1.5 text-[13px] font-semibold text-ink">
            Tiêu đề bài viết *
            <input
              type="text"
              required
              className="doc-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="grid gap-1.5 text-[13px] font-semibold text-ink">
              <span>Chuyên khoa</span>
              <BookingSelect
                size="compact"
                ariaLabel="Chuyên khoa"
                value={specId}
                options={(specialtiesQ.data?.items ?? []).map((sp) => ({
                  value: String(sp.id),
                  label: sp.name,
                }))}
                onChange={setSpecId}
              />
            </div>
            <div className="grid gap-1.5 text-[13px] font-semibold text-ink">
              <span>Chủ đề</span>
              <BookingSelect
                size="compact"
                ariaLabel="Chủ đề"
                value={category}
                options={[
                  { value: 'Chuẩn bị khám', label: 'Chuẩn bị khám' },
                  { value: 'Dinh dưỡng & Phòng ngừa', label: 'Dinh dưỡng & Phòng ngừa' },
                  { value: 'Kết quả & Đơn thuốc', label: 'Kết quả & Đơn thuốc' },
                  { value: 'Bệnh lý thường gặp', label: 'Bệnh lý thường gặp' },
                ]}
                onChange={setCategory}
              />
            </div>
            <div className="grid gap-1.5 text-[13px] font-semibold text-ink">
              <span>Trạng thái xuất bản</span>
              <BookingSelect
                size="compact"
                ariaLabel="Trạng thái xuất bản"
                value={status}
                options={[
                  { value: 'DRAFT', label: 'Bản nháp' },
                  { value: 'PUBLISHED', label: 'Xuất bản công khai' },
                  { value: 'HIDDEN', label: 'Ẩn khỏi trang công khai' },
                ]}
                onChange={(v) => setStatus(v as ArticlePublishStatus)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[120px_1fr]">
            <label className="grid gap-1.5 text-[13px] font-semibold text-ink">
              Phút đọc
              <input
                type="number"
                min={1}
                max={30}
                className="doc-input tabular-nums"
                value={readingMinutes}
                onChange={(e) => setReadingMinutes(e.target.value)}
              />
            </label>
            <label className="grid gap-1.5 text-[13px] font-semibold text-ink">
              Tóm tắt ngắn
              <input
                type="text"
                className="doc-input"
                placeholder="1–2 câu mô tả hiển thị trên thẻ bài viết"
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
              />
            </label>
          </div>

          <label className="grid gap-1.5 text-[13px] font-semibold text-ink">
            Nội dung bài viết (hỗ trợ tiêu đề ##) *
            <textarea
              rows={7}
              required
              className="doc-textarea"
              placeholder={'## 1. Mục chính\n\nNội dung hướng dẫn cho người bệnh...'}
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
          </label>

          <label className="flex items-center gap-2 text-[13px] font-medium text-ink cursor-pointer">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
            />
            Đặt làm bài viết nổi bật ở đầu mục Góc sức khỏe
          </label>

          {articleError && (
            <p role="alert" className="m-0 text-[13px] font-medium text-danger-text">
              {articleError}
            </p>
          )}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              className="doc-btn"
              onClick={() => {
                setCreating(false);
                setEditing(null);
              }}
            >
              Hủy
            </button>
            <button
              type="submit"
              className="doc-btn doc-btn--primary"
              disabled={saveMutation.isPending}
            >
              <Plus size={15} className={editing ? 'hidden' : ''} aria-hidden="true" />
              {saveMutation.isPending ? 'Đang lưu…' : 'Lưu bài viết'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal xem trước bài viết */}
      <Modal
        open={Boolean(previewArticle)}
        onClose={() => setPreviewArticle(null)}
        title={previewArticle?.title ?? 'Xem trước bài viết'}
        maxWidthClass="max-w-[640px]"
      >
        {previewArticle && (
          <div className="grid gap-3 text-[14px] leading-relaxed text-ink">
            <div className="flex flex-wrap items-center gap-2 text-[12px] text-ink-secondary">
              <span className="doc-pill" data-tone="ARRIVED">
                {previewArticle.specialtyName}
              </span>
              <span>{previewArticle.category}</span>
              <span>· {previewArticle.readingMinutes} phút đọc</span>
            </div>
            <p className="m-0 font-medium text-ink-secondary">{previewArticle.excerpt}</p>
            <div className="grid gap-2.5 border-t border-[#ebf2f4] pt-3">
              {previewArticle.content.split('\n\n').map((block, i) =>
                block.startsWith('## ') ? (
                  <h3 key={i} className="m-0 mt-1 text-[16px] font-bold text-brand-ink">
                    {block.replace(/^##\s+/, '')}
                  </h3>
                ) : (
                  <p key={i} className="m-0 text-ink">
                    {block}
                  </p>
                ),
              )}
            </div>
            <p className="mt-2 rounded-lg bg-[#f6fafb] px-3 py-2 text-[12px] text-ink-secondary">
              Đội ngũ SERELLE · Nội dung chỉ để tham khảo, không thay thế chẩn đoán của bác sĩ.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
