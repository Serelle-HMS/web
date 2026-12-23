import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, ClipboardList, ImageIcon, Pill, UserX } from 'lucide-react';
import { type KeyboardEvent, type ReactNode, useId, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ApiError, apiClient } from '../api/client';
import type { DoctorPatientRecord } from '../api/types';
import { AllergyAlert, Button, EmptyState, Modal, StatusChip } from '../components';
import { GENDER_LABELS } from '../lib/labels';
import { formatDateVN, formatShortDateVN, formatTimeSlot } from '../lib/time';

const LIST_PATH = '/bac-si/benh-nhan';
const OVERVIEW_HISTORY_LIMIT = 3;

type Visit = DoctorPatientRecord['history'][number];
type Medication = DoctorPatientRecord['prescriptions'][number]['items'][number];
type ResultImage = DoctorPatientRecord['images'][number];

const TABS = [
  { id: 'overview', label: 'Tổng quan' },
  { id: 'history', label: 'Lịch sử khám' },
  { id: 'prescriptions', label: 'Đơn thuốc' },
  { id: 'images', label: 'Ảnh kết quả' },
] as const;

type TabId = (typeof TABS)[number]['id'];

function usePatientRecord(patientId: string) {
  return useQuery({
    queryKey: ['doctor', 'patient', patientId],
    queryFn: ({ signal }) =>
      apiClient.get<DoctorPatientRecord>(`/api/doctor/patients/${encodeURIComponent(patientId)}`, {
        signal,
      }),
    retry: false,
  });
}

/** Đường dẫn ở thanh trên cùng của D6, dùng chung dữ liệu đã tải với trang. */
export function PatientRecordBreadcrumb({ patientId }: { patientId: string }) {
  const { data } = usePatientRecord(patientId);

  return (
    <nav aria-label="Đường dẫn" className="flex min-w-0 items-center gap-2 text-ink">
      <ChevronLeft size={16} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
      <Link to={LIST_PATH} className="text-body-14-medium whitespace-nowrap underline">
        Danh sách bệnh nhân
      </Link>
      {data && (
        <>
          <ChevronRight size={16} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
          <span aria-current="page" className="truncate text-body-14 text-ink-secondary">
            {data.patient.fullName}
          </span>
        </>
      )}
    </nav>
  );
}

function initials(fullName: string) {
  const words = fullName.trim().split(/\s+/);
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return picked.map((word) => word.charAt(0).toLocaleUpperCase('vi')).join('');
}

function medicationLine({ dosage, instructions }: Medication) {
  const text = instructions.trim();
  if (!text) return dosage;
  // Chỉ hạ chữ đầu của từ viết hoa thường, giữ nguyên từ viết tắt.
  const joined = /^\p{Lu}\p{Ll}/u.test(text)
    ? text.charAt(0).toLocaleLowerCase('vi') + text.slice(1)
    : text;
  return `${dosage}, ${joined}`;
}

