import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ApiError, apiClient } from '../api/client';
import type { DoctorPatientsFilter, DoctorPatientsResponse } from '../api/types';
import { Button, EmptyState, Input, StatusChip } from '../components';
import { formatAllergyLabel, GENDER_LABELS } from '../lib/labels';
import { formatShortDateVN } from '../lib/time';

const filters: {
  value: DoctorPatientsFilter;
  label: string;
  count: 'all' | 'followUp' | 'allergy' | 'undeclared';
}[] = [
  { value: 'ALL', label: 'Tất cả', count: 'all' },
  { value: 'FOLLOW_UP', label: 'Hẹn tái khám', count: 'followUp' },
  { value: 'ALLERGY', label: 'Có dị ứng', count: 'allergy' },
  { value: 'UNDECLARED', label: 'Chưa khai', count: 'undeclared' },
];

export function DoctorPatientsPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const q = params.get('q') ?? '';
  const selectedFilter =
    filters.find((item) => item.value === params.get('filter'))?.value ?? 'ALL';
  const rawPage = Number(params.get('page') ?? 1);
  const page = Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const query = useQuery({
    queryKey: ['doctor', 'patients', { q, filter: selectedFilter, page }],
    queryFn: ({ signal }) => {
      const search = new URLSearchParams({ q, filter: selectedFilter, page: String(page) });
      return apiClient.get<DoctorPatientsResponse>(`/api/doctor/patients?${search}`, { signal });
    },
    retry: false,
    placeholderData: keepPreviousData,
  });
  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next, { replace: true });
  }
  const data = query.data;
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-heading-32 text-forest">Danh sách bệnh nhân</h1>
        <p className="mt-2 text-ink-secondary">Theo dõi những bệnh nhân đã khám với bạn.</p>
      </div>
      {query.isPending ? (
        <p role="status">Đang tải danh sách bệnh nhân...</p>
      ) : query.isError ? (
        <div>
          <p role="alert">
            {query.error instanceof ApiError
              ? query.error.message
              : 'Không thể tải danh sách bệnh nhân. Vui lòng thử lại.'}
          </p>
          <Button onClick={() => void query.refetch()}>Thử lại</Button>
        </div>
      ) : (
        data && (
          <>
            <div className="grid grid-cols-4 gap-4">
              {[
                { label: 'Khám trong tuần', value: data.counts.visitedThisWeek },
                { label: 'Hẹn tái khám', value: data.counts.followUp },
                { label: 'Có dị ứng', value: data.counts.allergy },
                { label: 'Chưa khai dị ứng', value: data.counts.undeclared },
              ].map((stat) => (
                <div key={stat.label} className="rounded-lg border border-line bg-surface p-5">
                  <p className="text-body-14 text-ink-secondary">{stat.label}</p>
                  <p className="mt-2 text-heading-24 text-forest">{stat.value}</p>
                </div>
              ))}
            </div>
            <div className="max-w-lg">
              <Input
                label="Tìm bệnh nhân"
                placeholder="Tìm theo tên hoặc mã người bệnh"
                maxLength={100}
                value={q}
                onChange={(event) => update('q', event.target.value)}
              />
              {q && (
                <button
                  type="button"
                  className="mt-2 text-body-14 text-forest underline"
                  onClick={() => update('q', '')}
                >
                  Xóa tìm kiếm
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2" aria-label="Lọc bệnh nhân">
              {filters.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={selectedFilter === item.value}
                  onClick={() => update('filter', item.value === 'ALL' ? '' : item.value)}
                  className={`rounded-full border px-4 py-2 text-body-14-medium ${selectedFilter === item.value ? 'border-forest bg-sage text-forest' : 'border-line bg-surface text-ink'}`}
                >
                  {item.label} ({data.counts[item.count]})
                </button>
              ))}
            </div>
            {query.isPlaceholderData ? (
              <p role="status">Đang tải danh sách bệnh nhân...</p>
            ) : data.items.length === 0 ? (
              <EmptyState
                title={q ? 'Không tìm thấy bệnh nhân' : 'Chưa có bệnh nhân'}
                description={
                  q
                    ? 'Thử tìm bằng tên hoặc mã người bệnh khác.'
                    : 'Danh sách bệnh nhân hiện đang trống.'
                }
                action={
                  q ? (
                    <Button variant="secondary" onClick={() => update('q', '')}>
                      Xóa tìm kiếm
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <div className="overflow-x-auto rounded-lg border border-line bg-surface">
                <table className="w-full text-left text-body-14">
                  <thead className="bg-mist text-ink-secondary">
                    <tr>
                      {['Bệnh nhân', 'Dị ứng', 'Khám gần nhất', 'Chẩn đoán', 'Tái khám'].map(
                        (heading) => (
                          <th key={heading} scope="col" className="p-4">
                            {heading}
                          </th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((patient) => (
                      <tr
                        key={patient.id}
                        className="cursor-pointer border-t border-line hover:bg-sage-50"
                        onClick={(event) => {
                          if (event.target instanceof Element && event.target.closest('a')) return;
                          void navigate(`/bac-si/benh-nhan/${patient.id}`);
                        }}
                      >
                        <td className="p-4">
                          <Link
                            to={`/bac-si/benh-nhan/${patient.id}`}
                            className="font-semibold text-forest underline"
                          >
                            {patient.fullName}
                          </Link>
                          <p className="mt-1 text-ink-secondary">
                            {patient.patientCode} · {GENDER_LABELS[patient.gender]} · {patient.age}{' '}
                            tuổi
                          </p>
                        </td>
                        <td className="p-4">
                          <StatusChip
                            status={patient.allergyStatus}
                            label={formatAllergyLabel(patient.allergyStatus, patient.allergyNote)}
                          />
                        </td>
                        <td className="p-4">
                          {patient.lastVisitDate ? formatShortDateVN(patient.lastVisitDate) : '—'}
                        </td>
                        <td className="p-4">{patient.lastSummary || '—'}</td>
                        <td className="p-4">
                          {patient.followUpDate ? formatShortDateVN(patient.followUpDate) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {!query.isPlaceholderData && data.total > data.pageSize && (
              <nav aria-label="Phân trang" className="flex items-center justify-end gap-3">
                <Button
                  variant="secondary"
                  disabled={page <= 1}
                  onClick={() => update('page', String(page - 1))}
                >
                  Trang trước
                </Button>
                <span>
                  Trang {page} / {Math.ceil(data.total / data.pageSize)}
                </span>
                <Button
                  variant="secondary"
                  disabled={page * data.pageSize >= data.total}
                  onClick={() => update('page', String(page + 1))}
                >
                  Trang sau
                </Button>
              </nav>
            )}
          </>
        )
      )}
    </section>
  );
}
