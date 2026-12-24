/* eslint-disable react-hooks/set-state-in-effect -- Retain local prototype form/selection synchronization in the opt-in preview only. Refactor before promoting these screens to production. */
import { useQuery } from '@tanstack/react-query';
import { GitCompareArrows, History, Lock, ShieldCheck } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';
import type {
  AmendmentCategory,
  AmendmentRequestStatus,
  MedicalRecordVersion,
  MedicalRecordVersionsResponse,
} from '../api/types';
import { formatDateVN, formatIssuedDate } from '../lib/time';
import { BookingSelect } from './BookingSelect';
import { parseStructuredLabResults } from '../lib/clinicalPrint';
import { Modal } from './Modal';

export const AMENDMENT_CATEGORY_LABELS: Record<AmendmentCategory, string> = {
  DIAGNOSIS: 'Chẩn đoán & Kết luận',
  LAB: 'Chỉ số xét nghiệm & Cận lâm sàng',
  PRESCRIPTION: 'Đơn thuốc ngoại trú',
  FOLLOW_UP: 'Lịch tái khám',
  OTHER: 'Thông tin khác',
};

export const AMENDMENT_STATUS_LABELS: Record<AmendmentRequestStatus, string> = {
  PENDING: 'Chờ bác sĩ xử lý',
  APPROVED: 'Đã chấp nhận',
  REJECTED: 'Đã từ chối',
};

function compareMedications(
  left: MedicalRecordVersion['prescription'],
  right: MedicalRecordVersion['prescription'],
) {
  const names = new Set([...left.map((m) => m.name.trim()), ...right.map((m) => m.name.trim())]);
  return [...names].map((name) => {
    const a = left.find((m) => m.name.trim() === name) ?? null;
    const b = right.find((m) => m.name.trim() === name) ?? null;
    let change: 'ADDED' | 'REMOVED' | 'CHANGED' | 'SAME' = 'SAME';
    if (!a && b) change = 'ADDED';
    else if (a && !b) change = 'REMOVED';
    else if (a && b && (a.dosage !== b.dosage || a.instructions !== b.instructions))
      change = 'CHANGED';
    return { name, a, b, change };
  });
}