function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} MB`;
}

function Card({
  title,
  className = '',
  children,
}: {
  title: string;
  className?: string;
  children: ReactNode;
}) {
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      className={`flex flex-col gap-4 rounded-2xl border border-line bg-surface p-6 ${className}`}
    >
      <h2 id={titleId} className="text-heading-20 text-ink">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Muted({ children }: { children: ReactNode }) {
  return <p className="text-body-14 text-ink-secondary">{children}</p>;
}

function MedicationList({ items }: { items: Medication[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {items.map((item, index) => (
        <li key={`${index}-${item.name}`} className="rounded-md border border-line px-3.5 py-2.5">
          <p className="text-body-14-medium font-semibold text-ink">{item.name}</p>
          <p className="mt-1 text-body-14 text-ink-secondary">{medicationLine(item)}</p>
        </li>
      ))}
    </ul>
  );
}

function VisitList({ visits, detailed = false }: { visits: Visit[]; detailed?: boolean }) {
  return (
    <ul className="divide-y divide-line">
      {visits.map((visit) => (
        <li key={visit.appointmentId} className="flex flex-col gap-1 py-4 first:pt-0 last:pb-0">
          <div className="flex items-start justify-between gap-3">
            <p className="text-title-16 text-ink">
              {`${formatShortDateVN(visit.date)}, khoa ${visit.specialty.name}, ${visit.doctorName}`}
            </p>
            <span
              className={[
                'shrink-0 rounded-full px-2.5 py-[3px] text-caption-12-medium whitespace-nowrap',
                visit.isMine ? 'bg-sage text-forest' : 'bg-mist text-ink-secondary',
              ].join(' ')}
            >
              {visit.isMine ? 'Lượt của tôi' : 'Bác sĩ khác, chỉ xem'}
            </span>
          </div>
          {detailed ? (
            <>
              <p className="text-body-14 whitespace-pre-line text-ink-secondary">
                {visit.resultText}
              </p>
              {visit.labResults && <Muted>{`Cận lâm sàng: ${visit.labResults}`}</Muted>}
              {visit.followUpDate && (
                <Muted>{`Ngày tái khám: ${formatShortDateVN(visit.followUpDate)}`}</Muted>
              )}
              {visit.imageCount > 0 && <Muted>{`${visit.imageCount} ảnh kết quả`}</Muted>}
            </>
          ) : (
            <Muted>{visit.summary}</Muted>
          )}
        </li>
      ))}
    </ul>
  );
}

function ContactCard({ patient }: { patient: DoctorPatientRecord['patient'] }) {
  const rows = [
    ['Ngày sinh', formatShortDateVN(patient.dateOfBirth)],
    ['Số điện thoại', patient.phone.replace(/^(\d{4})(\d{3})(\d{3})$/, '$1 $2 $3')],
    ['Email', patient.email],
    ['Địa chỉ', patient.address],
  ];

  return (
    <Card title="Thông tin liên hệ">
      <dl className="grid grid-cols-2 gap-6">
        {rows.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-caption-12-medium text-ink-secondary">{label}</dt>
            <dd className="mt-1 text-body-14-medium font-semibold break-words text-ink">{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

function TodayCard({
  appointment,
}: {
  appointment: NonNullable<DoctorPatientRecord['todayAppointment']>;
}) {
  const titleId = useId();
  const place = [
    appointment.ticketNumber === null
      ? null
      : `STT ${String(appointment.ticketNumber).padStart(2, '0')}`,
    appointment.room.toLocaleLowerCase('vi'),
    `khoa ${appointment.specialty.name}`,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-4 rounded-2xl border-[1.5px] border-forest bg-surface p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id={titleId} className="text-heading-20 text-ink">
          Lượt khám hôm nay
        </h2>
        <StatusChip status={appointment.visitStatus} />
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-body-14-medium font-semibold text-ink">
          {`${formatDateVN(appointment.date)}, ${formatTimeSlot(appointment.timeSlot)}`}
        </p>
        <Muted>{place}</Muted>
      </div>
      <Link
        to={`/bac-si/nhap-ket-qua/${appointment.id}`}
        className="inline-flex h-11 items-center justify-center rounded-full bg-forest text-body-14-medium text-ink-on-brand transition-colors hover:bg-forest-hover"
      >
        Nhập kết quả khám
      </Link>
    </section>
  );
}

function OverviewTab({ record }: { record: DoctorPatientRecord }) {
  const { patient, latestPrescription, history, todayAppointment } = record;

  return (
    <div
      className={
        todayAppointment ? 'grid grid-cols-[minmax(0,1fr)_360px] items-start gap-6' : 'grid gap-6'
      }
    >
      <div className="flex min-w-0 flex-col gap-5">
        <ContactCard patient={patient} />
        <Card
          title={
            latestPrescription
              ? `Đơn thuốc gần nhất (${formatShortDateVN(latestPrescription.date)})`
              : 'Đơn thuốc gần nhất'
          }
        >
          {latestPrescription ? (
            <MedicationList items={latestPrescription.items} />
          ) : (
            <Muted>Chưa có đơn thuốc nào.</Muted>
          )}
        </Card>
        <Card title="Lịch sử khám">
          {history.length > 0 ? (
            <VisitList visits={history.slice(0, OVERVIEW_HISTORY_LIMIT)} />
          ) : (
            <Muted>Chưa có lượt khám nào có kết quả.</Muted>
          )}
        </Card>
      </div>
      {todayAppointment && <TodayCard appointment={todayAppointment} />}
    </div>
  );
}

function HistoryTab({ history }: { history: Visit[] }) {
  if (history.length === 0) {
    return (
      <EmptyState
        icon={<ClipboardList size={28} strokeWidth={1.75} aria-hidden="true" />}
        title="Chưa có lịch sử khám"
        description="Kết quả sẽ hiện ở đây sau khi bác sĩ lưu lượt khám."
      />
    );
  }

  return (
    <div className="rounded-2xl border border-line bg-surface p-6">
      <VisitList visits={history} detailed />
    </div>
  );
}

function PrescriptionsTab({ groups }: { groups: DoctorPatientRecord['prescriptions'] }) {
  if (groups.length === 0) {
    return (
      <EmptyState
        icon={<Pill size={28} strokeWidth={1.75} aria-hidden="true" />}
        title="Chưa có đơn thuốc"
        description="Bệnh nhân chưa được kê đơn ở lượt khám nào."
      />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {groups.map((group) => (
        <Card
          key={group.appointmentId}
          title={`${formatShortDateVN(group.date)}, ${group.doctorName}`}
        >
          <MedicationList items={group.items} />
        </Card>
      ))}
    </div>
  );
}

function ImagesTab({ record }: { record: DoctorPatientRecord }) {
  const [selected, setSelected] = useState<ResultImage | null>(null);
  const { patient, images, history } = record;

  if (images.length === 0) {
    return (
      <EmptyState
        icon={<ImageIcon size={28} strokeWidth={1.75} aria-hidden="true" />}
        title="Chưa có ảnh kết quả"
        description="Ảnh cận lâm sàng tải lên khi nhập kết quả khám sẽ hiện ở đây."
      />
    );
  }

  const meta = selected
    ? [
        patient.patientCode,
        patient.fullName,
        formatShortDateVN(selected.date),
        history.find((visit) => visit.appointmentId === selected.appointmentId)?.doctorName,
        formatFileSize(selected.size),
      ]
        .filter(Boolean)
        .join(', ')
    : '';

  return (
    <>
      <ul className="grid grid-cols-3 gap-4">
        {images.map((image) => (
          <li key={image.id}>
            <button
              type="button"
              aria-label={`Xem ảnh ${image.name}`}
              onClick={() => setSelected(image)}
              className="flex w-full cursor-pointer flex-col gap-2 rounded-2xl border border-line bg-surface p-3 text-left transition-colors hover:border-forest"
            >
              <img src={image.url} alt="" className="h-40 w-full rounded-md object-cover" />
              <span className="truncate text-body-14-medium text-ink">{image.name}</span>
              <span className="text-caption-12-medium text-ink-secondary">
                {formatShortDateVN(image.date)}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {selected && (
        <Modal
          open
          onClose={() => setSelected(null)}
          title={selected.name}
          maxWidthClass="max-w-[760px]"
          actions={
            <>
              <Button variant="secondary" onClick={() => setSelected(null)}>
                Đóng
              </Button>
              <a
                href={selected.url}
                download={selected.name}
                className="inline-flex h-10 items-center justify-center rounded-full bg-forest px-5 text-body-14-medium text-ink-on-brand transition-colors hover:bg-forest-hover"
              >
                Tải ảnh
              </a>
            </>
          }
        >
          <p className="text-ink-secondary">{meta}</p>
          <div className="mt-4 flex justify-center rounded-lg bg-forest p-3">
            <img
              src={selected.url}
              alt={selected.name}
              className="max-h-[55dvh] max-w-full object-contain"
            />
          </div>
        </Modal>
      )}
    </>
  );
}

function RecordTabs({ record }: { record: DoctorPatientRecord }) {
  const [active, setActive] = useState<TabId>('overview');
  const baseId = useId();

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const index = TABS.findIndex((tab) => tab.id === active);
    const next = TABS[(index + step + TABS.length) % TABS.length];
    setActive(next.id);
    document.getElementById(`${baseId}-${next.id}`)?.focus();
  };

  return (
    <>
      <div role="tablist" onKeyDown={handleKeyDown} className="flex gap-6 border-b border-line">
        {TABS.map((tab) => {
          const selected = tab.id === active;
          return (
            <button
              key={tab.id}
              id={`${baseId}-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`${baseId}-panel`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(tab.id)}
              className={[
                '-mb-px cursor-pointer border-b-2 pb-3 text-body-14-medium transition-colors',
                selected
                  ? 'border-forest font-semibold text-forest'
                  : 'border-transparent text-ink-secondary hover:text-forest',
              ].join(' ')}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      <div role="tabpanel" id={`${baseId}-panel`} aria-labelledby={`${baseId}-${active}`}>
        {active === 'overview' && <OverviewTab record={record} />}
        {active === 'history' && <HistoryTab history={record.history} />}
        {active === 'prescriptions' && <PrescriptionsTab groups={record.prescriptions} />}
        {active === 'images' && <ImagesTab record={record} />}
      </div>
    </>
  );
}

