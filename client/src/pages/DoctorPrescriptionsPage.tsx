import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError, apiClient } from '../api/client';
import type { DoctorPrescriptionsFilter, DoctorPrescriptionsResponse } from '../api/types';
import { AllergyAlert, Button, EmptyState, Input, StatusChip } from '../components';
import { formatAllergyLabel } from '../lib/labels';
import { formatShortDateVN } from '../lib/time';

export function DoctorPrescriptionsPage() {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<DoctorPrescriptionsFilter>('ALL');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const query = useQuery({
    queryKey: ['doctor', 'prescriptions', { q, filter, page }],
    queryFn: ({ signal }) =>
      apiClient.get<DoctorPrescriptionsResponse>(
        `/api/doctor/prescriptions?${new URLSearchParams({ q, filter, page: String(page) })}`,
        { signal },
      ),
    placeholderData: keepPreviousData,
    retry: false,
  });
  const data = query.data;
  const selected = data?.items.find((item) => item.appointmentId === selectedId) ?? data?.items[0];
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-heading-32 text-forest">Đơn thuốc đã kê</h1>
        <p className="mt-2 text-ink-secondary">Xem lại các đơn thuốc đã kê cho bệnh nhân.</p>
      </div>
      <div className="max-w-lg">
        <Input
          label="Tìm đơn thuốc"
          placeholder="Tên thuốc, tên hoặc mã người bệnh"
          value={q}
          onChange={(event) => {
            setQ(event.target.value);
            setPage(1);
            setSelectedId(null);
          }}
        />
      </div>
      {query.isPending ? (
        <p role="status">Đang tải đơn thuốc...</p>
      ) : query.isError ? (
        <div>
          <p role="alert">
            {query.error instanceof ApiError
              ? query.error.message
              : 'Không thể tải đơn thuốc. Vui lòng thử lại.'}
          </p>
          <Button onClick={() => void query.refetch()}>Thử lại</Button>
        </div>
      ) : (
        data && (
          <>
            <div className="flex gap-2">
              {(
                [
                  { value: 'ALL', label: 'Tất cả', count: data.counts.all },
                  { value: 'ALLERGY', label: 'Bệnh nhân có dị ứng', count: data.counts.allergy },
                ] as const
              ).map((item) => (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={filter === item.value}
                  onClick={() => {
                    setFilter(item.value);
                    setPage(1);
                    setSelectedId(null);
                  }}
                  className={`rounded-full border px-4 py-2 text-body-14-medium ${filter === item.value ? 'border-forest bg-sage text-forest' : 'border-line bg-surface'}`}
                >
                  {item.label} ({item.count})
                </button>
              ))}
            </div>
            {query.isPlaceholderData ? (
              <p role="status">Đang tải đơn thuốc...</p>
            ) : !data.items.length ? (
              <EmptyState
                title="Không tìm thấy đơn thuốc"
                description="Không có đơn thuốc phù hợp với tìm kiếm hoặc bộ lọc."
              />
            ) : (
              <div className="grid grid-cols-[minmax(0,1fr)_360px] items-start gap-6">
                <div className="overflow-x-auto rounded-lg border border-line bg-surface">
                  <table className="w-full text-left text-body-14">
                    <thead className="bg-mist text-ink-secondary">
                      <tr>
                        {['Bệnh nhân', 'Ngày kê', 'Chẩn đoán và thuốc'].map((label) => (
                          <th key={label} className="p-4" scope="col">
                            {label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {data.items.map((item) => (
                        <tr
                          key={item.appointmentId}
                          onClick={() => setSelectedId(item.appointmentId)}
                          className={`cursor-pointer border-t border-line ${selected?.appointmentId === item.appointmentId ? 'bg-sage-50' : ''}`}
                        >
                          <td className="p-4">
                            <button
                              type="button"
                              className="text-left font-semibold text-forest underline"
                              onClick={() => setSelectedId(item.appointmentId)}
                            >
                              {item.patient.fullName}
                            </button>
                            <p className="text-ink-secondary">{item.patient.patientCode}</p>
                            <StatusChip
                              status={item.patient.allergyStatus}
                              label={formatAllergyLabel(
                                item.patient.allergyStatus,
                                item.patient.allergyNote,
                              )}
                            />
                          </td>
                          <td className="p-4">{formatShortDateVN(item.date)}</td>
                          <td className="p-4">
                            <p>{item.summary}</p>
                            <p className="text-ink-secondary">
                              {item.medications.map((medication) => medication.name).join(', ')}
                            </p>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {selected && (
                  <aside
                    aria-label="Chi tiết đơn thuốc"
                    className="space-y-4 rounded-lg border border-line bg-surface p-6"
                  >
                    <h2 className="text-heading-20 text-forest">Chi tiết đơn thuốc</h2>
                    <div>
                      <p className="text-title-16">{selected.patient.fullName}</p>
                      <p className="text-ink-secondary">
                        {selected.patient.patientCode} · {formatShortDateVN(selected.date)}
                      </p>
                    </div>
                    <AllergyAlert
                      status={selected.patient.allergyStatus}
                      note={selected.patient.allergyNote}
                    />
                    <ul className="space-y-4">
                      {selected.medications.map((medication, index) => (
                        <li
                          key={`${medication.name}-${index}`}
                          className="border-t border-line pt-3"
                        >
                          <p className="text-title-16">{medication.name}</p>
                          <p>Liều dùng: {medication.dosage}</p>
                          <p className="text-ink-secondary">{medication.instructions}</p>
                        </li>
                      ))}
                    </ul>
                    <Link
                      to={`/bac-si/benh-nhan/${selected.patient.id}`}
                      className="inline-block text-forest underline"
                    >
                      Mở hồ sơ bệnh nhân
                    </Link>
                  </aside>
                )}
              </div>
            )}
            {!query.isPlaceholderData && data.total > data.pageSize && (
              <nav aria-label="Phân trang" className="flex justify-end gap-3">
                <Button
                  variant="secondary"
                  disabled={page <= 1}
                  onClick={() => {
                    setPage(page - 1);
                    setSelectedId(null);
                  }}
                >
                  Trang trước
                </Button>
                <span>
                  Trang {page} / {Math.ceil(data.total / data.pageSize)}
                </span>
                <Button
                  variant="secondary"
                  disabled={page * data.pageSize >= data.total}
                  onClick={() => {
                    setPage(page + 1);
                    setSelectedId(null);
                  }}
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
