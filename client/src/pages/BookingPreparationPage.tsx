import { useQuery } from '@tanstack/react-query';
import { Check, Plus, Trash2, Upload, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { USE_MOCKS } from '../api/mocks';
import type { Appointment } from '../api/types';
import { useToast } from '../components';
import { BookingSelect } from '../components/BookingSelect';
import { endpoint, ticketPath } from '../lib/bookingJourney';
import { formatDateVN, formatTimeSlot } from '../lib/time';
import { BookingBack, BookingFrame, BookingMessage } from './BookingFrame';

type PrepStepKey =
  | 'emergency'
  | 'condition'
  | 'history'
  | 'allergy'
  | 'medications'
  | 'documents';

interface AllergyRow {
  type: string;
  agent: string;
  reaction: string;
  note: string;
}

interface MedRow {
  name: string;
  dose: string;
  usage: string;
  duration: string;
  note: string;
}

interface DocAttachment {
  name: string;
  type: string;
  url?: string;
}

interface PrepFormData {
  emergencyName: string;
  emergencyRelation: string;
  emergencyPhone: string;
  reason: string;
  symptom: string;
  onset: string;
  severity: string;
  extraNotes: string;
  diagnosedHistory: string;
  surgeryHistory: string;
  familyHistory: string;
  noKnownHistory: boolean;
  allergyStatus: 'none' | 'has' | 'unknown';
  allergies: AllergyRow[];
  medStatus: 'none' | 'using' | 'unknown';
  medications: MedRow[];
  medFiles: string[];
  docType: string;
  docFiles: DocAttachment[];
  docNotes: string;
  completedSteps: PrepStepKey[];
}

const DEFAULT_PREP_DATA: PrepFormData = {
  emergencyName: '',
  emergencyRelation: '',
  emergencyPhone: '',
  reason: '',
  symptom: '',
  onset: 'Chưa rõ',
  severity: 'Chưa rõ',
  extraNotes: '',
  diagnosedHistory: '',
  surgeryHistory: '',
  familyHistory: '',
  noKnownHistory: false,
  allergyStatus: 'has',
  allergies: [{ type: 'Thuốc kháng sinh', agent: '', reaction: 'Trung bình', note: '' }],
  medStatus: 'using',
  medications: [{ name: '', dose: '', usage: '2 lần/ngày', duration: '', note: '' }],
  medFiles: [],
  docType: 'Đơn thuốc cũ',
  docFiles: [],
  docNotes: '',
  completedSteps: [],
};

const PREP_STEPS: { key: PrepStepKey; label: string }[] = [
  { key: 'emergency', label: 'Liên hệ khẩn cấp' },
  { key: 'condition', label: 'Tình trạng hiện tại' },
  { key: 'history', label: 'Tiền sử bệnh' },
  { key: 'allergy', label: 'Dị ứng' },
  { key: 'medications', label: 'Thuốc đang sử dụng' },
  { key: 'documents', label: 'Tài liệu y tế' },
];

const PREP_ALLERGY_CARDS = [
  ['unknown', 'Chưa rõ / Cần kiểm tra', 'Chưa nhớ rõ tiền sử dị ứng với thuốc hay thực phẩm'],
  ['none', 'Không có dị ứng', 'Chưa ghi nhận dị ứng với thuốc hoặc tác nhân nào'],
  ['has', 'Có tiền sử dị ứng', 'Cảnh báo bác sĩ sàng lọc trước khi kê đơn hoặc thủ thuật'],
] as const;

const COMMON_ALLERGEN_CHIPS = [
  { label: 'Penicillin / Kháng sinh', type: 'Thuốc kháng sinh' },
  { label: 'NSAID / Aspirin', type: 'Thuốc giảm đau / Kháng viêm' },
  { label: 'Thuốc cản quang / Gây tê', type: 'Thuốc gây tê / Cản quang' },
  { label: 'Hải sản / Thực phẩm', type: 'Thực phẩm' },
  { label: 'Phấn hoa / Thời tiết', type: 'Thời tiết / Môi trường' },
] as const;

const PREP_MED_CARDS = [
  ['none', 'Không sử dụng thuốc', 'Hiện không dùng thuốc kê đơn hay thực phẩm bổ sung'],
  ['using', 'Đang sử dụng thuốc', 'Ghi chú tên thuốc hoặc đính kèm ảnh đơn thuốc cũ'],
  ['unknown', 'Không nhớ rõ', 'Sẽ trao đổi trực tiếp hoặc mang theo vỏ thuốc khi khám'],
] as const;

export function BookingPreparationPage() {
  const id = Number(useParams().id);
  if (USE_MOCKS) return <PreviewPreparationForm key={id} id={id} />;

  return (
    <BookingFrame title="Chuẩn bị trước buổi khám">
      <div className="booking-panel booking-stack">
        <p>Vui lòng mang theo thông tin và giấy tờ cần thiết khi đến khám.</p>
        <BookingBack to="/lich-hen">Về lịch hẹn</BookingBack>
      </div>
    </BookingFrame>
  );
}

function PreviewPreparationForm({ id }: { id: number }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [activeIndex, setActiveIndex] = useState(0);
  const storageKey = `serelle-prep-${id}`;

  const [form, setForm] = useState<PrepFormData>(() => {
    try {
      const raw = localStorage.getItem(`serelle-prep-${id}`);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PrepFormData> & {
          medFileName?: string;
          docFileName?: string;
        };
        const medFiles = Array.isArray(parsed.medFiles)
          ? parsed.medFiles
          : parsed.medFileName
            ? [parsed.medFileName]
            : [];
        const docFiles = Array.isArray(parsed.docFiles)
          ? parsed.docFiles
          : parsed.docFileName
            ? [{ name: parsed.docFileName, type: parsed.docType || DEFAULT_PREP_DATA.docType }]
            : [];
        return { ...DEFAULT_PREP_DATA, ...parsed, medFiles, docFiles };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_PREP_DATA;
  });

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(form));
    } catch {
      // ignore storage errors
    }
  }, [storageKey, form]);

  const validId = Number.isSafeInteger(id) && id > 0;
  const visit = useQuery({
    queryKey: ['appointments', id],
    queryFn: () => api.get<Appointment>(endpoint(id)),
    enabled: validId,
    retry: false,
  });
  const item = visit.data;
  const activeStep = PREP_STEPS[activeIndex] ?? PREP_STEPS[0];
  const completedCount = form.completedSteps.length;

  function saveDraft() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(form));
    } catch {
      // ignore
    }
    showToast({ tone: 'success', title: 'Đã lưu nháp thông tin chuẩn bị.' });
  }

  function saveAndContinue() {
    const nextCompleted = form.completedSteps.includes(activeStep.key)
      ? form.completedSteps
      : [...form.completedSteps, activeStep.key];
    setForm((prev) => ({ ...prev, completedSteps: nextCompleted }));
    if (activeIndex < PREP_STEPS.length - 1) {
      setActiveIndex(activeIndex + 1);
    } else {
      showToast({
        tone: 'success',
        title: 'Đã hoàn tất khai báo chuẩn bị trước buổi khám.',
      });
      navigate(`${ticketPath(id)}?view=detail`);
    }
  }

  function toggleQuickAllergen(chipLabel: string, chipType: string) {
    const existingIdx = form.allergies.findIndex(
      (r) => r.agent.trim().toLowerCase() === chipLabel.toLowerCase(),
    );
    if (existingIdx >= 0) {
      const filtered = form.allergies.filter((_, i) => i !== existingIdx);
      setForm({
        ...form,
        allergies: filtered.length
          ? filtered
          : [{ type: 'Thuốc kháng sinh', agent: '', reaction: 'Trung bình', note: '' }],
      });
      return;
    }
    const emptyIdx = form.allergies.findIndex((r) => !r.agent.trim());
    if (emptyIdx >= 0) {
      const next = [...form.allergies];
      next[emptyIdx] = { ...next[emptyIdx], type: chipType, agent: chipLabel };
      setForm({ ...form, allergies: next });
    } else {
      setForm({
        ...form,
        allergies: [
          ...form.allergies,
          { type: chipType, agent: chipLabel, reaction: 'Trung bình', note: '' },
        ],
      });
    }
  }

  return (
    <BookingFrame
      title="Chuẩn bị trước buổi khám"
      subtitle="Bản xem thử với dữ liệu minh họa. Thông tin chỉ lưu trên trình duyệt."
    >
      {!validId || visit.isError ? (
        <div className="booking-stack">
          <BookingMessage error={visit.error} onRetry={() => void visit.refetch()} />
          <div>
            <BookingBack to="/lich-hen">Về lịch hẹn</BookingBack>
          </div>
        </div>
      ) : !item ? (
        <BookingMessage loading />
      ) : item.status !== 'PAID' ? (
        <div className="booking-panel booking-stack">
          <p>Mục chuẩn bị dành cho lịch hẹn đã xác nhận thanh toán.</p>
          <div>
            <BookingBack to="/lich-hen">Về lịch hẹn</BookingBack>
          </div>
        </div>
      ) : (
        <div className="booking-stack">
          <div className="booking-prep-visit">
            <div>
              <strong>Chuyên khoa {item.specialty.name}</strong>
              <p>
                {item.doctor.title} {item.doctor.fullName} · {formatDateVN(item.date)} ·{' '}
                {formatTimeSlot(item.timeSlot)}
              </p>
            </div>
            <Link className="booking-prep-visit__code" to={`${ticketPath(id)}?view=detail`}>
              SL-{String(id).padStart(5, '0')}
            </Link>
          </div>

          <div className="booking-prep-grid">
            <aside className="booking-prep-sidebar">
              <div className="booking-prep-progress">
                <div className="booking-prep-progress__head">
                  <strong>Tiến độ khai báo</strong>
                  <span>{completedCount}/6 mục</span>
                </div>
                <div className="booking-prep-progress__bar" aria-hidden="true">
                  <span style={{ width: `${(completedCount / 6) * 100}%` }} />
                </div>
              </div>

              <nav className="booking-prep-nav" aria-label="Các mục chuẩn bị trước khám">
                {PREP_STEPS.map((step, idx) => {
                  const done = form.completedSteps.includes(step.key);
                  return (
                    <button
                      key={step.key}
                      type="button"
                      aria-current={idx === activeIndex ? 'true' : undefined}
                      onClick={() => setActiveIndex(idx)}
                    >
                      <span className="booking-prep-nav__label">
                        <span className="booking-prep-nav__num" data-done={done}>
                          {done ? <Check size={13} strokeWidth={2.5} aria-hidden="true" /> : idx + 1}
                        </span>
                        <span>{step.label}</span>
                      </span>
                      <span aria-hidden="true" className="booking-prep-nav__chev">
                        ›
                      </span>
                    </button>
                  );
                })}
              </nav>
            </aside>

            <section className="booking-panel booking-prep-panel" aria-live="polite">
              {activeStep.key === 'emergency' && (
                <>
                  <h2>Thông tin liên hệ khẩn cấp</h2>
                  <p className="booking-muted mt-1">
                    Người thân phòng khám có thể liên hệ nhanh khi cần thiết.
                  </p>
                  <div className="booking-prep-fields">
                    <label className="booking-prep-wide">
                      Họ và tên
                      <input
                        type="text"
                        placeholder="Họ tên người liên hệ"
                        value={form.emergencyName}
                        onChange={(e) => setForm({ ...form, emergencyName: e.target.value })}
                      />
                    </label>
                    <div className="booking-prep-field">
                      <span className="booking-prep-field__label">Mối quan hệ</span>
                      <BookingSelect
                        ariaLabel="Mối quan hệ"
                        value={form.emergencyRelation}
                        placeholder="Chọn mối quan hệ"
                        options={[
                          { value: 'Cha / Mẹ', label: 'Cha / Mẹ' },
                          { value: 'Vợ / Chồng', label: 'Vợ / Chồng' },
                          { value: 'Anh / Chị / Em', label: 'Anh / Chị / Em' },
                          { value: 'Con cái', label: 'Con cái' },
                          { value: 'Người thân khác', label: 'Người thân khác' },
                        ]}
                        onChange={(val) => setForm({ ...form, emergencyRelation: val })}
                      />
                    </div>
                    <label>
                      Số điện thoại
                      <input
                        type="tel"
                        placeholder="Nhập số điện thoại"
                        value={form.emergencyPhone}
                        onChange={(e) => setForm({ ...form, emergencyPhone: e.target.value })}
                      />
                    </label>
                  </div>
                </>
              )}

              {activeStep.key === 'condition' && (
                <>
                  <h2>Tình trạng sức khỏe hiện tại</h2>
                  <p className="booking-muted mt-1">
                    Mô tả ngắn triệu chứng giúp bác sĩ nắm bắt trọng tâm trước buổi khám.
                  </p>
                  <div className="booking-prep-fields">
                    <label className="booking-prep-wide">
                      Lý do thăm khám
                      <textarea
                        rows={3}
                        placeholder="Mô tả lý do bạn đến khám"
                        value={form.reason}
                        onChange={(e) => setForm({ ...form, reason: e.target.value })}
                      />
                    </label>
                    <label className="booking-prep-wide">
                      Triệu chứng chính
                      <input
                        type="text"
                        placeholder="Ví dụ: đau tức vùng thượng vị, khó ngủ"
                        value={form.symptom}
                        onChange={(e) => setForm({ ...form, symptom: e.target.value })}
                      />
                    </label>
                    <div className="booking-prep-field">
                      <span className="booking-prep-field__label">Thời gian xuất hiện</span>
                      <BookingSelect
                        ariaLabel="Thời gian xuất hiện"
                        value={form.onset}
                        placeholder="Chọn thời gian"
                        options={[
                          { value: 'Chưa rõ', label: 'Chưa rõ' },
                          { value: 'Dưới 3 ngày', label: 'Dưới 3 ngày' },
                          { value: '3 – 7 ngày', label: '3 – 7 ngày' },
                          { value: '1 – 4 tuần', label: '1 – 4 tuần' },
                          { value: 'Trên 1 tháng', label: 'Trên 1 tháng' },
                        ]}
                        onChange={(val) => setForm({ ...form, onset: val })}
                      />
                    </div>
                    <div className="booking-prep-field">
                      <span className="booking-prep-field__label">
                        Mức độ khó chịu tự đánh giá
                      </span>
                      <BookingSelect
                        ariaLabel="Mức độ khó chịu tự đánh giá"
                        value={form.severity}
                        placeholder="Chọn mức độ"
                        options={[
                          { value: 'Chưa rõ', label: 'Chưa rõ' },
                          { value: 'Nhẹ', label: 'Nhẹ — Sinh hoạt bình thường' },
                          { value: 'Trung bình', label: 'Trung bình — Ảnh hưởng sinh hoạt' },
                          { value: 'Nặng', label: 'Nặng — Cần ưu tiên kiểm tra sớm' },
                        ]}
                        onChange={(val) => setForm({ ...form, severity: val })}
                      />
                    </div>
                    <label className="booking-prep-wide">
                      Câu hỏi muốn trao đổi thêm
                      <textarea
                        rows={3}
                        placeholder="Những điều bạn muốn bác sĩ giải đáp"
                        value={form.extraNotes}
                        onChange={(e) => setForm({ ...form, extraNotes: e.target.value })}
                      />
                    </label>
                  </div>
                </>
              )}

              {activeStep.key === 'history' && (
                <>
                  <h2>Tiền sử bệnh</h2>
                  <p className="booking-muted mt-1">Chỉ cung cấp những thông tin bạn nhớ rõ.</p>
                  <div className="booking-prep-fields">
                    <label className="booking-prep-wide">
                      Bệnh đã được chẩn đoán hoặc bệnh mạn tính
                      <textarea
                        rows={3}
                        placeholder="Ví dụ: Tăng huyết áp, đái tháo đường, viêm dạ dày…"
                        disabled={form.noKnownHistory}
                        value={form.diagnosedHistory}
                        onChange={(e) => setForm({ ...form, diagnosedHistory: e.target.value })}
                      />
                    </label>
                    <label className="booking-prep-wide">
                      Tiền sử phẫu thuật / nhập viện
                      <textarea
                        rows={3}
                        placeholder="Thông tin các lần phẫu thuật hoặc điều trị nội trú"
                        disabled={form.noKnownHistory}
                        value={form.surgeryHistory}
                        onChange={(e) => setForm({ ...form, surgeryHistory: e.target.value })}
                      />
                    </label>
                    <label className="booking-prep-wide">
                      Tiền sử bệnh gia đình
                      <textarea
                        rows={3}
                        placeholder="Bệnh di truyền hoặc bệnh lý thường gặp trong gia đình nếu có"
                        disabled={form.noKnownHistory}
                        value={form.familyHistory}
                        onChange={(e) => setForm({ ...form, familyHistory: e.target.value })}
                      />
                    </label>
                    <label className="booking-prep-checkcard booking-prep-wide">
                      <input
                        type="checkbox"
                        checked={form.noKnownHistory}
                        onChange={(e) => setForm({ ...form, noKnownHistory: e.target.checked })}
                      />
                      <span>Không có tiền sử bệnh lý đã biết trước đây.</span>
                    </label>
                  </div>
                </>
              )}

              {activeStep.key === 'allergy' && (
                <>
                  <h2>Tiền sử dị ứng thuốc &amp; tác nhân</h2>
                  <p className="booking-muted mt-1">
                    Thông tin được gắn nổi bật cho bác sĩ sàng lọc an toàn trước khi kê đơn.
                  </p>

                  <div className="profile-allergy-cards mt-4">
                    {PREP_ALLERGY_CARDS.map(([val, label, desc]) => (
                      <label
                        key={val}
                        className="profile-allergy-card"
                        data-selected={form.allergyStatus === val}
                        data-tone={val === 'has' ? 'danger' : 'default'}
                      >
                        <span className="profile-allergy-card__head">
                          <input
                            type="radio"
                            name="allergyStatus"
                            checked={form.allergyStatus === val}
                            onChange={() =>
                              setForm({
                                ...form,
                                allergyStatus: val,
                              })
                            }
                          />
                          <span>{label}</span>
                        </span>
                        <span className="profile-allergy-card__desc">{desc}</span>
                      </label>
                    ))}
                  </div>

                  {form.allergyStatus === 'has' && (
                    <div className="profile-allergy-intake">
                      <div className="profile-allergy-block">
                        <span className="profile-allergy-block__label">
                          Chọn nhanh tác nhân phổ biến
                        </span>
                        <div className="profile-allergy-chips">
                          {COMMON_ALLERGEN_CHIPS.map((chip) => {
                            const active = form.allergies.some(
                              (r) => r.agent.trim().toLowerCase() === chip.label.toLowerCase(),
                            );
                            return (
                              <button
                                key={chip.label}
                                type="button"
                                className="profile-allergy-chip"
                                aria-pressed={active}
                                onClick={() => toggleQuickAllergen(chip.label, chip.type)}
                              >
                                {chip.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="booking-prep-repeaters">
                        {form.allergies.map((row, idx) => (
                          <div key={idx} className="booking-prep-subbox booking-prep-subbox--allergy">
                            <div className="booking-prep-subbox__head">
                              <strong>Tác nhân dị ứng #{idx + 1}</strong>
                              {form.allergies.length > 1 && (
                                <button
                                  type="button"
                                  className="booking-prep-remove"
                                  onClick={() =>
                                    setForm({
                                      ...form,
                                      allergies: form.allergies.filter((_, i) => i !== idx),
                                    })
                                  }
                                >
                                  <Trash2 size={14} aria-hidden="true" /> Xóa
                                </button>
                              )}
                            </div>
                            <div className="booking-prep-fields">
                              <div className="booking-prep-field">
                                <span className="booking-prep-field__label">Nhóm tác nhân</span>
                                <BookingSelect
                                  ariaLabel="Nhóm tác nhân dị ứng"
                                  value={row.type}
                                  placeholder="Chọn nhóm tác nhân"
                                  options={[
                                    { value: 'Thuốc kháng sinh', label: 'Thuốc kháng sinh' },
                                    {
                                      value: 'Thuốc giảm đau / Kháng viêm',
                                      label: 'Thuốc giảm đau / Kháng viêm',
                                    },
                                    {
                                      value: 'Thuốc gây tê / Cản quang',
                                      label: 'Thuốc gây tê / Cản quang',
                                    },
                                    { value: 'Thực phẩm', label: 'Thực phẩm' },
                                    { value: 'Thời tiết / Môi trường', label: 'Thời tiết / Môi trường' },
                                    { value: 'Khác', label: 'Khác' },
                                  ]}
                                  onChange={(val) => {
                                    const next = [...form.allergies];
                                    next[idx] = { ...next[idx], type: val };
                                    setForm({ ...form, allergies: next });
                                  }}
                                />
                              </div>
                              <label>
                                Tên tác nhân cụ thể
                                <input
                                  type="text"
                                  placeholder="Ví dụ: Penicillin, hải sản có vỏ…"
                                  value={row.agent}
                                  onChange={(e) => {
                                    const next = [...form.allergies];
                                    next[idx] = { ...next[idx], agent: e.target.value };
                                    setForm({ ...form, allergies: next });
                                  }}
                                />
                              </label>
                              <div className="booking-prep-field">
                                <span className="booking-prep-field__label">Mức độ phản ứng</span>
                                <BookingSelect
                                  ariaLabel="Mức độ phản ứng dị ứng"
                                  value={row.reaction}
                                  placeholder="Chọn mức độ"
                                  options={[
                                    { value: 'Nhẹ', label: 'Nhẹ — Nổi mẩn, ngứa' },
                                    { value: 'Trung bình', label: 'Trung bình — Mề đay, sưng' },
                                    { value: 'Nặng', label: 'Nặng — Khó thở, sốc phản vệ' },
                                  ]}
                                  onChange={(val) => {
                                    const next = [...form.allergies];
                                    next[idx] = { ...next[idx], reaction: val };
                                    setForm({ ...form, allergies: next });
                                  }}
                                />
                              </div>
                              <label>
                                Biểu hiện &amp; ghi chú
                                <input
                                  type="text"
                                  placeholder="Mô tả triệu chứng gặp phải"
                                  value={row.note}
                                  onChange={(e) => {
                                    const next = [...form.allergies];
                                    next[idx] = { ...next[idx], note: e.target.value };
                                    setForm({ ...form, allergies: next });
                                  }}
                                />
                              </label>
                            </div>
                          </div>
                        ))}
                        <button
                          type="button"
                          className="booking-prep-add-btn"
                          onClick={() =>
                            setForm({
                              ...form,
                              allergies: [
                                ...form.allergies,
                                {
                                  type: 'Thuốc kháng sinh',
                                  agent: '',
                                  reaction: 'Trung bình',
                                  note: '',
                                },
                              ],
                            })
                          }
                        >
                          <Plus size={15} aria-hidden="true" /> Thêm tác nhân dị ứng
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}

              {activeStep.key === 'medications' && (
                <>
                  <h2>Thuốc đang sử dụng</h2>
                  <p className="booking-muted mt-1">
                    Ghi tên thuốc hoặc tải ảnh đơn thuốc gần nhất để bác sĩ đối chiếu tương tác.
                  </p>

                  <div className="profile-allergy-cards mt-4">
                    {PREP_MED_CARDS.map(([val, label, desc]) => (
                      <label
                        key={val}
                        className="profile-allergy-card"
                        data-selected={form.medStatus === val}
                      >
                        <span className="profile-allergy-card__head">
                          <input
                            type="radio"
                            name="medStatus"
                            checked={form.medStatus === val}
                            onChange={() => setForm({ ...form, medStatus: val })}
                          />
                          <span>{label}</span>
                        </span>
                        <span className="profile-allergy-card__desc">{desc}</span>
                      </label>
                    ))}
                  </div>

                  {form.medStatus === 'using' && (
                    <div className="booking-prep-repeaters">
                      {form.medications.map((row, idx) => (
                        <div key={idx} className="booking-prep-subbox">
                          <div className="booking-prep-subbox__head">
                            <strong>Thuốc đang dùng #{idx + 1}</strong>
                            {form.medications.length > 1 && (
                              <button
                                type="button"
                                className="booking-prep-remove"
                                onClick={() =>
                                  setForm({
                                    ...form,
                                    medications: form.medications.filter((_, i) => i !== idx),
                                  })
                                }
                              >
                                <Trash2 size={14} aria-hidden="true" /> Xóa
                              </button>
                            )}
                          </div>
                          <div className="booking-prep-fields">
                            <label>
                              Tên thuốc / hoạt chất
                              <input
                                type="text"
                                placeholder="Ví dụ: Metformin, Omeprazol…"
                                value={row.name}
                                onChange={(e) => {
                                  const next = [...form.medications];
                                  next[idx] = { ...next[idx], name: e.target.value };
                                  setForm({ ...form, medications: next });
                                }}
                              />
                            </label>
                            <label>
                              Hàm lượng
                              <input
                                type="text"
                                placeholder="Ví dụ: 500mg, 20mg"
                                value={row.dose}
                                onChange={(e) => {
                                  const next = [...form.medications];
                                  next[idx] = { ...next[idx], dose: e.target.value };
                                  setForm({ ...form, medications: next });
                                }}
                              />
                            </label>
                            <div className="booking-prep-field">
                              <span className="booking-prep-field__label">Tần suất sử dụng</span>
                              <BookingSelect
                                ariaLabel="Tần suất sử dụng thuốc"
                                value={row.usage}
                                placeholder="Chọn tần suất"
                                options={[
                                  { value: '1 lần/ngày', label: '1 lần / ngày' },
                                  { value: '2 lần/ngày', label: '2 lần / ngày' },
                                  { value: '3 lần/ngày', label: '3 lần / ngày' },
                                  {
                                    value: 'Khi có triệu chứng',
                                    label: 'Khi có triệu chứng',
                                  },
                                  { value: 'Khác', label: 'Theo hướng dẫn khác' },
                                ]}
                                onChange={(val) => {
                                  const next = [...form.medications];
                                  next[idx] = { ...next[idx], usage: val };
                                  setForm({ ...form, medications: next });
                                }}
                              />
                            </div>
                            <label>
                              Thời gian đã dùng
                              <input
                                type="text"
                                placeholder="Ví dụ: 3 tháng, 2 tuần"
                                value={row.duration}
                                onChange={(e) => {
                                  const next = [...form.medications];
                                  next[idx] = { ...next[idx], duration: e.target.value };
                                  setForm({ ...form, medications: next });
                                }}
                              />
                            </label>
                            <label className="booking-prep-wide">
                              Ghi chú thêm
                              <input
                                type="text"
                                placeholder="Thông tin bổ sung nếu có"
                                value={row.note}
                                onChange={(e) => {
                                  const next = [...form.medications];
                                  next[idx] = { ...next[idx], note: e.target.value };
                                  setForm({ ...form, medications: next });
                                }}
                              />
                            </label>
                          </div>
                        </div>
                      ))}
                      <button
                        type="button"
                        className="booking-prep-add-btn"
                        onClick={() =>
                          setForm({
                            ...form,
                            medications: [
                              ...form.medications,
                              { name: '', dose: '', usage: '2 lần/ngày', duration: '', note: '' },
                            ],
                          })
                        }
                      >
                        <Plus size={15} aria-hidden="true" /> Thêm thuốc
                      </button>
                      <label className="booking-prep-upload">
                        <span className="booking-prep-upload__title">
                          <Upload size={16} aria-hidden="true" /> Nhấn để tải ảnh đơn thuốc hoặc bao
                          bì thuốc
                        </span>
                        <small>
                          JPG, PNG hoặc PDF · Hỗ trợ chọn nhiều tệp · Dữ liệu lưu cục bộ trên trình
                          duyệt.
                        </small>
                        <input
                          type="file"
                          multiple
                          className="sr-only"
                          accept=".jpg,.jpeg,.png,.pdf"
                          onChange={(e) => {
                            const files = Array.from(e.target.files ?? []).map((f) => f.name);
                            e.currentTarget.value = '';
                            if (!files.length) return;
                            const next = [...form.medFiles];
                            for (const name of files) {
                              if (!next.includes(name)) next.push(name);
                            }
                            setForm({ ...form, medFiles: next });
                          }}
                        />
                      </label>
                      {form.medFiles.length > 0 && (
                        <div className="booking-prep-files" aria-label="Tệp đơn thuốc đã chọn">
                          {form.medFiles.map((fileName) => (
                            <span key={fileName} className="booking-prep-file-chip">
                              <span className="booking-prep-file-chip__name">{fileName}</span>
                              <button
                                type="button"
                                className="booking-prep-file-chip__remove"
                                aria-label={`Xóa tệp ${fileName}`}
                                onClick={() =>
                                  setForm({
                                    ...form,
                                    medFiles: form.medFiles.filter((item) => item !== fileName),
                                  })
                                }
                              >
                                <X size={13} aria-hidden="true" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              {activeStep.key === 'documents' && (
                <>
                  <h2>Tài liệu y tế bổ sung</h2>
                  <p className="booking-muted mt-1">
                    Đính kèm kết quả xét nghiệm, đơn thuốc cũ hoặc chẩn đoán hình ảnh để bác sĩ
                    tham khảo.
                  </p>
                  <div className="booking-prep-fields">
                    <div className="booking-prep-field booking-prep-wide">
                      <span className="booking-prep-field__label">
                        Loại tài liệu sắp tải lên
                      </span>
                      <BookingSelect
                        ariaLabel="Loại tài liệu y tế"
                        value={form.docType}
                        placeholder="Chọn loại tài liệu"
                        options={[
                          { value: 'Đơn thuốc cũ', label: 'Đơn thuốc cũ' },
                          { value: 'Kết quả xét nghiệm', label: 'Kết quả xét nghiệm' },
                          {
                            value: 'Kết quả chẩn đoán hình ảnh',
                            label: 'Kết quả chẩn đoán hình ảnh (X-quang / CT / MRI)',
                          },
                          { value: 'Giấy ra viện / Sổ khám', label: 'Giấy ra viện / Sổ khám' },
                        ]}
                        onChange={(val) => setForm({ ...form, docType: val })}
                      />
                    </div>
                    <div className="booking-prep-wide">
                      <label className="booking-prep-upload">
                        <span className="booking-prep-upload__title">
                          <Upload size={16} aria-hidden="true" /> Nhấn để chọn tệp đính kèm
                        </span>
                        <small>
                          PDF, JPG, PNG · Chọn nhiều tệp hoặc đổi loại tài liệu ở trên rồi tải thêm
                          nhiều lần.
                        </small>
                        <input
                          type="file"
                          multiple
                          className="sr-only"
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={async (e) => {
                            const selectedFiles = Array.from(e.target.files ?? []);
                            e.currentTarget.value = '';
                            if (!selectedFiles.length) return;
                            const readFilePreview = (file: File) =>
                              new Promise<DocAttachment>((resolve) => {
                                if (file.size > 2 * 1024 * 1024) {
                                  resolve({ name: file.name, type: form.docType });
                                  return;
                                }
                                const reader = new FileReader();
                                reader.onload = () =>
                                  resolve({
                                    name: file.name,
                                    type: form.docType,
                                    url:
                                      typeof reader.result === 'string'
                                        ? reader.result
                                        : undefined,
                                  });
                                reader.onerror = () => resolve({ name: file.name, type: form.docType });
                                reader.readAsDataURL(file);
                              });
                            const files = await Promise.all(selectedFiles.map(readFilePreview));
                            const next = [...form.docFiles];
                            for (const file of files) {
                              if (!next.some((d) => d.name === file.name && d.type === file.type)) {
                                next.push(file);
                              }
                            }
                            setForm({ ...form, docFiles: next });
                          }}
                        />
                      </label>
                      {form.docFiles.length > 0 && (
                        <div className="booking-prep-files mt-3" aria-label="Tài liệu đã đính kèm">
                          {form.docFiles.map((doc) => (
                            <span
                              key={`${doc.type}-${doc.name}`}
                              className="booking-prep-file-chip"
                            >
                              <span className="booking-prep-file-chip__type">{doc.type}</span>
                              <span className="booking-prep-file-chip__name">{doc.name}</span>
                              <button
                                type="button"
                                className="booking-prep-file-chip__remove"
                                aria-label={`Xóa tài liệu ${doc.name}`}
                                onClick={() =>
                                  setForm({
                                    ...form,
                                    docFiles: form.docFiles.filter(
                                      (d) => !(d.name === doc.name && d.type === doc.type),
                                    ),
                                  })
                                }
                              >
                                <X size={13} aria-hidden="true" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <label className="booking-prep-wide">
                      Ghi chú cho bác sĩ
                      <textarea
                        rows={3}
                        placeholder="Mô tả nội dung tài liệu hoặc mốc thời gian thực hiện"
                        value={form.docNotes}
                        onChange={(e) => setForm({ ...form, docNotes: e.target.value })}
                      />
                    </label>
                  </div>
                </>
              )}

              <div className="booking-prep-footer">
                <button type="button" className="booking-prep-draft" onClick={saveDraft}>
                  Lưu nháp
                </button>
                <button type="button" className="booking-button" onClick={saveAndContinue}>
                  {activeIndex < PREP_STEPS.length - 1 ? 'Lưu & tiếp tục →' : 'Hoàn tất khai báo'}
                </button>
              </div>
            </section>
          </div>
        </div>
      )}
    </BookingFrame>
  );
}