function RecordHeader({ record }: { record: DoctorPatientRecord }) {
  const { patient, todayAppointment } = record;
  const info = [
    patient.patientCode,
    GENDER_LABELS[patient.gender].toLocaleLowerCase('vi'),
    `${patient.age} tuổi`,
    todayAppointment?.hasInsurance === true ? 'có thẻ BHYT' : null,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <header className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-6">
      <div className="flex items-center gap-4">
        <span
          aria-hidden="true"
          className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-sage text-heading-24 text-forest"
        >
          {initials(patient.fullName)}
        </span>
        <div className="min-w-0">
          <h1 className="text-heading-24 text-ink">{patient.fullName}</h1>
          <p className="mt-1 text-body-14 text-ink-secondary">{info}</p>
        </div>
      </div>
      <AllergyAlert
        status={patient.allergyStatus}
        message={
          patient.allergyStatus === 'HAS'
            ? `${patient.allergyNote?.trim() || 'Có dị ứng'} — bệnh nhân tự khai trong hồ sơ`
            : undefined
        }
      />
    </header>
  );
}

function RecordError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const blocked = error instanceof ApiError && (error.status === 403 || error.status === 404);

  return (
    <EmptyState
      icon={<UserX size={28} strokeWidth={1.75} aria-hidden="true" />}
      title="Không tải được hồ sơ bệnh nhân"
      description={
        error instanceof ApiError ? error.message : 'Vui lòng kiểm tra kết nối và thử lại.'
      }
      action={
        blocked ? (
          <Link to={LIST_PATH} className="text-body-14-medium text-forest underline">
            Về danh sách bệnh nhân
          </Link>
        ) : (
          <Button onClick={onRetry}>Thử lại</Button>
        )
      }
    />
  );
}

export function DoctorPatientRecordPage() {
  const { patientId = '' } = useParams();
  const record = usePatientRecord(patientId);

  if (!record.data) {
    return record.isError ? (
      <RecordError error={record.error} onRetry={() => void record.refetch()} />
    ) : (
      <p className="text-body-14 text-ink-secondary">Đang tải hồ sơ bệnh nhân...</p>
    );
  }

  // Figma D6 cách thanh trên 40 px, khung bác sĩ đang để 32 px nên bù thêm 8 px.
  return (
    <section className="space-y-6 pt-2">
      <RecordHeader record={record.data} />
      <RecordTabs key={record.data.patient.id} record={record.data} />
    </section>
  );
}
