import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  FilePenLine,
  GitCompareArrows,
  History,
  Image as ImageIcon,
  Plus,
  Save,
  Search,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { type FormEvent, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ApiError, api } from '../api/client';
import type {
  AmendmentRequestItem,
  AmendmentRequestStatus,
  DoctorAmendmentsResponse,
  DoctorAppointmentDetail,
  DoctorLabResultsFilter,
  DoctorLabResultsResponse,
  DoctorPatientRecord,
  DoctorPatientsFilter,
  DoctorPatientsResponse,
  DoctorPrescriptionsFilter,
  DoctorPrescriptionsResponse,
  ExamImage,
  ExamResult,
  MedicalRecordVersionsResponse,
} from '../api/types';
import { Modal, useToast } from '../components';
import { AllergyAlert } from '../components/AllergyAlert';
import { BookingDatePicker } from '../components/BookingDatePicker';
import { BookingSelect } from '../components/BookingSelect';
import {
  type ParsedLabMarker,
  parseStructuredLabResults,
} from '../components/ClinicalPrintDocuments';
import {
  AMENDMENT_CATEGORY_LABELS,
  AMENDMENT_STATUS_LABELS,
  MedicalRecordVersionModal,
} from '../components/MedicalRecordVersionModal';
import { ALLERGY_STATUS_LABELS, GENDER_LABELS, VISIT_STATUS_LABELS } from '../lib/labels';
import { FEATURES } from '../lib/features';
import {
  ALLOWED_IMAGE_TYPES,
  FOLLOW_UP_MAX_DAYS,
  MAX_IMAGE_SIZE_BYTES,
  MAX_IMAGES_PER_VISIT,
} from '../lib/rules';
import {
  addDays,
  formatDateVN,
  formatIssuedDate,
  formatShortDateVN,
  formatTimeSlot,
  todayVN,
} from '../lib/time';
import { BookingMessage } from './BookingFrame';
import { DoctorPreVisitCard } from './DoctorPreVisitCard';
import './DoctorPortal.css';

interface RxDraft {
  name: string;
  dosage: string;
  instructions: string;
}

const FLAG_LABELS: Record<ParsedLabMarker['flag'], string> = {
  NORMAL: 'Bình thường',
  HIGH: 'Cao (H)',
  LOW: 'Thấp (L)',
};

const LAB_MARKER_PRESETS: ParsedLabMarker[] = [
  {
    name: 'Test hơi thở C13-Urea (HP)',
    value: 'Âm tính',
    unit: 'DOB',
    reference: '< 4.0',
    flag: 'NORMAL',
  },
  { name: 'Men gan ALT (SGPT)', value: '', unit: 'U/L', reference: '≤ 40', flag: 'NORMAL' },
  { name: 'Men gan AST (SGOT)', value: '', unit: 'U/L', reference: '≤ 37', flag: 'NORMAL' },
  { name: 'WBC (Bạch cầu)', value: '', unit: 'G/L', reference: '4.0 – 10.0', flag: 'NORMAL' },
  { name: 'Glucose lúc đói', value: '', unit: 'mmol/L', reference: '3.9 – 6.1', flag: 'NORMAL' },
];

const RX_PRESETS: RxDraft[] = [
  {
    name: 'Esomeprazole 40mg (Nexium)',
    dosage: '1 viên/ngày · 14 ngày',
    instructions: 'Uống 1 viên buổi sáng trước ăn 30 phút',
  },
  {
    name: 'Gaviscon Dual Action (gói 10ml)',
    dosage: '2 gói/ngày · 14 ngày',
    instructions: 'Uống buổi trưa và buổi tối sau ăn 30 phút',
  },
  {
    name: 'Rebamipide 100mg',
    dosage: '2 viên/ngày · 14 ngày',
    instructions: 'Uống sáng 1 viên, tối 1 viên sau ăn',
  },
  {
    name: 'Enterogermina 2 tỷ bào tử/5ml',
    dosage: '2 ống/ngày · 7 ngày',
    instructions: 'Uống sáng 1 ống, chiều 1 ống sau bữa ăn',
  },
];

function splitDosage(raw: string): { dose: string; duration: string } {
  const parts = raw.split(/\s*[·•—–]\s*/).filter(Boolean);
  if (parts.length >= 2) {
    return { dose: parts[0], duration: parts.slice(1).join(', ') };
  }
  return { dose: raw || 'Theo chỉ định', duration: '—' };
}

