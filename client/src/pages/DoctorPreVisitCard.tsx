import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Eye, FileText } from 'lucide-react';
import { useState } from 'react';
import { api } from '../api/client';
import type { DoctorPreVisitDeclaration } from '../api/types';
import { Modal, useToast } from '../components';

type PreviewAttachment = DoctorPreVisitDeclaration['attachments'][number];

function isPdfAttachment(att: PreviewAttachment): boolean {
  return (
    att.url?.startsWith('data:application/pdf') === true ||
    att.name.toLowerCase().endsWith('.pdf')
  );
}

export function DoctorPreVisitCard({
  appointmentId,
  compact = false,
  embedded = false,
}: {
  appointmentId: number;
  compact?: boolean;
  embedded?: boolean;
}) {
  const client = useQueryClient();
  const { showToast } = useToast();
  const [previewDoc, setPreviewDoc] = useState<PreviewAttachment | null>(null);

  const prep = useQuery({
    queryKey: ['doctor', 'preparation', appointmentId],
    queryFn: ({ signal }) =>
      api.get<DoctorPreVisitDeclaration>(`/api/doctor/appointments/${appointmentId}/preparation`, {
        signal,
      }),
    retry: false,
  });

  const confirmMutation = useMutation({
    mutationFn: () =>
      api.post<DoctorPreVisitDeclaration>(
        `/api/doctor/appointments/${appointmentId}/preparation/confirm`,
        {},
      ),
    onSuccess: (updated) => {
      client.setQueryData(['doctor', 'preparation', appointmentId], updated);
      showToast({
        tone: 'success',
        title: 'Đã xác nhận thông tin tự khai',
        description: 'Ghi nhận bác sĩ đã đối chiếu thông tin chuẩn bị trước buổi khám.',
      });
    },
  });

  const cardClass = embedded ? 'doc-prep-card doc-prep-card--embedded' : 'doc-prep-card';

  if (prep.isPending) {
    return (
      <div className={cardClass}>
        <p className="m-0 text-[13px] text-ink-secondary">Đang kiểm tra khai báo trước khám…</p>
      </div>
    );
  }

  const data = prep.data;
  if (!data || !data.hasDeclaration) {
    return (
      <div className={cardClass}>
        <div className="doc-prep-card__head">
          <h4 className="doc-prep-card__title">Phiếu tự khai trước khám</h4>
          <span className="doc-pill" data-tone="MUTED">
            Chưa tự khai
          </span>
        </div>
        <p className="m-0 text-[12.5px] text-ink-secondary">
          Người bệnh chưa gửi phiếu tự khai chuẩn bị trước buổi khám cho lượt hẹn này.
        </p>
      </div>
    );
  }

  return (
    <div className={cardClass}>
      <div className="doc-prep-card__head">
        <h4 className="doc-prep-card__title">Phiếu tự khai trước khám</h4>
        {data.confirmedAt ? (
          <span className="doc-pill" data-tone="COMPLETED">
            <CheckCircle2 size={13} aria-hidden="true" />
            Đã xác nhận
          </span>
        ) : (
          <span className="doc-pill" data-tone="ARRIVED">
            Chờ đối chiếu
          </span>
        )}
      </div>

      <dl className="doc-prep-dl">
        <div>
          <dt>Lý do khám &amp; triệu chứng</dt>
          <dd>
            {data.reason}
            {data.symptom && data.symptom !== data.reason ? ` — ${data.symptom}` : ''}
          </dd>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <dt>Khởi phát</dt>
            <dd>{data.onset || 'Chưa rõ'}</dd>
          </div>
          <div>
            <dt>Mức độ</dt>
            <dd>{data.severity || 'Chưa rõ'}</dd>
          </div>
        </div>

        {!compact && data.diagnosedHistory && (
          <div>
            <dt>Tiền sử bệnh nền</dt>
            <dd>{data.diagnosedHistory}</dd>
          </div>
        )}

        <div>
          <dt>Thuốc đang dùng</dt>
          <dd>
            {data.currentMedications.length > 0 ? (
              <ul className="m-0 grid gap-0.5 pl-4">
                {data.currentMedications.map((m, idx) => (
                  <li key={idx}>
                    {m.name}
                    {m.dose ? ` — ${m.dose}` : ''}
                  </li>
                ))}
              </ul>
            ) : (
              'Không ghi nhận thuốc đang sử dụng'
            )}
          </dd>
        </div>

        {!compact && data.emergencyContact && (
          <div>
            <dt>Liên hệ khẩn cấp</dt>
            <dd>
              {data.emergencyContact.name} ({data.emergencyContact.relation}), SĐT:{' '}
              <span className="tabular-nums">{data.emergencyContact.phone}</span>
            </dd>
          </div>
        )}

        {data.attachments.length > 0 && (
          <div>
            <dt>Tài liệu người bệnh đính kèm</dt>
            <dd className="flex flex-wrap gap-1.5 pt-1">
              {data.attachments.map((att) => (
                <button
                  key={`${att.type}-${att.name}`}
                  type="button"
                  onClick={() => setPreviewDoc(att)}
                  title="Bấm để xem tài liệu người bệnh đính kèm"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#b9d6dc] bg-white px-2.5 py-1 text-[12px] font-medium text-brand-ink transition-colors hover:border-brand hover:bg-brand-wash"
                >
                  <FileText size={13} aria-hidden="true" />
                  <span>{att.name}</span>
                  <Eye size={12} className="opacity-75" aria-hidden="true" />
                </button>
              ))}
            </dd>
          </div>
        )}
      </dl>

      {!data.confirmedAt && (
        <button
          type="button"
          className="doc-btn doc-btn--soft w-full"
          disabled={confirmMutation.isPending}
          onClick={() => confirmMutation.mutate()}
        >
          <CheckCircle2 size={15} aria-hidden="true" />
          {confirmMutation.isPending ? 'Đang xác nhận…' : 'Xác nhận đã xem thông tin tự khai'}
        </button>
      )}

      <Modal
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc ? `${previewDoc.name} · ${previewDoc.type}` : 'Tài liệu đính kèm'}
      >
        {previewDoc &&
          (previewDoc.url ? (
            isPdfAttachment(previewDoc) ? (
              <div className="grid gap-3">
                <iframe
                  src={previewDoc.url}
                  title={previewDoc.name}
                  className="h-[68vh] w-full rounded-lg border border-[#dce7ea]"
                />
                <div className="flex justify-end">
                  <a
                    href={previewDoc.url}
                    download={previewDoc.name}
                    className="doc-btn doc-btn--soft"
                  >
                    Tải xuống tệp PDF
                  </a>
                </div>
              </div>
            ) : (
              <div className="grid gap-3">
                <img
                  src={previewDoc.url}
                  alt={previewDoc.name}
                  className="max-h-[72vh] w-full rounded-lg border border-[#dce7ea] object-contain"
                />
              </div>
            )
          ) : (
            <p className="m-0 text-[14px] leading-relaxed text-ink-secondary">
              Tệp <strong>{previewDoc.name}</strong> ({previewDoc.type}) được lưu thông tin tham chiếu
              từ thiết bị trước đó nên không có bản xem trước trực tiếp (với tệp mới tải từ bệnh nhân
              ≤ 2 MB, hệ thống sẽ lưu kèm ảnh xem trước).
            </p>
          ))}
      </Modal>
    </div>
  );
}
