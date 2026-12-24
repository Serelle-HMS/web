import { useQuery } from '@tanstack/react-query';
import { ClipboardList, FlaskConical } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient, ApiError } from '../api/client';
import type { DoctorLabResultsFilter, DoctorLabResultsResponse } from '../api/types';
import { Button, EmptyState, Modal } from '../components';
import { formatDateVN } from '../lib/time';
import './DoctorLabResultsPage.css';

const filters: {
  value: DoctorLabResultsFilter;
  label: string;
  count: keyof DoctorLabResultsResponse['counts'];
}[] = [
  { value: 'ALL', label: 'Tất cả', count: 'all' },
  { value: 'HAS_IMAGES', label: 'Có ảnh đính kèm', count: 'hasImages' },
  { value: 'FOLLOW_UP', label: 'Hẹn tái khám', count: 'followUp' },
];

function LabReadOnly({ raw }: { raw: string | null }) {
  if (!raw?.trim())
    return <p className="text-body-14 text-ink-secondary">Chưa có nội dung cận lâm sàng.</p>;
  // The API stores free text, not a typed lab assessment. Only display explicit
  // pipe-delimited rows; never infer an assessment from numeric values or missing flags.
  const structured: string[][] = [];
  const notes: string[] = [];
  for (const line of raw.split(/\r?\n/)) {
    const parts = line.split('|').map((part) => part.trim());
    if ((parts.length === 4 || parts.length === 5) && parts[0] && parts[1]) structured.push(parts);
    else if (line.trim()) notes.push(line);
  }
  return (
    <div className="grid gap-3">
      {structured.length > 0 && (
        <div className="dl-table-wrap rounded-lg border border-line">
          <table className="dl-table">
            <thead>
              <tr>
                <th>Chỉ số xét nghiệm</th>
                <th>Kết quả</th>
                <th>Đơn vị</th>
                <th>Tham chiếu</th>
                <th>Đánh giá đã ghi</th>
              </tr>
            </thead>
            <tbody>
              {structured.map((row, i) => (
                <tr key={i}>
                  {row.slice(0, 4).map((cell, j) => (
                    <td key={j}>{cell || '—'}</td>
                  ))}
                  <td>{row[4] || 'Chưa ghi'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {notes.length > 0 && (
        <p className="dl-note m-0 rounded-lg border border-line bg-[#f8fbfc] p-3 text-body-14 text-ink">
          {notes.join('\n')}
        </p>
      )}
    </div>
  );
}

export function DoctorLabResultsPage() {
  const [filter, setFilter] = useState<DoctorLabResultsFilter>('ALL');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [lightbox, setLightbox] = useState<{ url: string; name: string } | null>(null);
  const query = useQuery({
    queryKey: ['doctor', 'lab-results', { filter, page }],
    queryFn: ({ signal }) =>
      apiClient.get<DoctorLabResultsResponse>(
        '/api/doctor/lab-results?' + new URLSearchParams({ filter, page: String(page) }),
        { signal },
      ),
    retry: false,
  });
  const items = query.data?.items ?? [];
  const selected = items.find((item) => item.appointmentId === selectedId) ?? items[0] ?? null;
  const pageCount = query.data ? Math.max(1, Math.ceil(query.data.total / query.data.pageSize)) : 1;
  function chooseFilter(next: DoctorLabResultsFilter) {
    setFilter(next);
    setPage(1);
    setSelectedId(null);
    setLightbox(null);
  }
  function choosePage(next: number) {
    setPage(next);
    setSelectedId(null);
    setLightbox(null);
  }
  return (
    <section className="dl-page" aria-labelledby="lab-title">
      <div className="dl-head">
        <div>
          <h1 id="lab-title" className="dl-head__title">
            Kết quả cận lâm sàng
          </h1>
          <p className="dl-head__sub">
            Tổng hợp nội dung xét nghiệm đã nhập, hình ảnh đính kèm và lịch hẹn tái khám.
          </p>
        </div>
      </div>
      <div className="dl-toolbar">
        <div className="dl-tabs" role="group" aria-label="Lọc kết quả cận lâm sàng">
          {filters.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={filter === item.value}
              onClick={() => chooseFilter(item.value)}
            >
              {item.label}
              {query.data ? ` (${query.data.counts[item.count]})` : ''}
            </button>
          ))}
        </div>
      </div>
      {query.isPending ? (
        <p role="status" className="dl-card p-10 text-center text-ink-secondary">
          Đang tải kết quả cận lâm sàng…
        </p>
      ) : query.error ? (
        <div role="alert">
          <EmptyState
            title="Chưa tải được kết quả cận lâm sàng"
            description={
              query.error instanceof ApiError
                ? query.error.message
                : 'Không thể kết nối. Vui lòng thử lại.'
            }
            action={
              <Button
                variant="secondary"
                isLoading={query.isFetching}
                onClick={() => void query.refetch()}
              >
                Thử lại
              </Button>
            }
          />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          title="Chưa có kết quả cận lâm sàng phù hợp"
          description="Thử chọn bộ lọc hoặc trang khác."
          action={
            page > 1 ? (
              <Button variant="secondary" onClick={() => choosePage(1)}>
                Về trang đầu
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="dl-split">
          <div className="dl-card">
            <div className="dl-card__head">
              <h2 className="dl-card__title">
                <span className="inline-flex items-center gap-2">
                  <FlaskConical size={17} aria-hidden="true" />
                  Phiếu cận lâm sàng ({query.data?.total})
                </span>
              </h2>
            </div>
            <div className="dl-table-wrap">
              <table className="dl-table">
                <thead>
                  <tr>
                    <th>Người bệnh</th>
                    <th>Ngày khám</th>
                    <th>Hình ảnh</th>
                    <th>Tái khám</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr
                      key={item.appointmentId}
                      className="dl-row-btn"
                      data-selected={item.appointmentId === selected?.appointmentId}
                    >
                      <td>
                        <button
                          type="button"
                          aria-pressed={item.appointmentId === selected?.appointmentId}
                          onClick={() => {
                            setSelectedId(item.appointmentId);
                            setLightbox(null);
                          }}
                        >
                          <span className="block font-semibold text-ink">
                            {item.patient.fullName}
                          </span>
                          <span className="text-caption-12 text-ink-muted tabular-nums">
                            {item.patient.patientCode}
                          </span>
                        </button>
                      </td>
                      <td className="text-ink-secondary tabular-nums">{formatDateVN(item.date)}</td>
                      <td>
                        <span
                          className="dl-pill"
                          data-tone={item.images.length ? 'ARRIVED' : 'MUTED'}
                        >
                          {item.images.length ? `${item.images.length} ảnh` : 'Không có'}
                        </span>
                      </td>
                      <td className="tabular-nums">
                        {item.followUpDate ? (
                          <span className="dl-pill" data-tone="COMPLETED">
                            {formatDateVN(item.followUpDate)}
                          </span>
                        ) : (
                          <span className="text-ink-muted">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="dl-pagination">
              <span aria-live="polite" className="text-caption-12 text-ink-secondary">
                Trang {page}/{pageCount} · {query.data?.total} kết quả
              </span>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  disabled={page <= 1}
                  onClick={() => choosePage(page - 1)}
                >
                  Trang trước
                </Button>
                <Button
                  variant="secondary"
                  disabled={page >= pageCount}
                  onClick={() => choosePage(page + 1)}
                >
                  Trang sau
                </Button>
              </div>
            </div>
          </div>
          {selected && (
            <aside className="dl-sticky-panel" aria-label="Chi tiết kết quả cận lâm sàng">
              <div className="dl-card">
                <div className="dl-card__head">
                  <div>
                    <h2 className="dl-card__title">{selected.patient.fullName}</h2>
                    <p className="dl-card__sub tabular-nums">
                      {selected.patient.patientCode} · {formatDateVN(selected.date)}
                    </p>
                  </div>
                  <Link
                    to={`/bac-si/benh-nhan/${selected.patient.id}`}
                    className="dl-btn dl-btn--soft"
                  >
                    Mở hồ sơ
                  </Link>
                </div>
                <div className="dl-card__body grid gap-4">
                  <LabReadOnly raw={selected.labResults} />
                  {selected.images.length > 0 && (
                    <div>
                      <h3 className="mb-2 text-caption-12-medium text-ink-secondary">
                        Hình ảnh đính kèm
                      </h3>
                      <div className="dl-img-grid">
                        {selected.images.map((img) => (
                          <button
                            key={img.id}
                            type="button"
                            className="dl-img-card cursor-pointer text-left"
                            aria-label={`Xem ảnh ${img.name}`}
                            onClick={() => setLightbox({ url: img.url, name: img.name })}
                          >
                            <img src={img.url} alt={img.name} />
                            <div className="dl-img-card__foot">
                              <span className="truncate font-medium text-ink">{img.name}</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {selected.followUpDate && (
                    <div className="flex items-center gap-2 rounded-[10px] border border-[#cde4e8] bg-[#f6fbfc] px-3.5 py-2.5 text-[13px] font-semibold text-brand-ink">
                      <ClipboardList size={16} aria-hidden="true" />
                      Hẹn tái khám ngày {formatDateVN(selected.followUpDate)}
                    </div>
                  )}
                </div>
              </div>
            </aside>
          )}
        </div>
      )}
      <Modal
        open={Boolean(lightbox)}
        onClose={() => setLightbox(null)}
        title={lightbox?.name ?? 'Ảnh cận lâm sàng'}
        maxWidthClass="max-w-[920px]"
      >
        {lightbox && (
          <img
            src={lightbox.url}
            alt={lightbox.name}
            className="max-h-[75vh] w-full rounded-lg object-contain"
          />
        )}
      </Modal>
    </section>
  );
}