function LabMarkersReadonly({ raw, compact = false }: { raw: string | null; compact?: boolean }) {
  const { markers, notes } = parseStructuredLabResults(raw);
  if (markers.length === 0 && notes.length === 0) return null;

  return (
    <div className="grid gap-3">
      {markers.length > 0 && (
        <div className="doc-table-wrap rounded-[10px] border border-[#dce7ea]">
          <table className={compact ? 'doc-table doc-table--compact' : 'doc-table'}>
            <thead>
              <tr>
                <th>Chỉ số xét nghiệm</th>
                <th>Kết quả</th>
                <th>Đơn vị</th>
                <th>Tham chiếu</th>
                <th>Đánh giá</th>
              </tr>
            </thead>
            <tbody>
              {markers.map((m, idx) => (
                <tr key={idx}>
                  <td className="font-medium text-ink">{m.name}</td>
                  <td className="font-semibold text-ink tabular-nums">{m.value}</td>
                  <td className="text-ink-secondary">{m.unit}</td>
                  <td className="text-ink-secondary tabular-nums">{m.reference}</td>
                  <td>
                    <span
                      className="doc-pill"
                      data-tone={m.flag === 'NORMAL' ? 'COMPLETED' : 'HAS'}
                    >
                      {FLAG_LABELS[m.flag]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {notes.length > 0 && (
        <div className="rounded-[10px] border border-[#e3eef1] bg-[#f8fbfc] px-3.5 py-2.5 text-[13.5px] text-ink-secondary">
          {notes.map((line, i) => (
            <p key={i} className="m-0 leading-relaxed">
              {line}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   D5 · Nhập kết quả khám (/bac-si/nhap-ket-qua/:id) + MR03
   ============================================================================ */
export function DoctorExamResultPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  // Mã yêu cầu hiệu chỉnh chỉ có ý nghĩa khi chức năng yêu cầu hiệu chỉnh đang bật.
  const linkedRequestCode = FEATURES.amendments
    ? searchParams.get('requestCode')?.trim() || null
    : null;
  const appointmentId = Number(id ?? '1');
  return (
    <DoctorExamResultForm
      key={`${appointmentId}:${linkedRequestCode ?? ''}`}
      appointmentId={appointmentId}
      linkedRequestCode={linkedRequestCode}
    />
  );
}

function DoctorExamResultForm({
  appointmentId,
  linkedRequestCode,
}: {
  appointmentId: number;
  linkedRequestCode: string | null;
}) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const { showToast } = useToast();

  const detailQuery = useQuery({
    queryKey: ['doctor', 'appointment', appointmentId],
    queryFn: ({ signal }) =>
      api.get<DoctorAppointmentDetail>(`/api/doctor/appointments/${appointmentId}`, { signal }),
    enabled: Number.isSafeInteger(appointmentId) && appointmentId > 0,
  });

  const resultQuery = useQuery({
    queryKey: ['doctor', 'exam-result', appointmentId],
    queryFn: ({ signal }) =>
      api.get<ExamResult>(`/api/doctor/appointments/${appointmentId}/exam-result`, { signal }),
    enabled: Number.isSafeInteger(appointmentId) && appointmentId > 0,
  });

  const versionsQuery = useQuery({
    queryKey: ['record-versions', 'DOCTOR', appointmentId],
    queryFn: ({ signal }) =>
      api.get<MedicalRecordVersionsResponse>(`/api/doctor/appointments/${appointmentId}/versions`, {
        signal,
      }),
    enabled: FEATURES.recordVersions && Number.isSafeInteger(appointmentId) && appointmentId > 0,
    retry: false,
  });

  const [resultText, setResultText] = useState('');
  const [markers, setMarkers] = useState<ParsedLabMarker[]>([]);
  const [labNotes, setLabNotes] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [medications, setMedications] = useState<RxDraft[]>([
    { name: '', dosage: '', instructions: '' },
  ]);
  const [images, setImages] = useState<ExamImage[]>([]);
  const [revisionReason, setRevisionReason] = useState(
    linkedRequestCode ? `Hiệu chỉnh và bổ sung theo yêu cầu ${linkedRequestCode}` : '',
  );
  const [versionModalOpen, setVersionModalOpen] = useState(false);
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<{ url: string; name: string } | null>(null);
  const [initialized, setInitialized] = useState(false);

  if (resultQuery.data && !initialized) {
    const exam = resultQuery.data;
    setResultText(exam.resultText ?? '');
    const parsed = parseStructuredLabResults(exam.labResults);
    setMarkers(parsed.markers);
    setLabNotes(parsed.notes.join('\n'));
    setFollowUpDate(exam.followUpDate ?? '');
    setMedications(
      exam.prescription.length > 0
        ? exam.prescription.map(({ name, dosage, instructions }) => ({
            name,
            dosage,
            instructions,
          }))
        : [{ name: '', dosage: '', instructions: '' }],
    );
    setImages(exam.images ?? []);
    setInitialized(true);
  }

  const currentPublishedVersion = versionsQuery.data?.currentPublishedVersion ?? 0;
  const nextPublishedVersion = currentPublishedVersion + 1;

  const saveMutation = useMutation({
    mutationFn: (status: 'DRAFT' | 'PUBLISHED') => {
      const markerLines = markers
        .filter((m) => m.name.trim() && m.value.trim())
        .map(
          (m) =>
            `${m.name.trim()} | ${m.value.trim()} | ${m.unit.trim() || '—'} | ${m.reference.trim() || '—'} | ${m.flag}`,
        );
      const combinedLab = [...markerLines, labNotes.trim()].filter(Boolean).join('\n');

      return api.put<ExamResult>(`/api/doctor/appointments/${appointmentId}/exam-result`, {
        resultText: resultText.trim(),
        labResults: combinedLab || null,
        followUpDate: followUpDate || null,
        prescription: medications
          .filter((m) => m.name.trim())
          .map((m) => ({
            name: m.name.trim(),
            dosage: m.dosage.trim() || 'Theo chỉ định',
            instructions: m.instructions.trim(),
          })),
        // Nháp và phiên bản chỉ có khi máy chủ hỗ trợ; nếu không, máy chủ lưu và hoàn tất lượt khám.
        ...(FEATURES.recordVersions
          ? { status, reason: revisionReason.trim(), linkedRequestCode }
          : {}),
      });
    },
    onSuccess: (saved, status) => {
      client.setQueryData(['doctor', 'exam-result', appointmentId], saved);
      void client.invalidateQueries({ queryKey: ['doctor'] });
      void client.invalidateQueries({ queryKey: ['record-versions'] });
      void client.invalidateQueries({ queryKey: ['exam-results'] });
      if (!FEATURES.recordVersions) {
        showToast({
          tone: 'success',
          title: 'Đã lưu kết quả khám',
          description: 'Lượt khám đã hoàn tất và cập nhật sang hồ sơ người bệnh.',
        });
        navigate('/bac-si/lich-hen');
      } else if (status === 'DRAFT') {
        showToast({
          tone: 'info',
          title: 'Đã lưu bản nháp bệnh án',
          description: 'Người bệnh chưa nhìn thấy bản nháp cho đến khi bác sĩ bấm Công bố.',
        });
      } else {
        showToast({
          tone: 'success',
          title: `Đã công bố phiên bản v${nextPublishedVersion}`,
          description:
            currentPublishedVersion > 0
              ? 'Phiên bản mới đã phát hành; bản cũ vẫn được bảo toàn trong lịch sử.'
              : 'Lượt khám đã hoàn tất và cập nhật sang hồ sơ người bệnh.',
        });
        navigate('/bac-si/lich-hen');
      }
    },
    onError: () => {
      showToast({
        tone: 'danger',
        title: 'Chưa thể lưu bệnh án',
        description: 'Vui lòng kiểm tra kết luận lâm sàng và thử lại.',
      });
    },
  });

  const uploadMutation = useMutation({
    // Máy chủ nhận cả lô ảnh trong một request, trường `images`, và trả về mảng ảnh vừa tạo.
    mutationFn: (files: File[]) => {
      const formData = new FormData();
      for (const file of files) formData.append('images', file);
      return api.post<ExamImage[]>(`/api/doctor/appointments/${appointmentId}/images`, formData);
    },
    onSuccess: (created) => {
      setImages((prev) => [...prev, ...created]);
      showToast({
        tone: 'success',
        title:
          created.length === 1
            ? `Đã đính kèm ảnh ${created[0]?.name ?? ''}`
            : `Đã đính kèm ${created.length} ảnh`,
      });
    },
    onError: (error) => {
      showToast({
        tone: 'danger',
        title: 'Không thể tải ảnh lên',
        description:
          error instanceof ApiError ? error.message : 'Vui lòng chọn tệp JPG, tối đa 5 MB mỗi ảnh.',
      });
    },
  });

  const handleImageFiles = (files: FileList | null) => {
    if (!files?.length) return;
    const accepted: File[] = [];
    for (const file of Array.from(files)) {
      if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
        showToast({
          tone: 'warning',
          title: 'Định dạng không hỗ trợ',
          description: `Tệp ${file.name} không phải ảnh JPG.`,
        });
        continue;
      }
      if (file.size > MAX_IMAGE_SIZE_BYTES) {
        showToast({
          tone: 'warning',
          title: 'Ảnh vượt dung lượng cho phép',
          description: `Tệp ${file.name} lớn hơn ${MAX_IMAGE_SIZE_BYTES / (1024 * 1024)} MB.`,
        });
        continue;
      }
      accepted.push(file);
    }
    if (accepted.length === 0) return;
    if (images.length + accepted.length > MAX_IMAGES_PER_VISIT) {
      showToast({
        tone: 'warning',
        title: 'Quá số ảnh cho phép',
        description: `Mỗi lượt khám chỉ được đính kèm tối đa ${MAX_IMAGES_PER_VISIT} ảnh.`,
      });
      return;
    }
    uploadMutation.mutate(accepted);
  };

  const deleteImageMutation = useMutation({
    mutationFn: (imageId: number) =>
      api.delete<void>(`/api/doctor/appointments/${appointmentId}/images/${imageId}`),
    onSuccess: (_, imageId) => {
      setImages((prev) => prev.filter((img) => img.id !== imageId));
    },
  });

  const detail = detailQuery.data;

  // Cảnh báo nhẹ nếu tên thuốc vừa kê trùng từ khóa trong ghi chú dị ứng của bệnh nhân
  const allergyConflict = useMemo(() => {
    if (!detail || detail.patient.allergyStatus !== 'HAS' || !detail.patient.allergyNote) {
      return null;
    }
    const tokens = detail.patient.allergyNote
      .toLowerCase()
      .split(/[\s,;()]+/)
      .filter((t) => t.length >= 4 && !['dị', 'ứng', 'thuốc', 'kháng', 'sinh'].includes(t));
    for (const med of medications) {
      const name = med.name.toLowerCase();
      if (!name) continue;
      const hit = tokens.find((t) => name.includes(t));
      if (hit)
        return `${med.name} có từ khóa liên quan tới tiền sử dị ứng (${detail.patient.allergyNote}).`;
    }
    return null;
  }, [detail, medications]);

  const handlePublish = (e: FormEvent) => {
    e.preventDefault();
    if (!resultText.trim()) {
      showToast({
        tone: 'warning',
        title: 'Thiếu kết luận lâm sàng',
        description: 'Vui lòng nhập chẩn đoán và hướng điều trị trước khi công bố.',
      });
      return;
    }
    if (FEATURES.recordVersions && currentPublishedVersion > 0 && !revisionReason.trim()) {
      showToast({
        tone: 'warning',
        title: 'Thiếu lý do hiệu chỉnh',
        description: 'Vui lòng ghi rõ lý do tạo phiên bản mới để bảo đảm lưu vết bệnh án.',
      });
      return;
    }
    saveMutation.mutate('PUBLISHED');
  };

  if (detailQuery.isPending || resultQuery.isPending) {
    return (
      <div className="doc-page">
        <BookingMessage loading />
      </div>
    );
  }

  if (detailQuery.error || !detail) {
    return (
      <div className="doc-page">
        <BookingMessage error={detailQuery.error} onRetry={() => void detailQuery.refetch()} />
      </div>
    );
  }

  return (
    <div className="doc-page">
      <div className="doc-head">
        <div>
          <Link to="/bac-si/lich-hen" className="doc-link mb-1.5 text-[13px]">
            <ArrowLeft size={14} aria-hidden="true" />
            Quay lại lịch hẹn
          </Link>
          <h1 className="doc-head__title">
            {currentPublishedVersion > 0
              ? 'Hiệu chỉnh & cập nhật bệnh án'
              : 'Nhập kết quả khám & kê đơn'}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {FEATURES.recordVersions && (
            <button type="button" className="doc-btn" onClick={() => setVersionModalOpen(true)}>
              <History size={15} aria-hidden="true" />
              Lịch sử phiên bản ({versionsQuery.data?.versions.length ?? 0})
            </button>
          )}
          <Link to={`/bac-si/benh-nhan/${detail.patient.id}`} className="doc-btn doc-btn--soft">
            Mở hồ sơ bệnh nhân
          </Link>
        </div>
      </div>

      {linkedRequestCode && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#cde4e8] bg-[#f4fbfc] px-4 py-3 text-[13.5px] text-brand-ink">
          <span>
            Đang hiệu chỉnh theo yêu cầu <strong>{linkedRequestCode}</strong> — khi công bố, phiên
            bản <strong>v{nextPublishedVersion}</strong> sẽ cập nhật tự động trạng thái xử lý yêu
            cầu.
          </span>
          <Link to="/bac-si/hieu-chinh" className="doc-link text-[12.5px]">
            Xem danh sách yêu cầu
          </Link>
        </div>
      )}

      {/* Tier 1: Unified Clinical Patient Identity & Safety Banner (no duplicate sidebar card) */}
      <section
        className="doc-patient-banner"
        aria-label="Thông tin nhận diện và an toàn người bệnh"
      >
        <div className="doc-patient-banner__top">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="m-0 text-[20px] font-semibold text-brand-ink">
              {detail.patient.fullName}
            </h2>
            {versionsQuery.data && (
              <span className="text-[13px] font-medium text-ink-secondary tabular-nums">
                Hồ sơ <strong className="text-ink">{versionsQuery.data.recordCode}</strong>
                {currentPublishedVersion > 0
                  ? ` (Đang hiệu lực v${currentPublishedVersion})`
                  : ' (Chưa công bố)'}
              </span>
            )}
          </div>
          <span className="doc-pill" data-tone={detail.visitStatus}>
            {VISIT_STATUS_LABELS[detail.visitStatus]}
          </span>
        </div>

        <dl className="doc-patient-banner__meta">
          <div>
            <dt>Mã bệnh nhân</dt>
            <dd>{detail.patient.patientCode}</dd>
          </div>
          <div>
            <dt>Số thứ tự</dt>
            <dd>
              {detail.ticketNumber != null ? String(detail.ticketNumber).padStart(2, '0') : '—'}
            </dd>
          </div>
          <div>
            <dt>Giới tính</dt>
            <dd>{GENDER_LABELS[detail.patient.gender]}</dd>
          </div>
          <div>
            <dt>Ngày sinh</dt>
            <dd>{formatShortDateVN(detail.patient.dateOfBirth)}</dd>
          </div>
          <div>
            <dt>Điện thoại</dt>
            <dd>{detail.patient.phone}</dd>
          </div>
          <div>
            <dt>Hình thức khám</dt>
            <dd>{detail.hasInsurance ? 'Có thẻ BHYT' : 'Khám dịch vụ'}</dd>
          </div>
          <div>
            <dt>Ngày khám</dt>
            <dd>{formatDateVN(detail.date)}</dd>
          </div>
          <div>
            <dt>Khung giờ</dt>
            <dd>{formatTimeSlot(detail.timeSlot)}</dd>
          </div>
        </dl>

        {detail.reason && (
          <p className="m-0 border-t border-[#ebf2f4] px-[22px] py-3 text-[13.5px] break-words whitespace-pre-line text-ink-secondary">
            Lý do thăm khám: <strong className="font-semibold text-ink">{detail.reason}</strong>
          </p>
        )}

        <div className="doc-patient-banner__safety">
          <AllergyAlert
            status={detail.patient.allergyStatus}
            note={detail.patient.allergyNote}
            compact
          />
        </div>
      </section>

      <form onSubmit={handlePublish} className="doc-split">
        {/* Left: Unified Clinical Charting Sheet */}
        <div className="doc-sheet min-w-0">
          {/* 1. Kết luận lâm sàng */}
          <section className="doc-sheet__section">
            <div className="doc-sheet__head">
              <h2 className="doc-sheet__title">1. Chẩn đoán &amp; kết luận lâm sàng *</h2>
            </div>
            <textarea
              rows={4}
              required
              className="doc-textarea"
              placeholder="Nhập chẩn đoán chính, diễn tiến lâm sàng và hướng dẫn điều trị / sinh hoạt..."
              value={resultText}
              onChange={(e) => setResultText(e.target.value)}
            />
          </section>

          {/* 2. Cận lâm sàng & Hình ảnh */}
          <section className="doc-sheet__section">
            <div className="doc-sheet__head">
              <div>
                <h2 className="doc-sheet__title">
                  2. Chỉ số xét nghiệm &amp; hình ảnh cận lâm sàng
                </h2>
                <p className="doc-sheet__sub">
                  Đồng bộ trực tiếp thành bảng tham chiếu trên hồ sơ người bệnh.
                </p>
              </div>
              <button
                type="button"
                className="doc-btn doc-btn--soft"
                onClick={() =>
                  setMarkers((prev) => [
                    ...prev,
                    { name: '', value: '', unit: '', reference: '', flag: 'NORMAL' },
                  ])
                }
              >
                <Plus size={15} aria-hidden="true" />
                Thêm chỉ số
              </button>
            </div>

            <div className="grid gap-4">
              <div className="doc-preset-bar" aria-label="Mẫu chỉ số nhanh">
                {LAB_MARKER_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    className="doc-preset-chip"
                    onClick={() => setMarkers((prev) => [...prev, { ...preset }])}
                  >
                    + {preset.name}
                  </button>
                ))}
              </div>
              {markers.length > 0 && (
                <div className="grid gap-2.5">
                  {markers.map((marker, idx) => (
                    <div key={idx} className="doc-editor-row">
                      <div className="doc-lab-top">
                        <input
                          className="doc-input"
                          placeholder="Tên chỉ số (VD: ALT SGPT)"
                          value={marker.name}
                          onChange={(e) =>
                            setMarkers((prev) =>
                              prev.map((m, i) => (i === idx ? { ...m, name: e.target.value } : m)),
                            )
                          }
                        />
                        <input
                          className="doc-input tabular-nums"
                          placeholder="Giá trị"
                          value={marker.value}
                          onChange={(e) =>
                            setMarkers((prev) =>
                              prev.map((m, i) => (i === idx ? { ...m, value: e.target.value } : m)),
                            )
                          }
                        />
                        <input
                          className="doc-input"
                          placeholder="Đơn vị"
                          value={marker.unit}
                          onChange={(e) =>
                            setMarkers((prev) =>
                              prev.map((m, i) => (i === idx ? { ...m, unit: e.target.value } : m)),
                            )
                          }
                        />
                        <button
                          type="button"
                          className="doc-btn"
                          aria-label="Xóa chỉ số"
                          onClick={() => setMarkers((prev) => prev.filter((_, i) => i !== idx))}
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      </div>
                      <div className="doc-lab-bottom">
                        <input
                          className="doc-input"
                          placeholder="Khoảng tham chiếu (VD: < 40 U/L)"
                          value={marker.reference}
                          onChange={(e) =>
                            setMarkers((prev) =>
                              prev.map((m, i) =>
                                i === idx ? { ...m, reference: e.target.value } : m,
                              ),
                            )
                          }
                        />
                        <BookingSelect
                          size="compact"
                          ariaLabel="Đánh giá chỉ số"
                          value={marker.flag}
                          options={[
                            { value: 'NORMAL', label: 'Bình thường' },
                            { value: 'HIGH', label: 'Cao (H)' },
                            { value: 'LOW', label: 'Thấp (L)' },
                          ]}
                          onChange={(nextFlag) =>
                            setMarkers((prev) =>
                              prev.map((m, i) =>
                                i === idx ? { ...m, flag: nextFlag as ParsedLabMarker['flag'] } : m,
                              ),
                            )
                          }
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-ink-secondary">
                  Ghi chú siêu âm / X-quang / cận lâm sàng bổ sung
                </label>
                <textarea
                  rows={2}
                  className="doc-textarea"
                  placeholder="VD: Siêu âm ổ bụng tổng quát: Gan nhiễm mỡ nhẹ độ I, đường mật không giãn..."
                  value={labNotes}
                  onChange={(e) => setLabNotes(e.target.value)}
                />
              </div>

              <div className="grid gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[13px] font-medium text-ink-secondary">
                    Ảnh kết quả đính kèm (siêu âm, nội soi, X-quang — JPG, tối đa 5 MB mỗi ảnh)
                  </span>
                  <span className="text-[12px] text-ink-muted tabular-nums">
                    {images.length} ảnh
                  </span>
                </div>

                <label
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingImage(true);
                  }}
                  onDragLeave={() => setIsDraggingImage(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDraggingImage(false);
                    handleImageFiles(e.dataTransfer.files);
                  }}
                  className={[
                    'flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed px-4 py-4 text-center transition-colors',
                    isDraggingImage
                      ? 'border-brand bg-brand-wash text-brand-ink'
                      : 'border-[#c6dae0] bg-[#f8fbfc] text-ink-secondary hover:border-brand hover:bg-[#f2fafb]',
                  ].join(' ')}
                >
                  <Upload size={18} className="text-brand-ink" aria-hidden="true" />
                  <span className="text-[13.5px] font-semibold text-ink">
                    {uploadMutation.isPending
                      ? 'Đang tải ảnh lên…'
                      : 'Kéo thả ảnh kết quả vào đây hoặc bấm để chọn tệp'}
                  </span>
                  <span className="text-[12px] text-ink-muted">
                    Tối đa 10 ảnh JPG mỗi lượt khám — bấm ảnh đã tải để xem lớn
                  </span>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg"
                    className="sr-only"
                    onChange={(e) => {
                      handleImageFiles(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </label>

                {images.length > 0 && (
                  <div className="doc-img-grid">
                    {images.map((img) => (
                      <div key={img.id} className="doc-img-card">
                        <button
                          type="button"
                          className="cursor-pointer border-0 bg-transparent p-0"
                          onClick={() => setLightboxImage({ url: img.url, name: img.name })}
                        >
                          <img src={img.url} alt={img.name} />
                        </button>
                        <div className="doc-img-card__foot">
                          <span className="truncate font-medium text-ink">{img.name}</span>
                          <button
                            type="button"
                            className="cursor-pointer text-danger-text hover:opacity-80"
                            aria-label={`Xóa ảnh ${img.name}`}
                            onClick={() => deleteImageMutation.mutate(img.id)}
                          >
                            <Trash2 size={14} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* 3. Đơn thuốc */}
          <section className="doc-sheet__section">
            <div className="doc-sheet__head">
              <div>
                <h2 className="doc-sheet__title">3. Đơn thuốc ngoại trú</h2>
                <p className="doc-sheet__sub">
                  Ghi rõ tên thuốc, hàm lượng, liều lượng, thời gian và cách dùng cho từng thuốc.
                </p>
              </div>
              <button
                type="button"
                className="doc-btn doc-btn--soft"
                onClick={() =>
                  setMedications((prev) => [...prev, { name: '', dosage: '', instructions: '' }])
                }
              >
                <Plus size={15} aria-hidden="true" />
                Thêm thuốc
              </button>
            </div>

            {detail.patient.allergyStatus === 'HAS' && (
              <div className="doc-rx-allergy-strip" role="note">
                <AlertTriangle size={15} className="shrink-0" aria-hidden="true" />
                <span>
                  Lưu ý dị ứng khi kê đơn:{' '}
                  <strong>{detail.patient.allergyNote || 'Người bệnh có tiền sử dị ứng'}</strong>
                </span>
              </div>
            )}

            <div className="grid gap-3">
              <div className="doc-preset-bar" aria-label="Mẫu thuốc phổ biến">
                {RX_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    className="doc-preset-chip"
                    onClick={() =>
                      setMedications((prev) => {
                        const hasOnlyEmpty =
                          prev.length === 1 && !prev[0].name.trim() && !prev[0].dosage.trim();
                        return hasOnlyEmpty ? [{ ...preset }] : [...prev, { ...preset }];
                      })
                    }
                  >
                    + {preset.name}
                  </button>
                ))}
              </div>

              {allergyConflict && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-[10px] border border-[#f5b7ad] bg-danger-bg px-3.5 py-2.5 text-[13px] font-medium text-danger-text"
                >
                  <AlertTriangle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{allergyConflict}</span>
                </div>
              )}

              {medications.map((med, idx) => (
                <div key={idx} className="doc-editor-row">
                  <div className="doc-rx-top">
                    <input
                      className="doc-input"
                      placeholder="Tên thuốc & hàm lượng"
                      value={med.name}
                      onChange={(e) =>
                        setMedications((prev) =>
                          prev.map((m, i) => (i === idx ? { ...m, name: e.target.value } : m)),
                        )
                      }
                    />
                    <input
                      className="doc-input"
                      placeholder="Liều & thời gian (VD: 2 viên/ngày, 14 ngày)"
                      value={med.dosage}
                      onChange={(e) =>
                        setMedications((prev) =>
                          prev.map((m, i) => (i === idx ? { ...m, dosage: e.target.value } : m)),
                        )
                      }
                    />
                    <button
                      type="button"
                      className="doc-btn"
                      aria-label="Xóa dòng thuốc"
                      onClick={() =>
                        setMedications((prev) =>
                          prev.length > 1
                            ? prev.filter((_, i) => i !== idx)
                            : [{ name: '', dosage: '', instructions: '' }],
                        )
                      }
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                  <input
                    className="doc-input"
                    placeholder="Đường dùng & hướng dẫn chi tiết (VD: Uống 1 viên buổi sáng trước ăn 30 phút)"
                    value={med.instructions}
                    onChange={(e) =>
                      setMedications((prev) =>
                        prev.map((m, i) =>
                          i === idx ? { ...m, instructions: e.target.value } : m,
                        ),
                      )
                    }
                  />
                </div>
              ))}
            </div>
          </section>

          {/* 4. Tái khám, Lý do phiên bản & Công bố */}
          <section className="doc-sheet__section">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-ink">
                  4. Hẹn ngày tái khám (tùy chọn)
                </label>
                <div className="flex items-center gap-2">
                  <div className="flex-1">
                    <BookingDatePicker
                      value={followUpDate}
                      minDate={addDays(todayVN(), 1)}
                      maxDate={addDays(todayVN(), FOLLOW_UP_MAX_DAYS)}
                      weekdaysOnly
                      enableYearMonthSelect
                      placeholder="Chọn ngày tái khám"
                      ariaLabel="Chọn ngày tái khám"
                      onChange={setFollowUpDate}
                    />
                  </div>
                  {followUpDate && (
                    <button type="button" className="doc-btn" onClick={() => setFollowUpDate('')}>
                      Xóa
                    </button>
                  )}
                </div>
                <p className="mt-1.5 mb-0 text-[12px] text-ink-muted">
                  Chỉ chọn ngày làm việc (Thứ 2 – Thứ 6, trong vòng {FOLLOW_UP_MAX_DAYS} ngày tới).
                </p>
              </div>
              {FEATURES.recordVersions && (
                <div>
                  <label
                    htmlFor="doctor-revision-reason"
                    className="mb-1.5 block text-[13px] font-semibold text-ink"
                  >
                    {currentPublishedVersion > 0
                      ? 'Lý do tạo phiên bản hiệu chỉnh *'
                      : 'Ghi chú phiên bản (tùy chọn)'}
                  </label>
                  <input
                    id="doctor-revision-reason"
                    type="text"
                    className="doc-input w-full"
                    required={currentPublishedVersion > 0}
                    placeholder={
                      currentPublishedVersion > 0
                        ? 'VD: Bổ sung kết quả siêu âm / điều chỉnh liều thuốc'
                        : 'VD: Công bố kết quả khám ban đầu'
                    }
                    value={revisionReason}
                    onChange={(e) => setRevisionReason(e.target.value)}
                  />
                </div>
              )}
            </div>

            <div className="doc-publish-bar">
              {FEATURES.recordVersions ? (
                <>
                  <p className="doc-publish-hint">
                    <strong>Lưu nháp</strong> chỉ lưu nội bộ (người bệnh chưa nhìn thấy).{' '}
                    <strong>Công bố v{nextPublishedVersion}</strong> sẽ phát hành chính thức lên hồ
                    sơ người bệnh và chuyển lượt khám sang Hoàn tất.
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      className="doc-btn"
                      disabled={saveMutation.isPending}
                      onClick={() => saveMutation.mutate('DRAFT')}
                    >
                      <Save size={15} aria-hidden="true" />
                      Lưu nháp
                    </button>
                    <button
                      type="submit"
                      className="doc-btn doc-btn--primary"
                      disabled={saveMutation.isPending}
                    >
                      <CheckCircle2 size={16} aria-hidden="true" />
                      {saveMutation.isPending
                        ? 'Đang công bố…'
                        : `Công bố phiên bản v${nextPublishedVersion}`}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="doc-publish-hint">
                    <strong>Lưu kết quả khám</strong> sẽ cập nhật hồ sơ người bệnh và chuyển lượt
                    khám sang Hoàn tất.
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="submit"
                      className="doc-btn doc-btn--primary"
                      disabled={saveMutation.isPending}
                    >
                      <CheckCircle2 size={16} aria-hidden="true" />
                      {saveMutation.isPending ? 'Đang lưu…' : 'Lưu kết quả khám'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </section>
        </div>

        {/* Right: Pure Reference Sidebar (Pre-visit intake + Previous visit, NO duplicate identity/allergy) */}
        <aside className="doc-sticky-panel" aria-label="Thông tin tham chiếu lâm sàng">
          <div className="doc-card doc-detail-card">
            {FEATURES.preVisit && (
              <div className="doc-detail-section">
                <DoctorPreVisitCard appointmentId={appointmentId} embedded />
              </div>
            )}

            {detail.previousVisit && (
              <div className="doc-detail-section grid gap-2.5 text-[13.5px]">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="m-0 text-[14px] font-semibold text-brand-ink">
                    Lần khám gần nhất
                  </h3>
                  <span className="text-[12px] text-ink-muted tabular-nums">
                    {formatDateVN(detail.previousVisit.date)}
                  </span>
                </div>
                <p className="m-0 leading-relaxed text-ink-secondary">
                  {detail.previousVisit.summary}
                </p>
                {detail.previousVisit.images.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {detail.previousVisit.images.map((img) => (
                      <button
                        key={img.id}
                        type="button"
                        className="doc-btn text-[12px]"
                        onClick={() => setLightboxImage({ url: img.url, name: img.name })}
                      >
                        <ImageIcon size={14} aria-hidden="true" />
                        {img.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>
      </form>

      {FEATURES.recordVersions && (
        <MedicalRecordVersionModal
          open={versionModalOpen}
          onClose={() => setVersionModalOpen(false)}
          appointmentId={appointmentId}
          viewerRole="DOCTOR"
        />
      )}

      <Modal
        open={Boolean(lightboxImage)}
        onClose={() => setLightboxImage(null)}
        title={lightboxImage?.name ?? 'Ảnh cận lâm sàng'}
      >
        {lightboxImage && (
          <img
            src={lightboxImage.url}
            alt={lightboxImage.name}
            className="max-h-[75vh] w-full rounded-lg object-contain"
          />
        )}
      </Modal>
    </div>
  );
}

/* ============================================================================
   D6a · Danh sách bệnh nhân (/bac-si/benh-nhan)
   ============================================================================ */
export function DoctorPatientsPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q')?.trim() ?? '';
  const filter = (params.get('filter') ?? 'ALL') as DoctorPatientsFilter;
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1);
  const [searchDraft, setSearchDraft] = useState(q);
  const [previousSearch, setPreviousSearch] = useState(q);
  if (previousSearch !== q) {
    setPreviousSearch(q);
    setSearchDraft(q);
  }

  const query = useQuery({
    queryKey: ['doctor', 'patients', q, filter, page],
    queryFn: ({ signal }) =>
      api.get<DoctorPatientsResponse>(
        '/api/doctor/patients?' + new URLSearchParams({ q, filter, page: String(page) }),
        { signal },
      ),
  });

  const data = query.data;
  const applyParams = (next: { q?: string; filter?: DoctorPatientsFilter; page?: number }) => {
    const out = new URLSearchParams();
    const nextQ = next.q !== undefined ? next.q : q;
    const nextFilter = next.filter ?? filter;
    const nextPage = next.page ?? 1;
    if (nextQ) out.set('q', nextQ);
    if (nextFilter && nextFilter !== 'ALL') out.set('filter', nextFilter);
    if (nextPage > 1) out.set('page', String(nextPage));
    setParams(out);
  };

  return (
    <div className="doc-page">
      <div className="doc-head">
        <div>
          <h1 className="doc-head__title">Danh sách bệnh nhân</h1>
          <p className="doc-head__sub">
            Tra cứu người bệnh đã từng thăm khám, lọc trường hợp hẹn tái khám hoặc có dị ứng thuốc.
          </p>
        </div>
      </div>

      {data && (
        <div className="doc-summary-strip" role="group" aria-label="Thống kê nhanh người bệnh">
          <button
            type="button"
            className="doc-summary-strip__item"
            data-active={filter === 'ALL'}
            onClick={() => applyParams({ filter: 'ALL', page: 1 })}
          >
            <span className="doc-summary-strip__label">Khám trong tuần</span>
            <strong className="doc-summary-strip__value">{data.counts.visitedThisWeek}</strong>
          </button>
          <button
            type="button"
            className="doc-summary-strip__item"
            data-active={filter === 'FOLLOW_UP'}
            onClick={() => applyParams({ filter: 'FOLLOW_UP', page: 1 })}
          >
            <span className="doc-summary-strip__label">Hẹn tái khám</span>
            <strong className="doc-summary-strip__value">{data.counts.followUp}</strong>
          </button>
          <button
            type="button"
            className="doc-summary-strip__item"
            data-active={filter === 'ALLERGY'}
            onClick={() => applyParams({ filter: 'ALLERGY', page: 1 })}
          >
            <span className="doc-summary-strip__label">Có dị ứng</span>
            <strong className="doc-summary-strip__value" data-tone="danger">
              {data.counts.allergy}
            </strong>
          </button>
          <button
            type="button"
            className="doc-summary-strip__item"
            data-active={filter === 'UNDECLARED'}
            onClick={() => applyParams({ filter: 'UNDECLARED', page: 1 })}
          >
            <span className="doc-summary-strip__label">Chưa khai dị ứng</span>
            <strong className="doc-summary-strip__value">{data.counts.undeclared}</strong>
          </button>
        </div>
      )}

      <div className="doc-toolbar">
        <form
          className="doc-toolbar__group"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            applyParams({ q: searchDraft.trim(), page: 1 });
          }}
        >
          <div className="doc-search-wrap">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              className="doc-input"
              placeholder="Tìm tên hoặc mã BN…"
              aria-label="Tên hoặc mã bệnh nhân"
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
            />
          </div>
          <button type="submit" className="doc-btn doc-btn--soft">
            Tìm kiếm
          </button>
          {(q || filter !== 'ALL') && (
            <button
              type="button"
              className="doc-btn"
              onClick={() => {
                setSearchDraft('');
                setParams({});
              }}
            >
              Xóa bộ lọc
            </button>
          )}
        </form>

        <div className="doc-tabs" role="group" aria-label="Lọc danh sách bệnh nhân">
          {(
            [
              ['ALL', `Tất cả (${data?.counts.all ?? 0})`],
              ['FOLLOW_UP', 'Hẹn tái khám'],
              ['ALLERGY', 'Có dị ứng'],
              ['UNDECLARED', 'Chưa khai'],
            ] as [DoctorPatientsFilter, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={filter === key}
              onClick={() => applyParams({ filter: key, page: 1 })}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {!data ? (
        <BookingMessage
          loading={query.isPending}
          error={query.error}
          onRetry={() => void query.refetch()}
        />
      ) : data.items.length === 0 ? (
        <div className="doc-card">
          <div className="doc-card__body grid justify-items-center gap-3 py-10 text-center">
            <p className="m-0 text-[15px] font-medium text-ink">
              Không tìm thấy người bệnh phù hợp bộ lọc hiện tại.
            </p>
            <button
              type="button"
              className="doc-btn doc-btn--soft"
              onClick={() => {
                setSearchDraft('');
                setParams({});
              }}
            >
              Xóa tìm kiếm
            </button>
          </div>
        </div>
      ) : (
        <div className="doc-card">
          <div className="doc-table-wrap">
            <table className="doc-table">
              <thead>
                <tr>
                  <th>Mã BN</th>
                  <th>Bệnh nhân</th>
                  <th>Dị ứng</th>
                  <th>Khám gần nhất</th>
                  <th>Chẩn đoán tóm tắt</th>
                  <th>Tái khám</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((item) => (
                  <tr key={item.id}>
                    <td className="font-semibold text-brand-ink tabular-nums whitespace-nowrap">
                      {item.patientCode}
                    </td>
                    <td>
                      <Link
                        to={`/bac-si/benh-nhan/${item.id}`}
                        className="font-semibold text-ink hover:text-brand-ink"
                      >
                        {item.fullName}
                      </Link>
                      <div className="text-[12px] text-ink-muted tabular-nums">
                        {GENDER_LABELS[item.gender]}, {item.age} tuổi
                      </div>
                    </td>
                    <td>
                      {item.allergyStatus === 'NONE' ? (
                        <span className="doc-allergy-quiet">Không dị ứng</span>
                      ) : (
                        <span
                          className="doc-pill doc-pill--wrap max-w-[230px]"
                          data-tone={item.allergyStatus}
                        >
                          {item.allergyStatus === 'HAS'
                            ? item.allergyNote || 'Có dị ứng'
                            : ALLERGY_STATUS_LABELS[item.allergyStatus]}
                        </span>
                      )}
                    </td>
                    <td className="text-ink-secondary tabular-nums whitespace-nowrap">
                      {item.lastVisitDate ? formatDateVN(item.lastVisitDate) : '—'}
                    </td>
                    <td className="max-w-[300px] text-ink-secondary">
                      {item.lastSummary ?? 'Chưa có kết luận'}
                    </td>
                    <td className="tabular-nums whitespace-nowrap">
                      {item.followUpDate ? (
                        <span className="font-medium text-brand-ink">
                          {formatDateVN(item.followUpDate)}
                        </span>
                      ) : (
                        <span className="text-ink-muted">—</span>
                      )}
                    </td>
                    <td className="text-right whitespace-nowrap">
                      <Link to={`/bac-si/benh-nhan/${item.id}`} className="doc-link">
                        Mở hồ sơ <ArrowRight size={14} aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {data.total > data.pageSize && (
            <div className="flex items-center justify-between border-t border-[#ebf2f4] px-5 py-3 text-[13px] text-ink-secondary">
              <span className="tabular-nums">
                Trang {data.page} · Tổng {data.total} người bệnh
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="doc-btn"
                  disabled={page <= 1}
                  onClick={() => applyParams({ page: page - 1 })}
                >
                  Trang trước
                </button>
                <button
                  type="button"
                  className="doc-btn"
                  disabled={page * data.pageSize >= data.total}
                  onClick={() => applyParams({ page: page + 1 })}
                >
                  Trang sau
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   D6 · Hồ sơ bệnh nhân (/bac-si/benh-nhan/:patientId)
   ============================================================================ */
type RecordTab = 'OVERVIEW' | 'HISTORY' | 'PRESCRIPTIONS' | 'IMAGES';

export function DoctorPatientRecordPage() {
  const { patientId } = useParams();
  const navigate = useNavigate();
  const id = Number(patientId ?? '1');
  const [tab, setTab] = useState<RecordTab>('OVERVIEW');
  const [versionApptId, setVersionApptId] = useState<number | null>(null);
  const [compareVisits, setCompareVisits] = useState(false);
  const [visitAId, setVisitAId] = useState<number>(0);
  const [visitBId, setVisitBId] = useState<number>(0);
  const [lightboxImage, setLightboxImage] = useState<{ url: string; name: string } | null>(null);

  const query = useQuery({
    queryKey: ['doctor', 'patient-record', id],
    queryFn: ({ signal }) => api.get<DoctorPatientRecord>(`/api/doctor/patients/${id}`, { signal }),
    enabled: Number.isSafeInteger(id) && id > 0,
  });

  const record = query.data;

  if (query.isPending) {
    return (
      <div className="doc-page">
        <BookingMessage loading />
      </div>
    );
  }

  if (query.error || !record) {
    return (
      <div className="doc-page">
        <BookingMessage error={query.error} onRetry={() => void query.refetch()} />
      </div>
    );
  }

  const p = record.patient;

  return (
    <div className="doc-page">
      <div>
        <Link to="/bac-si/benh-nhan" className="doc-link mb-2 text-[13px]">
          <ArrowLeft size={14} aria-hidden="true" />
          Danh sách bệnh nhân
        </Link>

        <section
          className="doc-patient-banner"
          aria-label="Thông tin hành chính và an toàn bệnh nhân"
        >
          <div className="doc-patient-banner__top">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h1 className="m-0 text-[22px] font-semibold leading-tight text-brand-ink">
                {p.fullName}
              </h1>
              <span className="text-[13px] font-medium text-ink-secondary tabular-nums">
                Mã bệnh nhân: <strong className="text-ink">{p.patientCode}</strong>
              </span>
            </div>

            {record.todayAppointment && (
              <Link
                to={`/bac-si/nhap-ket-qua/${record.todayAppointment.id}`}
                className="doc-btn doc-btn--primary"
              >
                Nhập kết quả lượt hôm nay
              </Link>
            )}
          </div>

          <dl className="doc-patient-banner__meta">
            <div>
              <dt>Giới tính</dt>
              <dd>{GENDER_LABELS[p.gender]}</dd>
            </div>
            <div>
              <dt>Ngày sinh</dt>
              <dd>{formatShortDateVN(p.dateOfBirth)}</dd>
            </div>
            <div>
              <dt>Điện thoại</dt>
              <dd>{p.phone}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd className="break-all font-normal">{p.email}</dd>
            </div>
            <div>
              <dt>Hình thức khám</dt>
              <dd>
                {record.todayAppointment
                  ? record.todayAppointment.hasInsurance
                    ? 'Có thẻ BHYT'
                    : 'Khám dịch vụ'
                  : 'Hồ sơ ngoại trú'}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt>Địa chỉ</dt>
              <dd className="font-normal">{p.address}</dd>
            </div>
          </dl>

          <div className="doc-patient-banner__safety">
            <AllergyAlert status={p.allergyStatus} note={p.allergyNote} compact />
          </div>
        </section>
      </div>

      <div className="doc-toolbar">
        <div className="doc-tabs" role="tablist" aria-label="Phân mục hồ sơ bệnh nhân">
          {(
            [
              ['OVERVIEW', 'Tổng quan'],
              ['HISTORY', `Lịch sử khám (${record.history.length})`],
              ['PRESCRIPTIONS', `Đơn thuốc (${record.prescriptions.length})`],
              ['IMAGES', `Ảnh kết quả (${record.images.length})`],
            ] as [RecordTab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              aria-pressed={tab === key}
              onClick={() => setTab(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'OVERVIEW' && (
        <div className="doc-split">
          <div className="grid gap-4">
            <section className="doc-card">
              <div className="doc-card__head">
                <h2 className="doc-card__title">Đơn thuốc gần nhất</h2>
                {record.latestPrescription && (
                  <span className="text-[12.5px] text-ink-muted tabular-nums">
                    Kê ngày {formatDateVN(record.latestPrescription.date)}
                  </span>
                )}
              </div>
              <div className="doc-card__body">
                {record.latestPrescription ? (
                  <div className="doc-table-wrap">
                    <table className="doc-table">
                      <thead>
                        <tr>
                          <th>Thuốc</th>
                          <th>Liều dùng</th>
                          <th>Thời gian</th>
                          <th>Hướng dẫn sử dụng</th>
                        </tr>
                      </thead>
                      <tbody>
                        {record.latestPrescription.items.map((med, i) => {
                          const { dose, duration } = splitDosage(med.dosage);
                          return (
                            <tr key={i}>
                              <td className="font-semibold text-ink">{med.name}</td>
                              <td className="text-ink whitespace-nowrap">{dose}</td>
                              <td className="text-ink-secondary whitespace-nowrap">{duration}</td>
                              <td className="text-ink-secondary">{med.instructions}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="m-0 text-[14px] text-ink-secondary">Chưa có đơn thuốc nào.</p>
                )}
              </div>
            </section>
          </div>

          <div className="grid gap-4">
            {record.todayAppointment && (
              <section className="doc-card">
                <div className="doc-card__head">
                  <h2 className="doc-card__title">Lượt khám hôm nay</h2>
                  <span className="doc-pill" data-tone={record.todayAppointment.visitStatus}>
                    {VISIT_STATUS_LABELS[record.todayAppointment.visitStatus]}
                  </span>
                </div>
                <div className="doc-card__body">
                  <dl className="doc-kv-grid">
                    <div>
                      <dt>Số thứ tự</dt>
                      <dd className="tabular-nums font-semibold text-brand-ink">
                        {record.todayAppointment.ticketNumber != null
                          ? String(record.todayAppointment.ticketNumber).padStart(2, '0')
                          : '—'}
                      </dd>
                    </div>
                    <div>
                      <dt>Khung giờ</dt>
                      <dd className="tabular-nums">
                        {formatTimeSlot(record.todayAppointment.timeSlot)}
                      </dd>
                    </div>
                    <div>
                      <dt>Chuyên khoa</dt>
                      <dd>{record.todayAppointment.specialty.name}</dd>
                    </div>
                    <div>
                      <dt>Hình thức</dt>
                      <dd>
                        {record.todayAppointment.hasInsurance ? 'Có thẻ BHYT' : 'Khám dịch vụ'}
                      </dd>
                    </div>
                  </dl>
                </div>
              </section>
            )}

            <section className="doc-card">
              <div className="doc-card__head">
                <h2 className="doc-card__title">Lịch sử khám gần đây</h2>
                <button
                  type="button"
                  className="doc-link text-[12.5px]"
                  onClick={() => setTab('HISTORY')}
                >
                  Xem tất cả
                </button>
              </div>
              <div className="divide-y divide-[#ebf2f4]">
                {record.history.slice(0, 3).map((item) => (
                  <div key={item.appointmentId} className="px-5 py-3.5 text-[13.5px]">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <strong className="text-ink">{item.specialty.name}</strong>
                        <span className="ml-2 text-[12.5px] text-ink-secondary">
                          {item.doctorName}
                        </span>
                      </div>
                      <span className="text-[12px] text-ink-muted tabular-nums">
                        {formatDateVN(item.date)}
                      </span>
                    </div>
                    <p className="mt-1 mb-0 text-ink-secondary leading-relaxed">{item.summary}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {tab === 'HISTORY' && (
        <div className="grid gap-4">
          {record.history.length >= 2 && (
            <div className="doc-card">
              <div className="doc-card__head">
                <div>
                  <h2 className="doc-card__title">Đối chiếu diễn biến giữa các lần khám</h2>
                  <p className="doc-card__sub">
                    So sánh song song chẩn đoán và các chỉ số có cùng tên &amp; đơn vị qua hai lượt
                    khám.
                  </p>
                </div>
                <button
                  type="button"
                  className={compareVisits ? 'doc-btn doc-btn--primary' : 'doc-btn doc-btn--soft'}
                  onClick={() => {
                    setCompareVisits((v) => !v);
                    if (!visitAId && record.history.length >= 2) {
                      setVisitAId(record.history[1].appointmentId);
                      setVisitBId(record.history[0].appointmentId);
                    }
                  }}
                >
                  <GitCompareArrows size={15} aria-hidden="true" />
                  {compareVisits ? 'Ẩn bảng so sánh' : 'So sánh 2 lần khám'}
                </button>
              </div>

              {compareVisits && (
                <div className="doc-card__body grid gap-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="grid gap-1.5 text-[12.5px] font-semibold text-ink-secondary">
                      <span>Lần khám trước (A)</span>
                      <BookingSelect
                        size="compact"
                        ariaLabel="Lần khám trước (A)"
                        value={String(visitAId || record.history[1].appointmentId)}
                        options={record.history.map((h) => ({
                          value: String(h.appointmentId),
                          label: `${formatDateVN(h.date)} · ${h.specialty.name} (${h.doctorName})`,
                        }))}
                        onChange={(nextVal) => setVisitAId(Number(nextVal))}
                      />
                    </div>
                    <div className="grid gap-1.5 text-[12.5px] font-semibold text-ink-secondary">
                      <span>Lần khám đối chiếu (B)</span>
                      <BookingSelect
                        size="compact"
                        ariaLabel="Lần khám đối chiếu (B)"
                        value={String(visitBId || record.history[0].appointmentId)}
                        options={record.history.map((h) => ({
                          value: String(h.appointmentId),
                          label: `${formatDateVN(h.date)} · ${h.specialty.name} (${h.doctorName})`,
                        }))}
                        onChange={(nextVal) => setVisitBId(Number(nextVal))}
                      />
                    </div>
                  </div>

                  {(() => {
                    const vA =
                      record.history.find((h) => h.appointmentId === visitAId) ?? record.history[1];
                    const vB =
                      record.history.find((h) => h.appointmentId === visitBId) ?? record.history[0];
                    const labsA = parseStructuredLabResults(vA.labResults).markers;
                    const labsB = parseStructuredLabResults(vB.labResults).markers;
                    const allNames = Array.from(
                      new Set([...labsA.map((m) => m.name), ...labsB.map((m) => m.name)]),
                    );
                    return (
                      <div className="grid gap-3">
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                          <div className="rounded-[10px] border border-[#e3eef1] bg-[#f8fbfc] p-3 text-[13px]">
                            <span className="block text-[11.5px] font-semibold text-ink-muted">
                              {formatDateVN(vA.date)} · {vA.specialty.name}
                            </span>
                            <p className="mt-1 mb-0 text-ink">{vA.resultText}</p>
                          </div>
                          <div className="rounded-[10px] border border-[#cfe5e9] bg-[#f2fafb] p-3 text-[13px]">
                            <span className="block text-[11.5px] font-semibold text-brand-ink">
                              {formatDateVN(vB.date)} · {vB.specialty.name}
                            </span>
                            <p className="mt-1 mb-0 text-ink">{vB.resultText}</p>
                          </div>
                        </div>

                        {allNames.length > 0 && (
                          <div className="doc-table-wrap rounded-[10px] border border-[#dce7ea]">
                            <table className="doc-table">
                              <thead>
                                <tr>
                                  <th>Chỉ số xét nghiệm</th>
                                  <th>{formatDateVN(vA.date)}</th>
                                  <th>{formatDateVN(vB.date)}</th>
                                  <th>Đối chiếu đơn vị</th>
                                </tr>
                              </thead>
                              <tbody>
                                {allNames.map((name) => {
                                  const a = labsA.find((m) => m.name === name);
                                  const b = labsB.find((m) => m.name === name);
                                  const comparable = Boolean(a && b && a.unit === b.unit);
                                  return (
                                    <tr key={name}>
                                      <td className="font-medium text-ink">{name}</td>
                                      <td className="tabular-nums text-ink-secondary">
                                        {a ? `${a.value} ${a.unit}` : 'Không có dữ liệu'}
                                      </td>
                                      <td className="font-semibold tabular-nums text-ink">
                                        {b ? `${b.value} ${b.unit}` : 'Không có dữ liệu'}
                                      </td>
                                      <td>
                                        <span
                                          className="doc-pill"
                                          data-tone={comparable ? 'ARRIVED' : 'MUTED'}
                                        >
                                          {comparable
                                            ? `Cùng đơn vị (${a!.unit})`
                                            : 'Chưa thể đối chiếu trực tiếp'}
                                        </span>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          )}

          {record.history.map((item) => (
            <article key={item.appointmentId} className="doc-card">
              <div className="doc-card__head">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="doc-card__title">
                    {item.specialty.name} · {item.doctorName}
                  </h2>
                  <span className="doc-pill" data-tone={item.isMine ? 'ARRIVED' : 'MUTED'}>
                    {item.isMine ? 'Lượt của tôi' : 'Bác sĩ khác · chỉ xem'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[13px] font-medium text-ink-secondary tabular-nums">
                    {formatDateVN(item.date)}
                  </span>
                  {FEATURES.recordVersions && (
                    <button
                      type="button"
                      className="doc-btn text-[12.5px]"
                      onClick={() => setVersionApptId(item.appointmentId)}
                    >
                      <History size={14} aria-hidden="true" />
                      Phiên bản
                    </button>
                  )}
                  {item.isMine && (
                    <Link
                      to={`/bac-si/nhap-ket-qua/${item.appointmentId}`}
                      className="doc-btn doc-btn--soft text-[12.5px]"
                    >
                      Hiệu chỉnh
                    </Link>
                  )}
                </div>
              </div>
              <div className="doc-card__body grid gap-4">
                <p className="m-0 text-[14px] leading-relaxed text-ink">{item.resultText}</p>
                <LabMarkersReadonly raw={item.labResults} />
                {item.followUpDate && (
                  <div className="flex items-center gap-2 text-[13px] font-semibold text-brand-ink">
                    <CalendarClock size={15} aria-hidden="true" />
                    Hẹn tái khám ngày {formatDateVN(item.followUpDate)}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {tab === 'PRESCRIPTIONS' && (
        <div className="grid gap-4">
          {record.prescriptions.map((group) => (
            <article key={group.appointmentId} className="doc-card">
              <div className="doc-card__head">
                <h2 className="doc-card__title">{group.doctorName}</h2>
                <span className="text-[13px] text-ink-secondary tabular-nums">
                  {formatDateVN(group.date)}
                </span>
              </div>
              <div className="doc-table-wrap">
                <table className="doc-table">
                  <thead>
                    <tr>
                      <th>Tên thuốc</th>
                      <th>Liều dùng</th>
                      <th>Hướng dẫn sử dụng</th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.items.map((med, idx) => (
                      <tr key={idx}>
                        <td className="font-semibold text-ink">{med.name}</td>
                        <td className="text-ink-secondary">{med.dosage}</td>
                        <td className="text-ink-secondary">{med.instructions}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>
          ))}
        </div>
      )}

      {tab === 'IMAGES' && (
        <div className="doc-card">
          <div className="doc-card__body">
            {record.images.length === 0 ? (
              <p className="m-0 text-[14px] text-ink-secondary">
                Chưa có hình ảnh cận lâm sàng nào cho người bệnh này.
              </p>
            ) : (
              <div className="doc-img-grid">
                {record.images.map((img) => (
                  <button
                    key={img.id}
                    type="button"
                    className="doc-img-card cursor-pointer text-left"
                    onClick={() => setLightboxImage({ url: img.url, name: img.name })}
                  >
                    <img src={img.url} alt={img.name} />
                    <div className="doc-img-card__foot">
                      <span className="truncate font-semibold text-ink">{img.name}</span>
                      <span className="text-[11px] text-ink-muted tabular-nums">
                        {formatDateVN(img.date)}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {versionApptId !== null && (
        <MedicalRecordVersionModal
          open
          onClose={() => setVersionApptId(null)}
          appointmentId={versionApptId}
          viewerRole="DOCTOR"
          onCreateRevision={(apptId) => navigate(`/bac-si/nhap-ket-qua/${apptId}`)}
        />
      )}

      <Modal
        open={Boolean(lightboxImage)}
        onClose={() => setLightboxImage(null)}
        title={lightboxImage?.name ?? 'Ảnh kết quả'}
      >
        {lightboxImage && (
          <img
            src={lightboxImage.url}
            alt={lightboxImage.name}
            className="max-h-[75vh] w-full rounded-lg object-contain"
          />
        )}
      </Modal>
    </div>
  );
}

/* ============================================================================
   D5b · Đơn thuốc đã kê (/bac-si/don-thuoc)
   ============================================================================ */
export function DoctorPrescriptionsPage() {
  const [search, setSearch] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const [filter, setFilter] = useState<DoctorPrescriptionsFilter>('ALL');
  const [selectedApptId, setSelectedApptId] = useState<number | null>(null);

  const query = useQuery({
    queryKey: ['doctor', 'prescriptions', submittedSearch, filter],
    queryFn: ({ signal }) =>
      api.get<DoctorPrescriptionsResponse>(
        '/api/doctor/prescriptions?' + new URLSearchParams({ q: submittedSearch, filter }),
        { signal },
      ),
  });

  const items = query.data?.items ?? [];
  const selected = items.find((i) => i.appointmentId === selectedApptId) ?? items[0];

  return (
    <div className="doc-page">
      <div className="doc-head">
        <div>
          <h1 className="doc-head__title">Đơn thuốc đã kê</h1>
          <p className="doc-head__sub">
            Tra cứu các đơn thuốc bạn đã phát hành kèm cảnh báo tiền sử dị ứng của người bệnh.
          </p>
        </div>
      </div>

      <div className="doc-toolbar">
        <form
          className="doc-toolbar__group"
          onSubmit={(e) => {
            e.preventDefault();
            setSubmittedSearch(search.trim());
          }}
        >
          <div className="doc-search-wrap">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              className="doc-input min-w-[290px]"
              placeholder="Tìm tên thuốc, bệnh nhân hoặc mã BN…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button type="submit" className="doc-btn doc-btn--soft">
            Tìm đơn thuốc
          </button>
          {submittedSearch && (
            <button
              type="button"
              className="doc-btn"
              onClick={() => {
                setSearch('');
                setSubmittedSearch('');
              }}
            >
              Xóa
            </button>
          )}
        </form>

        <div className="doc-tabs" role="group" aria-label="Lọc đơn thuốc">
          <button type="button" aria-pressed={filter === 'ALL'} onClick={() => setFilter('ALL')}>
            Tất cả ({query.data?.counts.all ?? 0})
          </button>
          <button
            type="button"
            aria-pressed={filter === 'ALLERGY'}
            onClick={() => setFilter('ALLERGY')}
          >
            Bệnh nhân có dị ứng ({query.data?.counts.allergy ?? 0})
          </button>
        </div>
      </div>

      {!query.data ? (
        <BookingMessage
          loading={query.isPending}
          error={query.error}
          onRetry={() => void query.refetch()}
        />
      ) : items.length === 0 ? (
        <div className="doc-card">
          <div className="doc-card__body text-center py-8">
            <p className="m-0 text-ink-secondary">Không có đơn thuốc nào phù hợp.</p>
          </div>
        </div>
      ) : (
        <div className="doc-split">
          <div className="doc-card">
            <div className="doc-card__head">
              <h2 className="doc-card__title">Danh sách đơn thuốc ({items.length})</h2>
            </div>
            <div className="doc-table-wrap">
              <table className="doc-table">
                <thead>
                  <tr>
                    <th>Mã BN</th>
                    <th>Người bệnh</th>
                    <th>Ngày kê</th>
                    <th>Số thuốc</th>
                    <th>Dị ứng</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr
                      key={item.appointmentId}
                      className="doc-row-btn"
                      data-selected={item.appointmentId === selected?.appointmentId}
                      onClick={() => setSelectedApptId(item.appointmentId)}
                    >
                      <td className="font-semibold text-brand-ink tabular-nums whitespace-nowrap">
                        {item.patient.patientCode}
                      </td>
                      <td>
                        <div className="font-semibold text-ink">{item.patient.fullName}</div>
                        <div className="text-[12px] text-ink-secondary line-clamp-1">
                          {item.summary}
                        </div>
                      </td>
                      <td className="text-ink-secondary tabular-nums whitespace-nowrap">
                        {formatDateVN(item.date)}
                      </td>
                      <td className="font-semibold text-brand-ink tabular-nums whitespace-nowrap">
                        {item.medications.length} loại
                      </td>
                      <td>
                        {item.patient.allergyStatus === 'NONE' ? (
                          <span className="doc-allergy-quiet">Không dị ứng</span>
                        ) : (
                          <span className="doc-pill" data-tone={item.patient.allergyStatus}>
                            {ALLERGY_STATUS_LABELS[item.patient.allergyStatus]}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {selected && (
            <aside className="doc-sticky-panel" aria-label="Chi tiết đơn thuốc">
              <div className="doc-card doc-detail-card">
                <div className="doc-detail-section">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="doc-card__title">{selected.patient.fullName}</h2>
                      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-[12.5px] text-ink-secondary tabular-nums">
                        <span>
                          Mã BN:{' '}
                          <strong className="text-ink">{selected.patient.patientCode}</strong>
                        </span>
                        <span>
                          Ngày kê:{' '}
                          <strong className="text-ink">{formatDateVN(selected.date)}</strong>
                        </span>
                      </div>
                    </div>
                    <Link
                      to={`/bac-si/benh-nhan/${selected.patient.id}`}
                      className="doc-btn doc-btn--soft shrink-0"
                    >
                      Mở hồ sơ
                    </Link>
                  </div>
                  <div className="mt-3">
                    <AllergyAlert
                      status={selected.patient.allergyStatus}
                      note={selected.patient.allergyNote}
                      compact
                    />
                  </div>
                </div>

                <div className="doc-detail-section text-[13.5px]">
                  <span className="block text-[12px] font-medium text-ink-muted">Chẩn đoán</span>
                  <p className="mt-1 mb-0 text-ink leading-relaxed">{selected.summary}</p>
                </div>

                <div className="doc-table-wrap">
                  <table className="doc-table doc-table--compact">
                    <thead>
                      <tr>
                        <th>Thuốc</th>
                        <th>Liều lượng</th>
                        <th>Thời gian</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selected.medications.map((med, i) => {
                        const { dose, duration } = splitDosage(med.dosage);
                        return (
                          <tr key={i}>
                            <td>
                              <div className="font-semibold text-ink">{med.name}</div>
                              {med.instructions && (
                                <div className="mt-0.5 text-[12px] text-ink-secondary">
                                  {med.instructions}
                                </div>
                              )}
                            </td>
                            <td className="font-medium text-ink whitespace-nowrap">{dose}</td>
                            <td className="text-ink-secondary whitespace-nowrap">{duration}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </aside>
          )}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   D5c · Kết quả cận lâm sàng (/bac-si/can-lam-sang)
   ============================================================================ */
export function DoctorLabResultsPage() {
  const [filter, setFilter] = useState<DoctorLabResultsFilter>('ALL');
  const [selectedApptId, setSelectedApptId] = useState<number | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{ url: string; name: string } | null>(null);

  const query = useQuery({
    queryKey: ['doctor', 'lab-results', filter],
    queryFn: ({ signal }) =>
      api.get<DoctorLabResultsResponse>(
        '/api/doctor/lab-results?' + new URLSearchParams({ filter }),
        { signal },
      ),
  });

  const items = query.data?.items ?? [];
  const selected = items.find((i) => i.appointmentId === selectedApptId) ?? items[0];

  return (
    <div className="doc-page">
      <div className="doc-head">
        <div>
          <h1 className="doc-head__title">Kết quả cận lâm sàng</h1>
          <p className="doc-head__sub">
            Tổng hợp chỉ số xét nghiệm, hình ảnh siêu âm/nội soi đã nhập và lịch hẹn tái khám.
          </p>
        </div>
      </div>

      <div className="doc-toolbar">
        <div className="doc-tabs" role="group" aria-label="Lọc kết quả cận lâm sàng">
          <button type="button" aria-pressed={filter === 'ALL'} onClick={() => setFilter('ALL')}>
            Tất cả ({query.data?.counts.all ?? 0})
          </button>
          <button
            type="button"
            aria-pressed={filter === 'HAS_IMAGES'}
            onClick={() => setFilter('HAS_IMAGES')}
          >
            Có ảnh đính kèm ({query.data?.counts.hasImages ?? 0})
          </button>
          <button
            type="button"
            aria-pressed={filter === 'FOLLOW_UP'}
            onClick={() => setFilter('FOLLOW_UP')}
          >
            Hẹn tái khám ({query.data?.counts.followUp ?? 0})
          </button>
        </div>
      </div>

      {!query.data ? (
        <BookingMessage
          loading={query.isPending}
          error={query.error}
          onRetry={() => void query.refetch()}
        />
      ) : items.length === 0 ? (
        <div className="doc-card">
          <div className="doc-card__body text-center py-8">
            <p className="m-0 text-ink-secondary">Chưa có kết quả cận lâm sàng phù hợp.</p>
          </div>
        </div>
      ) : (
        <div className="doc-split doc-split--lab">
          <div className="doc-card">
            <div className="doc-card__head">
              <h2 className="doc-card__title">Phiếu cận lâm sàng ({items.length})</h2>
            </div>
            <div className="doc-table-wrap">
              <table className="doc-table doc-table--compact">
                <thead>
                  <tr>
                    <th>Mã BN</th>
                    <th>Người bệnh</th>
                    <th>Ngày nhập</th>
                    <th>Ảnh</th>
                    <th>Tái khám</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr
                      key={item.appointmentId}
                      className="doc-row-btn"
                      data-selected={item.appointmentId === selected?.appointmentId}
                      onClick={() => setSelectedApptId(item.appointmentId)}
                    >
                      <td className="font-semibold text-brand-ink tabular-nums whitespace-nowrap">
                        {item.patient.patientCode}
                      </td>
                      <td className="font-semibold text-ink whitespace-nowrap">
                        {item.patient.fullName}
                      </td>
                      <td className="text-ink-secondary tabular-nums whitespace-nowrap">
                        {formatShortDateVN(item.date)}
                      </td>
                      <td className="tabular-nums whitespace-nowrap text-ink-secondary">
                        {item.images.length > 0 ? `${item.images.length} ảnh` : 'Không có'}
                      </td>
                      <td className="tabular-nums whitespace-nowrap">
                        {item.followUpDate ? (
                          <span className="font-medium text-brand-ink">
                            {formatShortDateVN(item.followUpDate)}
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
          </div>

          {selected && (
            <aside className="doc-sticky-panel" aria-label="Chi tiết kết quả cận lâm sàng">
              <div className="doc-card doc-detail-card">
                <div className="doc-detail-section flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="doc-card__title">{selected.patient.fullName}</h2>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-[12.5px] text-ink-secondary tabular-nums">
                      <span>
                        Mã BN: <strong className="text-ink">{selected.patient.patientCode}</strong>
                      </span>
                      <span>
                        Ngày nhập:{' '}
                        <strong className="text-ink">{formatDateVN(selected.date)}</strong>
                      </span>
                    </div>
                  </div>
                  <Link
                    to={`/bac-si/benh-nhan/${selected.patient.id}`}
                    className="doc-btn doc-btn--soft shrink-0"
                  >
                    Mở hồ sơ
                  </Link>
                </div>

                <div className="doc-detail-section grid gap-4">
                  <LabMarkersReadonly raw={selected.labResults} compact />

                  {selected.images.length > 0 && (
                    <div>
                      <span className="mb-2 block text-[12.5px] font-semibold text-ink">
                        Hình ảnh đính kèm ({selected.images.length})
                      </span>
                      <div className="doc-img-grid">
                        {selected.images.map((img) => (
                          <button
                            key={img.id}
                            type="button"
                            className="doc-img-card cursor-pointer text-left"
                            onClick={() => setLightboxImage({ url: img.url, name: img.name })}
                          >
                            <img src={img.url} alt={img.name} />
                            <div className="doc-img-card__foot">
                              <span className="truncate font-medium text-ink">{img.name}</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {selected.followUpDate && (
                    <div className="flex items-center gap-2 border-t border-[#ebf2f4] pt-3 text-[13px] font-medium text-brand-ink">
                      <ClipboardList size={15} aria-hidden="true" />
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
        open={Boolean(lightboxImage)}
        onClose={() => setLightboxImage(null)}
        title={lightboxImage?.name ?? 'Ảnh cận lâm sàng'}
      >
        {lightboxImage && (
          <img
            src={lightboxImage.url}
            alt={lightboxImage.name}
            className="max-h-[75vh] w-full rounded-lg object-contain"
          />
        )}
      </Modal>
    </div>
  );
}

/* ============================================================================
   MR07 · MR08 · Yêu cầu hiệu chỉnh bệnh án (/bac-si/hieu-chinh)
   ============================================================================ */
export function DoctorAmendmentsPage() {
  const client = useQueryClient();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [statusFilter, setStatusFilter] = useState<'ALL' | AmendmentRequestStatus>('ALL');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [reviewerNote, setReviewerNote] = useState('');
  const [noteError, setNoteError] = useState('');
  const [versionModalApptId, setVersionModalApptId] = useState<number | null>(null);

  const query = useQuery({
    queryKey: ['doctor', 'amendments', statusFilter],
    queryFn: ({ signal }) =>
      api.get<DoctorAmendmentsResponse>(
        '/api/doctor/amendments' + (statusFilter !== 'ALL' ? `?status=${statusFilter}` : ''),
        { signal },
      ),
  });

  const items = query.data?.items ?? [];
  const selected = items.find((i) => i.id === selectedId) ?? items[0];
  const [previousSelectionId, setPreviousSelectionId] = useState(selected?.id);
  if (previousSelectionId !== selected?.id) {
    setPreviousSelectionId(selected?.id);
    setReviewerNote('');
    setNoteError('');
  }

  const reviewMutation = useMutation({
    mutationFn: (payload: {
      id: number;
      decision: 'APPROVED' | 'REJECTED';
      reviewerNote: string;
    }) =>
      api.post<AmendmentRequestItem>(`/api/doctor/amendments/${payload.id}/review`, {
        decision: payload.decision,
        reviewerNote: payload.reviewerNote,
      }),
    onSuccess: (updated, vars) => {
      void client.invalidateQueries({ queryKey: ['doctor', 'amendments'] });
      void client.invalidateQueries({ queryKey: ['patient-amendments'] });
      if (vars.decision === 'APPROVED') {
        showToast({
          tone: 'success',
          title: `Đã chấp nhận ${updated.requestCode}`,
          description: 'Chuyển sang màn hiệu chỉnh để tạo và công bố phiên bản mới.',
        });
        navigate(
          `/bac-si/nhap-ket-qua/${updated.appointmentId}?requestCode=${updated.requestCode}`,
        );
      } else {
        showToast({
          tone: 'info',
          title: `Đã từ chối ${updated.requestCode}`,
          description: 'Lý do phản hồi đã được gửi về hồ sơ người bệnh.',
        });
      }
    },
    onError: (err) => {
      showToast({
        tone: 'danger',
        title: 'Chưa thể xử lý yêu cầu',
        description:
          err instanceof Error ? err.message : 'Vui lòng nhập lý do từ chối hoặc thử lại.',
      });
    },
  });

  return (
    <div className="doc-page">
      <div className="doc-head">
        <div>
          <h1 className="doc-head__title">Yêu cầu hiệu chỉnh bệnh án</h1>
          <p className="doc-head__sub">
            Tiếp nhận phản hồi từ người bệnh, đối chiếu phiên bản đã công bố và phát hành bản hiệu
            chỉnh mới khi cần.
          </p>
        </div>
      </div>

      <div className="doc-toolbar">
        <div className="doc-tabs" role="group" aria-label="Lọc trạng thái yêu cầu hiệu chỉnh">
          {(
            [
              ['ALL', `Tất cả (${query.data?.counts.all ?? 0})`],
              ['PENDING', `Chờ xử lý (${query.data?.counts.pending ?? 0})`],
              ['APPROVED', `Đã chấp nhận (${query.data?.counts.approved ?? 0})`],
              ['REJECTED', `Đã từ chối (${query.data?.counts.rejected ?? 0})`],
            ] as ['ALL' | AmendmentRequestStatus, string][]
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
      ) : items.length === 0 ? (
        <div className="doc-card">
          <div className="doc-card__body py-10 text-center text-ink-secondary">
            Không có yêu cầu hiệu chỉnh nào trong mục này.
          </div>
        </div>
      ) : (
        <div className="doc-split">
          <div className="doc-card">
            <div className="doc-card__head">
              <h2 className="doc-card__title">Danh sách yêu cầu ({items.length})</h2>
            </div>
            <div className="doc-table-wrap">
              <table className="doc-table">
                <thead>
                  <tr>
                    <th>Mã yêu cầu</th>
                    <th>Người bệnh</th>
                    <th>Hồ sơ &amp; mục cần sửa</th>
                    <th>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr
                      key={item.id}
                      className="doc-row-btn"
                      data-selected={item.id === selected?.id}
                      onClick={() => setSelectedId(item.id)}
                    >
                      <td>
                        <div className="font-semibold text-brand-ink tabular-nums">
                          {item.requestCode}
                        </div>
                        <div className="text-[11.5px] text-ink-muted tabular-nums">
                          {formatIssuedDate(item.createdAt)}
                        </div>
                      </td>
                      <td>
                        <div className="font-semibold text-ink">{item.patientName}</div>
                        <div className="text-[12px] text-ink-muted tabular-nums">
                          {item.patientCode}
                        </div>
                      </td>
                      <td>
                        <div className="font-medium text-ink tabular-nums">
                          {item.recordCode} (Bản v{item.targetVersionNumber})
                        </div>
                        <div className="text-[12px] text-ink-secondary">
                          {AMENDMENT_CATEGORY_LABELS[item.category]}
                        </div>
                      </td>
                      <td>
                        <span
                          className="doc-pill"
                          data-tone={
                            item.status === 'APPROVED'
                              ? 'COMPLETED'
                              : item.status === 'REJECTED'
                                ? 'HAS'
                                : 'NO_SHOW'
                          }
                        >
                          {AMENDMENT_STATUS_LABELS[item.status]}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {selected && (
            <aside className="doc-sticky-panel" aria-label="Chi tiết yêu cầu hiệu chỉnh">
              <div className="doc-card doc-detail-card">
                <div className="doc-detail-section">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="doc-card__title">{selected.patientName}</h2>
                      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-[12.5px] text-ink-secondary tabular-nums">
                        <span>
                          Mã YC: <strong className="text-brand-ink">{selected.requestCode}</strong>
                        </span>
                        <span>
                          Hồ sơ:{' '}
                          <strong className="text-ink">
                            {selected.recordCode} (v{selected.targetVersionNumber})
                          </strong>
                        </span>
                        <span>
                          Khám ngày:{' '}
                          <strong className="text-ink">{formatDateVN(selected.visitDate)}</strong>
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="doc-btn doc-btn--soft shrink-0"
                      onClick={() => setVersionModalApptId(selected.appointmentId)}
                    >
                      <History size={15} aria-hidden="true" />
                      So sánh bản
                    </button>
                  </div>
                </div>

                <div className="doc-detail-section text-[13.5px]">
                  <span className="block text-[12px] font-medium text-ink-muted">
                    Mục cần xem xét: {AMENDMENT_CATEGORY_LABELS[selected.category]}
                  </span>
                  <p className="mt-1.5 mb-0 font-medium leading-relaxed text-ink">
                    {selected.requestedContent}
                  </p>
                  <p className="mt-2 mb-0 text-[12.5px] text-ink-secondary">
                    Lý do của người bệnh: {selected.reason}
                  </p>
                </div>

                <div className="doc-detail-section grid gap-3 text-[13.5px]">
                  {selected.status === 'PENDING' ? (
                    <>
                      <label className="grid gap-1.5 text-[13px] font-semibold text-ink">
                        Ghi chú xử lý / lý do phản hồi
                        <textarea
                          rows={3}
                          aria-invalid={Boolean(noteError)}
                          className={
                            noteError
                              ? 'doc-textarea border-danger-text focus:border-danger-text'
                              : 'doc-textarea'
                          }
                          placeholder="Nhập lý do chấp nhận hoặc lý do từ chối (bắt buộc khi từ chối)..."
                          value={reviewerNote}
                          onChange={(e) => {
                            setReviewerNote(e.target.value);
                            if (noteError && e.target.value.trim()) setNoteError('');
                          }}
                        />
                        {noteError && (
                          <span role="alert" className="text-[12px] font-medium text-danger-text">
                            {noteError}
                          </span>
                        )}
                      </label>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          className="doc-btn doc-btn--primary flex-1 whitespace-nowrap"
                          disabled={reviewMutation.isPending}
                          onClick={() => {
                            setNoteError('');
                            reviewMutation.mutate({
                              id: selected.id,
                              decision: 'APPROVED',
                              reviewerNote,
                            });
                          }}
                        >
                          <CheckCircle2 size={15} aria-hidden="true" />
                          Chấp nhận &amp; sửa bệnh án
                        </button>
                        <button
                          type="button"
                          className="doc-btn doc-btn--danger-outline whitespace-nowrap"
                          disabled={reviewMutation.isPending}
                          onClick={() => {
                            if (!reviewerNote.trim()) {
                              setNoteError(
                                'Vui lòng nhập lý do từ chối để gửi phản hồi cho người bệnh.',
                              );
                              showToast({
                                tone: 'warning',
                                title: 'Thiếu lý do từ chối',
                                description:
                                  'Vui lòng nhập lý do từ chối để người bệnh nắm rõ thông tin.',
                              });
                              return;
                            }
                            setNoteError('');
                            reviewMutation.mutate({
                              id: selected.id,
                              decision: 'REJECTED',
                              reviewerNote,
                            });
                          }}
                        >
                          <XCircle size={15} aria-hidden="true" />
                          Từ chối yêu cầu
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="grid gap-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className="doc-pill"
                          data-tone={selected.status === 'APPROVED' ? 'COMPLETED' : 'HAS'}
                        >
                          {AMENDMENT_STATUS_LABELS[selected.status]}
                        </span>
                        {selected.reviewedAt && (
                          <span className="text-[12px] text-ink-muted tabular-nums">
                            {formatIssuedDate(selected.reviewedAt)}
                          </span>
                        )}
                      </div>
                      {selected.reviewerNote && (
                        <p className="m-0 text-ink-secondary">{selected.reviewerNote}</p>
                      )}
                      {selected.status === 'APPROVED' && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {selected.publishedVersionNumber ? (
                            <button
                              type="button"
                              className="doc-btn doc-btn--soft"
                              onClick={() => setVersionModalApptId(selected.appointmentId)}
                            >
                              <GitCompareArrows size={15} aria-hidden="true" />
                              Đã công bố v{selected.publishedVersionNumber} — So sánh bản
                            </button>
                          ) : (
                            <Link
                              to={`/bac-si/nhap-ket-qua/${selected.appointmentId}?requestCode=${selected.requestCode}`}
                              className="doc-btn doc-btn--primary"
                            >
                              <FilePenLine size={15} aria-hidden="true" />
                              Soạn &amp; công bố bản hiệu chỉnh
                            </Link>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex justify-end pt-1 border-t border-[#ebf2f4]">
                    <Link
                      to={`/bac-si/benh-nhan/${selected.patientId}`}
                      className="doc-link text-[13px]"
                    >
                      Mở hồ sơ bệnh nhân <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            </aside>
          )}
        </div>
      )}

      {versionModalApptId !== null && (
        <MedicalRecordVersionModal
          open
          onClose={() => setVersionModalApptId(null)}
          appointmentId={versionModalApptId}
          viewerRole="DOCTOR"
          onCreateRevision={(apptId) => navigate(`/bac-si/nhap-ket-qua/${apptId}`)}
        />
      )}
    </div>
  );
}
