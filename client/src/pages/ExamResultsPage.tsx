import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ApiError, apiClient } from '../api/client';
import type { ExamImage, ExamResultDetail, ExamResultListItem } from '../api/types';
import { Button, EmptyState, Modal } from '../components';
import { formatDateVN, formatShortDateVN } from '../lib/time';

function message(error: unknown) {
  return error instanceof ApiError
    ? error.message
    : 'Không thể tải kết quả khám. Vui lòng thử lại.';
}
function ResultImage({ image, onOpen }: { image: ExamImage; onOpen: () => void }) {
  const [failed, setFailed] = useState(false);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="overflow-hidden rounded-md border border-line text-left"
    >
      <span className="block h-32 w-full bg-mist">
        {failed ? (
          <span className="flex h-full items-center justify-center text-ink-secondary">
            Không tải được ảnh
          </span>
        ) : (
          <img
            src={image.url}
            alt={image.name}
            className="h-full w-full object-cover"
            onError={() => setFailed(true)}
          />
        )}
      </span>
      <span className="block p-3 text-body-14">{image.name}</span>
    </button>
  );
}

export function ExamResultsPage() {
  const [params, setParams] = useSearchParams();
  const [image, setImage] = useState<ExamImage | null>(null);
  const [modalImageFailed, setModalImageFailed] = useState(false);
  const list = useQuery({
    queryKey: ['me', 'exam-results'],
    queryFn: ({ signal }) =>
      apiClient.get<ExamResultListItem[]>('/api/me/exam-results', { signal }),
    retry: false,
  });
  const requested = params.get('appointmentId');
  const chosen =
    requested === null
      ? list.data?.[0]
      : list.data?.find(
          (item) => /^\d+$/.test(requested) && item.appointmentId === Number(requested),
        );
  const detail = useQuery({
    queryKey: ['me', 'exam-results', chosen?.appointmentId],
    queryFn: ({ signal }) =>
      apiClient.get<ExamResultDetail>(`/api/me/exam-results/${chosen!.appointmentId}`, { signal }),
    enabled: Boolean(chosen),
    retry: false,
  });
  if (list.isPending) return <p role="status">Đang tải kết quả khám...</p>;
  if (list.isError)
    return (
      <div>
        <p role="alert">{message(list.error)}</p>
        <Button onClick={() => void list.refetch()}>Thử lại</Button>
      </div>
    );
  if (!list.data.length)
    return (
      <EmptyState
        title="Chưa có kết quả khám"
        description="Kết quả khám sẽ hiển thị tại đây sau khi bác sĩ hoàn tất."
        action={
          <Link className="text-forest underline" to="/lich-hen">
            Xem lịch hẹn
          </Link>
        }
      />
    );
  if (requested !== null && !chosen)
    return (
      <EmptyState
        title="Không tìm thấy kết quả khám"
        description="Lượt khám này không có kết quả để hiển thị."
        action={
          <Button
            variant="secondary"
            onClick={() => {
              const next = new URLSearchParams(params);
              next.delete('appointmentId');
              setParams(next, { replace: true });
            }}
          >
            Xem các kết quả khác
          </Button>
        }
      />
    );
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-heading-32 text-forest">Kết quả khám</h1>
        <p className="mt-2 text-ink-secondary">Xem kết quả và đơn thuốc theo từng lượt khám.</p>
      </div>
      <div className="grid grid-cols-[320px_minmax(0,1fr)] items-start gap-6">
        <nav aria-label="Các lượt khám" className="space-y-3">
          {list.data.map((item) => (
            <button
              key={item.appointmentId}
              type="button"
              aria-pressed={chosen?.appointmentId === item.appointmentId}
              onClick={() => setParams({ appointmentId: String(item.appointmentId) })}
              className={`block w-full rounded-lg border p-4 text-left ${chosen?.appointmentId === item.appointmentId ? 'border-forest bg-sage' : 'border-line bg-surface'}`}
            >
              <span className="block text-title-16">
                {item.specialty.name} · {formatShortDateVN(item.date)}
              </span>
              <span className="mt-1 block text-body-14 text-ink-secondary">{item.doctorName}</span>
              <span className="mt-2 block text-body-14">{item.summary}</span>
            </button>
          ))}
        </nav>
        <div className="rounded-lg border border-line bg-surface p-6">
          {detail.isPending ? (
            <p role="status">Đang tải chi tiết kết quả...</p>
          ) : detail.isError ? (
            <div>
              <p role="alert">{message(detail.error)}</p>
              <Button onClick={() => void detail.refetch()}>Thử lại</Button>
            </div>
          ) : (
            detail.data && (
              <div className="space-y-6">
                <header>
                  <h2 className="text-heading-24 text-forest">{detail.data.specialty.name}</h2>
                  <p className="mt-1 text-ink-secondary">
                    {formatDateVN(detail.data.date)} · {detail.data.doctor.title}{' '}
                    {detail.data.doctor.fullName}
                  </p>
                </header>
                <section>
                  <h3 className="text-title-16">Kết quả khám và điều trị</h3>
                  <p className="mt-2 whitespace-pre-wrap">{detail.data.resultText}</p>
                </section>
                {detail.data.labResults && (
                  <section>
                    <h3 className="text-title-16">Kết quả cận lâm sàng</h3>
                    <p className="mt-2 whitespace-pre-wrap">{detail.data.labResults}</p>
                  </section>
                )}
                {detail.data.images.length > 0 && (
                  <section>
                    <h3 className="text-title-16">Ảnh kết quả</h3>
                    <div className="mt-3 grid grid-cols-3 gap-3">
                      {detail.data.images.map((item) => (
                        <ResultImage
                          key={item.id}
                          image={item}
                          onOpen={() => {
                            setModalImageFailed(false);
                            setImage(item);
                          }}
                        />
                      ))}
                    </div>
                  </section>
                )}
                {detail.data.prescription.length > 0 && (
                  <section>
                    <h3 className="text-title-16">Đơn thuốc</h3>
                    <ul className="mt-2 divide-y divide-line">
                      {detail.data.prescription.map((item) => (
                        <li key={item.id} className="py-3">
                          <p className="font-semibold">{item.name}</p>
                          <p>Liều dùng: {item.dosage}</p>
                          <p className="text-ink-secondary">{item.instructions}</p>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
                {detail.data.followUpDate && (
                  <p>
                    <strong>Ngày tái khám:</strong> {formatShortDateVN(detail.data.followUpDate)}
                  </p>
                )}
                <div className="flex flex-wrap gap-4">
                  <Link
                    className="text-forest underline"
                    to={`/thong-bao?appointmentId=${detail.data.appointmentId}`}
                  >
                    Bật nhắc uống thuốc
                  </Link>
                  <Link className="text-forest underline" to="/dat-lich/chuyen-khoa">
                    Đặt lịch tái khám
                  </Link>
                </div>
              </div>
            )
          )}
        </div>
      </div>
      {image && (
        <Modal
          open
          title={image.name}
          onClose={() => setImage(null)}
          maxWidthClass="max-w-[900px]"
          actions={<Button onClick={() => setImage(null)}>Đóng</Button>}
        >
          {modalImageFailed ? (
            <p>Không tải được ảnh kết quả.</p>
          ) : (
            <img
              src={image.url}
              alt={image.name}
              onError={() => setModalImageFailed(true)}
              className="mx-auto max-h-[65vh] max-w-full object-contain"
            />
          )}
        </Modal>
      )}
    </section>
  );
}