function VersionSnapshotPreview({ version }: { version: MedicalRecordVersion }) {
  const parsedLab = parseStructuredLabResults(version.labResults);

  return (
    <div className="grid gap-4">
      <div className="rounded-xl border border-[#dce7ea] bg-[#f8fbfc] p-3.5 text-[13px]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong className="text-brand-ink">
            Phiên bản v{version.versionNumber} ·{' '}
            {version.status === 'PUBLISHED' ? 'Đã công bố' : 'Bản nháp nội bộ'}
          </strong>
          <span className="text-[12px] text-ink-secondary tabular-nums">
            {formatIssuedDate(version.publishedAt ?? version.createdAt)}
          </span>
        </div>
        <p className="mt-1 mb-0 text-ink-secondary">
          Người thực hiện: <strong className="text-ink">{version.authorDoctorName}</strong>
          {version.linkedRequestCode ? ` · Theo yêu cầu ${version.linkedRequestCode}` : ''}
        </p>
        <p className="mt-1 mb-0 text-ink-secondary">
          Lý do: <span className="text-ink">{version.reason}</span>
        </p>
      </div>

      <div>
        <h4 className="mb-1 text-[13px] font-semibold text-ink">Chẩn đoán &amp; kết luận</h4>
        <p className="m-0 rounded-lg border border-line bg-white p-3 text-[13.5px] leading-relaxed text-ink">
          {version.resultText || 'Chưa có nội dung chẩn đoán'}
        </p>
      </div>

      {(parsedLab.markers.length > 0 || parsedLab.notes.length > 0) && (
        <div>
          <h4 className="mb-1.5 text-[13px] font-semibold text-ink">Cận lâm sàng</h4>
          {parsedLab.markers.length > 0 && (
            <div className="overflow-x-auto rounded-lg border border-line">
              <table className="w-full border-collapse text-left text-[12.5px]">
                <thead className="bg-[#f8fbfc] text-ink-secondary">
                  <tr>
                    <th className="border-b border-line px-3 py-2 font-semibold">Chỉ số</th>
                    <th className="border-b border-line px-3 py-2 font-semibold">Kết quả</th>
                    <th className="border-b border-line px-3 py-2 font-semibold">Tham chiếu</th>
                  </tr>
                </thead>
                <tbody>
                  {parsedLab.markers.map((m, i) => (
                    <tr key={i} className="border-b border-[#edf3f5] last:border-b-0">
                      <td className="px-3 py-2 font-medium text-ink">{m.name}</td>
                      <td className="px-3 py-2 font-semibold tabular-nums text-ink">
                        {m.value} {m.unit}
                      </td>
                      <td className="px-3 py-2 tabular-nums text-ink-secondary">{m.reference}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {parsedLab.notes.length > 0 && (
            <p className="mt-2 mb-0 rounded-lg border border-line bg-[#f8fbfc] px-3 py-2 text-[12.5px] text-ink-secondary">
              {parsedLab.notes.join(' · ')}
            </p>
          )}
        </div>
      )}

      <div>
        <h4 className="mb-1.5 text-[13px] font-semibold text-ink">
          Đơn thuốc ({version.prescription.length} thuốc)
        </h4>
        {version.prescription.length === 0 ? (
          <p className="m-0 text-[13px] text-ink-secondary">Không kê đơn thuốc.</p>
        ) : (
          <ul className="m-0 grid gap-1.5 p-0 list-none">
            {version.prescription.map((med, i) => (
              <li
                key={i}
                className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg border border-line bg-white px-3 py-2 text-[13px]"
              >
                <strong className="text-ink">{med.name}</strong>
                <span className="text-ink-secondary">
                  {med.dosage} · {med.instructions}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-[#f8fbfc] px-3 py-2 text-[12.5px] text-ink-secondary">
        <span>
          Ảnh đính kèm: <strong className="text-ink">{version.images.length} ảnh</strong>
        </span>
        <span>
          Hẹn tái khám:{' '}
          <strong className="text-ink tabular-nums">
            {version.followUpDate ? formatDateVN(version.followUpDate) : 'Không có'}
          </strong>
        </span>
      </div>
    </div>
  );
}

export function MedicalRecordVersionModal({
  open,
  onClose,
  appointmentId,
  viewerRole,
  onCreateRevision,
}: {
  open: boolean;
  onClose: () => void;
  appointmentId: number;
  viewerRole: 'PATIENT' | 'DOCTOR';
  onCreateRevision?: (appointmentId: number) => void;
}) {
  const endpoint =
    viewerRole === 'DOCTOR'
      ? `/api/doctor/appointments/${appointmentId}/versions`
      : `/api/me/exam-results/${appointmentId}/versions`;

  const query = useQuery({
    queryKey: ['record-versions', viewerRole, appointmentId],
    queryFn: ({ signal }) => api.get<MedicalRecordVersionsResponse>(endpoint, { signal }),
    enabled: open && Number.isSafeInteger(appointmentId) && appointmentId > 0,
  });

  const visibleVersions = useMemo(() => {
    const raw = query.data?.versions ?? [];
    // Bệnh nhân tuyệt đối chỉ xem phiên bản PUBLISHED
    return viewerRole === 'PATIENT' ? raw.filter((v) => v.status === 'PUBLISHED') : raw;
  }, [query.data, viewerRole]);

  const [mode, setMode] = useState<'HISTORY' | 'COMPARE'>('HISTORY');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [leftVersionNum, setLeftVersionNum] = useState<number>(1);
  const [rightVersionNum, setRightVersionNum] = useState<number>(2);

  useEffect(() => {
    if (!visibleVersions.length) return;
    setSelectedId((prev) =>
      prev && visibleVersions.some((v) => v.id === prev) ? prev : visibleVersions[0].id,
    );
    const orderedAsc = [...visibleVersions].sort((a, b) => a.versionNumber - b.versionNumber);
    if (orderedAsc.length >= 2) {
      setLeftVersionNum(orderedAsc[orderedAsc.length - 2].versionNumber);
      setRightVersionNum(orderedAsc[orderedAsc.length - 1].versionNumber);
    } else {
      setLeftVersionNum(orderedAsc[0].versionNumber);
      setRightVersionNum(orderedAsc[0].versionNumber);
    }
  }, [visibleVersions]);

  const selectedVersion =
    visibleVersions.find((v) => v.id === selectedId) ?? visibleVersions[0] ?? null;

  const versionA =
    visibleVersions.find((v) => v.versionNumber === leftVersionNum) ?? visibleVersions[0] ?? null;
  const versionB =
    visibleVersions.find((v) => v.versionNumber === rightVersionNum) ?? visibleVersions[0] ?? null;

  const rxDiff = useMemo(() => {
    if (!versionA || !versionB) return [];
    return compareMedications(versionA.prescription, versionB.prescription);
  }, [versionA, versionB]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        query.data ? `Lịch sử phiên bản · ${query.data.recordCode}` : 'Lịch sử phiên bản bệnh án'
      }
      maxWidthClass="max-w-[920px]"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {viewerRole === 'DOCTOR' && onCreateRevision && (
            <button
              type="button"
              className="booking-button"
              onClick={() => {
                onClose();
                onCreateRevision(appointmentId);
              }}
            >
              Soạn phiên bản hiệu chỉnh mới
            </button>
          )}
          <button
            type="button"
            className="booking-button booking-button--secondary"
            onClick={onClose}
          >
            Đóng
          </button>
        </div>
      }
    >
      {query.isPending ? (
        <p className="text-body-14 text-ink-secondary">Đang tải lịch sử phiên bản bệnh án…</p>
      ) : visibleVersions.length === 0 ? (
        <p className="text-body-14 text-ink-secondary">
          Hồ sơ khám này chưa có phiên bản bệnh án nào được lưu.
        </p>
      ) : (
        <div className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#d6e6ea] bg-[#f6fbfc] px-4 py-3 text-[13px]">
            <div className="flex items-center gap-2 text-brand-ink">
              <ShieldCheck size={16} aria-hidden="true" />
              <span>
                Bản đã công bố được lưu giữ nguyên vẹn (không ghi đè bản cũ).{' '}
                {viewerRole === 'PATIENT' ? 'Bạn chỉ xem các phiên bản đã công bố chính thức.' : ''}
              </span>
            </div>
            <div className="inline-flex gap-1 rounded-lg border border-line bg-white p-1">
              <button
                type="button"
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12.5px] font-semibold cursor-pointer ${
                  mode === 'HISTORY' ? 'bg-brand text-white' : 'text-ink-secondary hover:text-ink'
                }`}
                onClick={() => setMode('HISTORY')}
              >
                <History size={14} aria-hidden="true" />
                Các phiên bản ({visibleVersions.length})
              </button>
              <button
                type="button"
                disabled={visibleVersions.length < 2}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12.5px] font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                  mode === 'COMPARE' ? 'bg-brand text-white' : 'text-ink-secondary hover:text-ink'
                }`}
                onClick={() => setMode('COMPARE')}
              >
                <GitCompareArrows size={14} aria-hidden="true" />
                So sánh 2 phiên bản
              </button>
            </div>
          </div>

          {mode === 'HISTORY' && selectedVersion && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-[260px_minmax(0,1fr)]">
              <div className="grid content-start gap-2">
                {visibleVersions.map((ver) => {
                  const active = ver.id === selectedVersion.id;
                  const isCurrentPub =
                    ver.status === 'PUBLISHED' &&
                    ver.versionNumber === query.data?.currentPublishedVersion;
                  return (
                    <button
                      key={ver.id}
                      type="button"
                      onClick={() => setSelectedId(ver.id)}
                      className={`grid gap-1 rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-brand bg-brand-wash'
                          : 'border-line bg-white hover:bg-[#f8fbfc]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-ink tabular-nums">
                          Phiên bản v{ver.versionNumber}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            ver.status === 'DRAFT'
                              ? 'bg-warning-bg text-warning-text'
                              : isCurrentPub
                                ? 'bg-success-bg text-success-text'
                                : 'bg-[#eef4f5] text-ink-secondary'
                          }`}
                        >
                          {ver.status === 'DRAFT'
                            ? 'Bản nháp'
                            : isCurrentPub
                              ? 'Đang hiệu lực'
                              : 'Bản lưu trữ'}
                        </span>
                      </div>
                      <span className="text-[12px] text-ink-secondary tabular-nums">
                        {formatIssuedDate(ver.publishedAt ?? ver.createdAt)}
                      </span>
                      <span className="line-clamp-2 text-[12px] text-ink-secondary">
                        {ver.reason}
                      </span>
                    </button>
                  );
                })}
              </div>

              <VersionSnapshotPreview version={selectedVersion} />
            </div>
          )}

          {mode === 'COMPARE' && versionA && versionB && (
            <div className="grid gap-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="grid gap-1.5 text-[12.5px] font-semibold text-ink-secondary">
                  <span>Phiên bản đối chiếu (Bản gốc)</span>
                  <BookingSelect
                    size="compact"
                    ariaLabel="Phiên bản đối chiếu (Bản gốc)"
                    value={String(leftVersionNum)}
                    options={visibleVersions.map((v) => ({
                      value: String(v.versionNumber),
                      label: `v${v.versionNumber} (${
                        v.status === 'DRAFT'
                          ? 'Nháp'
                          : formatIssuedDate(v.publishedAt ?? v.createdAt)
                      })`,
                    }))}
                    onChange={(nextVal) => setLeftVersionNum(Number(nextVal))}
                  />
                </div>

                <div className="grid gap-1.5 text-[12.5px] font-semibold text-ink-secondary">
                  <span>Phiên bản so sánh (Bản mới)</span>
                  <BookingSelect
                    size="compact"
                    ariaLabel="Phiên bản so sánh (Bản mới)"
                    value={String(rightVersionNum)}
                    options={visibleVersions.map((v) => ({
                      value: String(v.versionNumber),
                      label: `v${v.versionNumber} (${
                        v.status === 'DRAFT'
                          ? 'Nháp'
                          : formatIssuedDate(v.publishedAt ?? v.createdAt)
                      })`,
                    }))}
                    onChange={(nextVal) => setRightVersionNum(Number(nextVal))}
                  />
                </div>
              </div>

              {/* So sánh Chẩn đoán */}
              <div className="rounded-xl border border-line bg-white p-3.5">
                <div className="mb-2 flex items-center justify-between">
                  <strong className="text-[13.5px] text-ink">
                    1. Chẩn đoán &amp; Kết luận lâm sàng
                  </strong>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${
                      versionA.resultText === versionB.resultText
                        ? 'bg-[#eef4f5] text-ink-secondary'
                        : 'bg-warning-bg text-warning-text'
                    }`}
                  >
                    {versionA.resultText === versionB.resultText ? 'Giữ nguyên' : 'Có thay đổi'}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="rounded-lg border border-[#e3eef1] bg-[#f8fbfc] p-3 text-[13px] leading-relaxed text-ink-secondary">
                    <span className="mb-1 block text-[11px] font-semibold uppercase text-ink-muted">
                      v{versionA.versionNumber}
                    </span>
                    {versionA.resultText || 'Trống'}
                  </div>
                  <div className="rounded-lg border border-[#cfe5e9] bg-[#f2fafb] p-3 text-[13px] leading-relaxed text-ink">
                    <span className="mb-1 block text-[11px] font-semibold uppercase text-brand-ink">
                      v{versionB.versionNumber}
                    </span>
                    {versionB.resultText || 'Trống'}
                  </div>
                </div>
              </div>

              {/* So sánh Đơn thuốc */}
              <div className="rounded-xl border border-line bg-white p-3.5">
                <strong className="mb-2 block text-[13.5px] text-ink">
                  2. Thay đổi trong Đơn thuốc ngoại trú
                </strong>
                <div className="grid gap-2">
                  {rxDiff.map((item) => (
                    <div
                      key={item.name}
                      className="grid grid-cols-1 gap-2 rounded-lg border border-[#e5eef1] px-3 py-2 text-[12.5px] md:grid-cols-[180px_1fr_1fr]"
                    >
                      <div>
                        <strong className="block text-ink">{item.name}</strong>
                        <span
                          className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            item.change === 'ADDED'
                              ? 'bg-success-bg text-success-text'
                              : item.change === 'REMOVED'
                                ? 'bg-danger-bg text-danger-text'
                                : item.change === 'CHANGED'
                                  ? 'bg-warning-bg text-warning-text'
                                  : 'bg-[#eef4f5] text-ink-secondary'
                          }`}
                        >
                          {item.change === 'ADDED'
                            ? '+ Thêm mới'
                            : item.change === 'REMOVED'
                              ? '− Đã bỏ'
                              : item.change === 'CHANGED'
                                ? 'Điều chỉnh liều'
                                : 'Giữ nguyên'}
                        </span>
                      </div>
                      <div className="text-ink-secondary">
                        {item.a ? `${item.a.dosage} · ${item.a.instructions}` : '— Không có'}
                      </div>
                      <div className="font-medium text-ink">
                        {item.b ? `${item.b.dosage} · ${item.b.instructions}` : '— Đã bỏ'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* So sánh Cận lâm sàng, Ảnh, Tái khám */}
              <div className="rounded-xl border border-line bg-white p-3.5 text-[13px]">
                <strong className="mb-2 block text-[13.5px] text-ink">
                  3. Cận lâm sàng, Ảnh &amp; Tái khám
                </strong>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="rounded-lg border border-[#e3eef1] bg-[#f8fbfc] p-3">
                    <span className="mb-1 block text-[11px] font-semibold uppercase text-ink-muted">
                      v{versionA.versionNumber}
                    </span>
                    <p className="m-0 whitespace-pre-line text-ink-secondary">
                      {versionA.labResults || 'Không ghi nhận chỉ số'}
                    </p>
                    <p className="mt-2 mb-0 text-[12px] text-ink-secondary">
                      Ảnh: {versionA.images.length} · Tái khám:{' '}
                      {versionA.followUpDate ? formatDateVN(versionA.followUpDate) : 'Không'}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#cfe5e9] bg-[#f2fafb] p-3">
                    <span className="mb-1 block text-[11px] font-semibold uppercase text-brand-ink">
                      v{versionB.versionNumber}
                    </span>
                    <p className="m-0 whitespace-pre-line text-ink">
                      {versionB.labResults || 'Không ghi nhận chỉ số'}
                    </p>
                    <p className="mt-2 mb-0 text-[12px] text-brand-ink">
                      Ảnh: {versionB.images.length} · Tái khám:{' '}
                      {versionB.followUpDate ? formatDateVN(versionB.followUpDate) : 'Không'}
                    </p>
                  </div>
                </div>
              </div>

              <p className="m-0 inline-flex items-center gap-1.5 text-[12px] text-ink-muted">
                <Lock size={13} aria-hidden="true" />
                Mọi thay đổi đều lưu vết thời gian và bác sĩ thực hiện.
              </p>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
