import { MAX_IMAGE_SIZE_BYTES, MAX_IMAGES_PER_VISIT, SLOT_CAPACITY } from '../../lib/rules';
import { addDays, dayjs, nextWorkingDay, todayVN } from '../../lib/time';
import type {
  AllergyStatus,
  DoctorAppointmentDetail,
  DoctorDayAppointmentItem,
  DoctorDayAppointments,
  DoctorLabResultListItem,
  DoctorLabResultsResponse,
  DoctorMe,
  DoctorPatientRecord,
  DoctorPatientsResponse,
  DoctorPrescriptionListItem,
  DoctorPrescriptionsResponse,
  DoctorPreVisitDeclaration,
  ExamImage,
  ExamResult,
  Gender,
  TimeSlot,
  UpdateVisitStatusResponse,
  VisitStatus,
} from '../types';
import {
  findDoctorAccountByUserMock,
  getDoctorSpecialtyInfoMock,
  getLiveBookedVisitsForDoctorMock,
  syncDoctorVisitStatusToAdminMock,
} from './admin.mock';
import {
  getLatestPublishedVersion,
  getRecordVersionsForDoctorMock,
  upsertRecordVersionFromDoctorMock,
} from './records.mock';
import { createMockApiError } from './sprint1.mock';
import type { User } from '../types';

interface PatientProfileSeed {
  id: number;
  fullName: string;
  patientCode: string;
  gender: Gender;
  dateOfBirth: string;
  age: number;
  phone: string;
  email: string;
  address: string;
  allergyStatus: AllergyStatus;
  allergyNote: string | null;
}

const SEEDED_PATIENTS: Record<number, PatientProfileSeed> = {
  1: {
    id: 1,
    fullName: 'Nguyễn Thị Hoa',
    patientCode: 'BN000001',
    gender: 'FEMALE',
    dateOfBirth: '1995-04-12',
    age: 31,
    phone: '0901234567',
    email: 'benhnhan@serelle.test',
    address: '48 Đường Hoa Lan, Phường Phú Nhuận, TP. Hồ Chí Minh',
    allergyStatus: 'HAS',
    allergyNote: 'Dị ứng penicillin (nổi mề đay, khó thở nhẹ)',
  },
  2: {
    id: 2,
    fullName: 'Trần Minh Quân',
    patientCode: 'BN000002',
    gender: 'MALE',
    dateOfBirth: '1988-09-21',
    age: 38,
    phone: '0912345678',
    email: 'quan.tran@example.com',
    address: '12 Đường Lê Lợi, Phường Bến Thành, TP. Hồ Chí Minh',
    allergyStatus: 'NONE',
    allergyNote: null,
  },
  3: {
    id: 3,
    fullName: 'Lê Ngọc Anh',
    patientCode: 'BN000003',
    gender: 'FEMALE',
    dateOfBirth: '1992-06-08',
    age: 34,
    phone: '0938765432',
    email: 'anh.le@example.com',
    address: '75 Phan Xích Long, Phường Cầu Kiệu, TP. Hồ Chí Minh',
    allergyStatus: 'UNDECLARED',
    allergyNote: null,
  },
  4: {
    id: 4,
    fullName: 'Phạm Quốc Bảo',
    patientCode: 'BN000004',
    gender: 'MALE',
    dateOfBirth: '1984-11-19',
    age: 42,
    phone: '0981122334',
    email: 'bao.pham@example.com',
    address: '210 Võ Văn Ngân, Phường Thủ Đức, TP. Hồ Chí Minh',
    allergyStatus: 'NONE',
    allergyNote: null,
  },
  5: {
    id: 5,
    fullName: 'Đỗ Thanh Tâm',
    patientCode: 'BN000005',
    gender: 'FEMALE',
    dateOfBirth: '2000-02-14',
    age: 26,
    phone: '0976543210',
    email: 'tam.do@example.com',
    address: '18 Nguyễn Văn Cừ, Phường Chợ Quán, TP. Hồ Chí Minh',
    allergyStatus: 'UNDECLARED',
    allergyNote: null,
  },
  6: {
    id: 6,
    fullName: 'Võ Hoàng Nam',
    patientCode: 'BN000006',
    gender: 'MALE',
    dateOfBirth: '1990-07-30',
    age: 36,
    phone: '0909888777',
    email: 'nam.vo@example.com',
    address: '92 Hoàng Diệu 2, Phường Linh Xuân, TP. Hồ Chí Minh',
    allergyStatus: 'HAS',
    allergyNote: 'Dị ứng hải sản giáp xác & Ibuprofen',
  },
};

interface SeedVisitRow {
  id: number;
  patientId: number;
  ticketNumber: number;
  dateOffset: number;
  timeSlot: TimeSlot;
  hasInsurance: boolean;
  visitStatus: VisitStatus;
}

const seedVisitRows: SeedVisitRow[] = [
  {
    id: 11,
    patientId: 2,
    ticketNumber: 1,
    dateOffset: 0,
    timeSlot: '07:00',
    hasInsurance: true,
    visitStatus: 'COMPLETED',
  },
  {
    id: 12,
    patientId: 3,
    ticketNumber: 2,
    dateOffset: 0,
    timeSlot: '07:00',
    hasInsurance: false,
    visitStatus: 'NO_SHOW',
  },
  {
    id: 1,
    patientId: 1,
    ticketNumber: 3,
    dateOffset: 0,
    timeSlot: '09:00',
    hasInsurance: true,
    visitStatus: 'IN_PROGRESS',
  },
  {
    id: 13,
    patientId: 4,
    ticketNumber: 4,
    dateOffset: 0,
    timeSlot: '09:00',
    hasInsurance: true,
    visitStatus: 'ARRIVED',
  },
  {
    id: 14,
    patientId: 5,
    ticketNumber: 5,
    dateOffset: 0,
    timeSlot: '09:00',
    hasInsurance: false,
    visitStatus: 'WAITING',
  },
  {
    id: 15,
    patientId: 6,
    ticketNumber: 6,
    dateOffset: 0,
    timeSlot: '13:00',
    hasInsurance: true,
    visitStatus: 'WAITING',
  },
];

const examResultStore = new Map<number, ExamResult>([
  [
    11,
    {
      appointmentId: 11,
      resultText:
        'Rối loạn tiêu hóa nhẹ đáp ứng tốt với điều trị. Tiếp tục ăn uống điều độ, chia nhỏ bữa và uống đủ 1.5–2 lít nước/ngày.',
      labResults: [
        'WBC (Bạch cầu) | 6.8 | G/L | 4.0 – 10.0 | NORMAL',
        'CRP định lượng | 2.1 | mg/L | < 5.0 | NORMAL',
        'Men gan ALT (SGPT) | 28 | U/L | ≤ 40 | NORMAL',
      ].join('\n'),
      followUpDate: null,
      prescription: [
        {
          id: 101,
          name: 'Enterogermina 2 tỷ bào tử/5ml',
          dosage: '2 ống/ngày · 7 ngày',
          instructions: 'Uống sáng 1 ống, chiều 1 ống sau bữa ăn',
        },
        {
          id: 102,
          name: 'Trimebutine maleate 100mg',
          dosage: '2 viên/ngày · 7 ngày',
          instructions: 'Uống trước ăn sáng và tối 20 phút',
        },
      ],
      images: [
        {
          id: 501,
          name: 'sieu-am-bung-bn000002',
          fileName: 'sieu-am-bung-bn000002.jpg',
          size: 162400,
          url: '/images/specialty-detail/gan-tuy-mat-overview.webp',
        },
      ],
      createdAt: dayjs().subtract(1, 'hour').toISOString(),
      updatedAt: dayjs().subtract(40, 'minute').toISOString(),
    },
  ],
  [
    1,
    {
      appointmentId: 1,
      resultText: '',
      labResults: [
        'Test hơi thở C13-Urea (H. pylori) | Âm tính | DOB | < 4.0 | NORMAL',
        'Men gan ALT (SGPT) | 46 | U/L | ≤ 40 | HIGH',
      ].join('\n'),
      followUpDate: nextWorkingDay(addDays(todayVN(), 14)),
      prescription: [
        {
          id: 201,
          name: 'Esomeprazole 40mg (Nexium)',
          dosage: '1 viên/ngày · 14 ngày',
          instructions: 'Uống 1 viên buổi sáng trước ăn 30 phút',
        },
      ],
      images: [
        {
          id: 502,
          name: 'noi-soi-hang-vi-nhap',
          fileName: 'noi-soi-hang-vi-nhap.jpg',
          size: 194500,
          url: '/images/specialty-detail/tieu-hoa-overview.webp',
        },
      ],
      createdAt: null,
      updatedAt: null,
    },
  ],
]);

let nextImageId = 700;
let nextPrescriptionItemId = 900;

const preVisitConfirmations = new Map<number, { confirmedAt: string; doctor: string }>();

const MOCK_OLD_PRESCRIPTION_SVG = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="760" height="520" viewBox="0 0 760 520">
    <rect width="760" height="520" fill="#f9f9fc"/>
    <rect x="28" y="24" width="704" height="472" rx="14" fill="#ffffff" stroke="#dcdaeb" stroke-width="2"/>
    <rect x="28" y="24" width="704" height="72" rx="14" fill="#f5f4fd"/>
    <text x="56" y="58" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="#2f265f">ĐƠN THUỐC NGOẠI TRÚ (BẢN CHỤP LƯU THÁNG 11/2026)</text>
    <text x="56" y="82" font-family="Arial, sans-serif" font-size="13" fill="#66627a">Bệnh viện / Phòng khám tuyến trước · Khoa Nội Tiêu hóa</text>
    <text x="56" y="132" font-family="Arial, sans-serif" font-size="15" font-weight="700" fill="#231c45">Người bệnh: Nguyễn Thị Hoa (BN000001) · Chẩn đoán: Viêm dạ dày tá tràng</text>
    <line x1="56" y1="152" x2="704" y2="152" stroke="#eceaf5"/>
    <text x="56" y="188" font-family="Arial, sans-serif" font-size="15" font-weight="700" fill="#2f265f">1. Esomeprazole 20mg</text>
    <text x="56" y="212" font-family="Arial, sans-serif" font-size="14" fill="#4f4b61">Số lượng: 14 viên · Uống 1 viên buổi sáng trước ăn 30 phút</text>
    <text x="56" y="254" font-family="Arial, sans-serif" font-size="15" font-weight="700" fill="#2f265f">2. Gaviscon Dual Action (gói 10ml)</text>
    <text x="56" y="278" font-family="Arial, sans-serif" font-size="14" fill="#4f4b61">Số lượng: 20 gói · Uống 1 gói sau ăn tối hoặc khi ợ nóng rát</text>
    <text x="56" y="320" font-family="Arial, sans-serif" font-size="15" font-weight="700" fill="#2f265f">3. Rebamipide 100mg</text>
    <text x="56" y="344" font-family="Arial, sans-serif" font-size="14" fill="#4f4b61">Số lượng: 28 viên · Uống sáng 1 viên, tối 1 viên sau ăn</text>
    <rect x="56" y="382" width="648" height="78" rx="10" fill="#fdf6ec" stroke="#ecd6ab"/>
    <text x="74" y="410" font-family="Arial, sans-serif" font-size="13.5" font-weight="700" fill="#7e5300">Lưu ý của người bệnh:</text>
    <text x="74" y="434" font-family="Arial, sans-serif" font-size="13.5" fill="#6b4b09">Tài liệu ảnh chụp đơn thuốc cũ tháng 11/2026 đính kèm trước khi khám.</text>
  </svg>`,
)}`;

const SEEDED_PREVISIT_PREP: Record<
  number,
  Omit<DoctorPreVisitDeclaration, 'confirmedAt' | 'confirmedByDoctor'>
> = {
  1: {
    appointmentId: 1,
    hasDeclaration: true,
    submittedAt: dayjs().subtract(2, 'hour').toISOString(),
    emergencyContact: {
      name: 'Nguyễn Văn Hùng',
      relation: 'Anh trai',
      phone: '0908112233',
    },
    reason: 'Đau âm ỉ vùng thượng vị và ợ hơi nóng rát sau ăn tối trong 5 ngày gần đây.',
    symptom: 'Đau rát thượng vị tăng khi đói hoặc ăn cay, kèm cảm giác đầy bụng nhẹ.',
    onset: 'Khoảng 5 ngày trước',
    severity: 'Trung bình',
    diagnosedHistory: 'Từng viêm dạ dày HP âm tính cách đây 1 năm.',
    allergySummary: 'Có dị ứng: Penicillin (nổi mề đay, khó thở nhẹ)',
    currentMedications: [
      { name: 'Gaviscon gói 10ml', dose: '1 gói khi đau', usage: 'Uống sau ăn tối 30 phút' },
    ],
    attachments: [
      {
        name: 'don-thuoc-thang-11-2026.jpg',
        type: 'Đơn thuốc cũ',
        url: MOCK_OLD_PRESCRIPTION_SVG,
      },
    ],
  },
  13: {
    appointmentId: 13,
    hasDeclaration: true,
    submittedAt: dayjs().subtract(3, 'hour').toISOString(),
    emergencyContact: {
      name: 'Lê Thị Thu Hà',
      relation: 'Vợ',
      phone: '0918445566',
    },
    reason: 'Khám định kỳ men gan & kiểm tra siêu âm gan mật.',
    symptom: 'Mệt mỏi nhẹ buổi chiều, ăn uống bình thường, không vàng da.',
    onset: 'Khoảng 2 tuần trước',
    severity: 'Nhẹ',
    diagnosedHistory: 'Gan nhiễm mỡ độ I phát hiện đầu năm 2026.',
    allergySummary: 'Không ghi nhận tiền sử dị ứng thuốc hay thực phẩm',
    currentMedications: [
      { name: 'Silymarin 140mg', dose: '1 viên/lần', usage: '2 lần/ngày sau ăn' },
    ],
    attachments: [],
  },
  15: {
    appointmentId: 15,
    hasDeclaration: true,
    submittedAt: dayjs().subtract(1, 'day').toISOString(),
    emergencyContact: {
      name: 'Võ Thị Mai',
      relation: 'Mẹ',
      phone: '0933667788',
    },
    reason: 'Đi ngoài phân lỏng 3 lần/ngày sau khi ăn đồ biển.',
    symptom: 'Đau quặn quanh rốn từng cơn nhẹ, không sốt, không buồn nôn.',
    onset: 'Hôm qua',
    severity: 'Trung bình',
    diagnosedHistory: 'Không có bệnh nền mạn tính',
    allergySummary: 'Có dị ứng: Hải sản giáp xác & Ibuprofen',
    currentMedications: [],
    attachments: [],
  },
};

function readPrepFromLocalStorage(appointmentId: number): DoctorPreVisitDeclaration | null {
  try {
    const raw = localStorage.getItem(`serelle-prep-${appointmentId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      emergencyName?: string;
      emergencyRelation?: string;
      emergencyPhone?: string;
      reason?: string;
      symptom?: string;
      onset?: string;
      severity?: string;
      diagnosedHistory?: string;
      allergyStatus?: string;
      allergies?: { type?: string; agent?: string; reaction?: string; note?: string }[];
      medications?: { name?: string; dose?: string; usage?: string }[];
      docFiles?: { name: string; type: string; url?: string }[];
      completedSteps?: string[];
    };
    const hasContent =
      Boolean(parsed.reason?.trim()) ||
      Boolean(parsed.symptom?.trim()) ||
      Boolean(parsed.emergencyName?.trim()) ||
      (parsed.completedSteps?.length ?? 0) > 0;
    if (!hasContent) return null;

    const conf = preVisitConfirmations.get(appointmentId);
    const allergyText =
      parsed.allergyStatus === 'has'
        ? (parsed.allergies ?? [])
            .map((a) => [a.agent || a.type, a.reaction].filter(Boolean).join(' — '))
            .filter(Boolean)
            .join('; ') || 'Có tiền sử dị ứng'
        : parsed.allergyStatus === 'none'
          ? 'Không có dị ứng'
          : 'Chưa rõ / Cần kiểm tra thêm';

    return {
      appointmentId,
      hasDeclaration: true,
      submittedAt: new Date().toISOString(),
      confirmedAt: conf?.confirmedAt ?? null,
      confirmedByDoctor: conf?.doctor ?? null,
      emergencyContact: parsed.emergencyName?.trim()
        ? {
            name: parsed.emergencyName,
            relation: parsed.emergencyRelation || 'Người thân',
            phone: parsed.emergencyPhone || 'Chưa cập nhật',
          }
        : null,
      reason: parsed.reason?.trim() || 'Chưa ghi lý do chi tiết',
      symptom: parsed.symptom?.trim() || 'Chưa mô tả triệu chứng',
      onset: parsed.onset || 'Chưa rõ',
      severity: parsed.severity || 'Chưa rõ',
      diagnosedHistory: parsed.diagnosedHistory?.trim() || 'Chưa ghi nhận bệnh nền',
      allergySummary: allergyText,
      currentMedications: (parsed.medications ?? [])
        .filter((m) => m.name?.trim())
        .map((m) => ({
          name: m.name ?? '',
          dose: m.dose ?? 'Theo toa',
          usage: m.usage ?? '',
        })),
      attachments: parsed.docFiles ?? [],
    };
  } catch {
    return null;
  }
}

export function getDoctorPreVisitPrepMock(appointmentId: number): DoctorPreVisitDeclaration {
  const fromStorage = readPrepFromLocalStorage(appointmentId);
  if (fromStorage) return fromStorage;

  const conf = preVisitConfirmations.get(appointmentId);
  const seeded = SEEDED_PREVISIT_PREP[appointmentId];
  if (seeded) {
    return {
      ...seeded,
      confirmedAt: conf?.confirmedAt ?? null,
      confirmedByDoctor: conf?.doctor ?? null,
    };
  }

  return {
    appointmentId,
    hasDeclaration: false,
    submittedAt: null,
    confirmedAt: conf?.confirmedAt ?? null,
    confirmedByDoctor: conf?.doctor ?? null,
    emergencyContact: null,
    reason: '',
    symptom: '',
    onset: '',
    severity: '',
    diagnosedHistory: '',
    allergySummary: '',
    currentMedications: [],
    attachments: [],
  };
}

export function confirmDoctorPreVisitPrepMock(
  appointmentId: number,
  currentUser?: User | null,
): DoctorPreVisitDeclaration {
  const doctor = getDoctorMeFullMock(currentUser);
  preVisitConfirmations.set(appointmentId, {
    confirmedAt: new Date().toISOString(),
    doctor: `${doctor.title} ${doctor.fullName}`,
  });
  return getDoctorPreVisitPrepMock(appointmentId);
}

export function getDoctorMeFullMock(currentUser?: User | null): DoctorMe {
  const doc = findDoctorAccountByUserMock(currentUser);
  const spec = getDoctorSpecialtyInfoMock(doc.specialtyId);
  const today = todayVN();
  const liveCount = getLiveBookedVisitsForDoctorMock(doc.doctorId, today).length;
  return {
    id: doc.doctorId,
    fullName: doc.fullName,
    title: doc.title,
    email: doc.email,
    avatarUrl: doc.avatarUrl,
    specialty: spec,
    room: doc.room,
    floor: doc.floor,
    capacityPerSlot: SLOT_CAPACITY,
    todayCount: (doc.doctorId === 1 ? seedVisitRows.length : 0) + liveCount,
  };
}

const liveVisitStatusOverrides = new Map<number, VisitStatus>();

export function getDoctorDayAppointmentsLiveMock(
  dateParam?: string | null,
  currentUser?: User | null,
): DoctorDayAppointments {
  const targetDate = dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : todayVN();
  const doc = findDoctorAccountByUserMock(currentUser);
  const times: TimeSlot[] = ['07:00', '09:00', '13:00', '15:00'];

  const counts: Record<VisitStatus, number> = {
    WAITING: 0,
    ARRIVED: 0,
    IN_PROGRESS: 0,
    COMPLETED: 0,
    NO_SHOW: 0,
  };

  const toItem = (row: SeedVisitRow): DoctorDayAppointmentItem => {
    const p = SEEDED_PATIENTS[row.patientId] ?? SEEDED_PATIENTS[1];
    counts[row.visitStatus] += 1;
    return {
      id: row.id,
      ticketNumber: row.ticketNumber,
      patient: {
        id: p.id,
        fullName: p.fullName,
        patientCode: p.patientCode,
        gender: p.gender,
        birthYear: Number(p.dateOfBirth.slice(0, 4)),
        allergyStatus: p.allergyStatus,
        allergyNote: p.allergyNote,
      },
      hasInsurance: row.hasInsurance,
      visitStatus: row.visitStatus,
    };
  };

  const isToday = targetDate === todayVN();
  const baseRowsForDoc: SeedVisitRow[] =
    doc.doctorId === 1
      ? isToday
        ? seedVisitRows
        : seedVisitRows.slice(0, 3).map((r, i) => ({
            ...r,
            visitStatus: (targetDate < todayVN() ? 'COMPLETED' : 'WAITING') as VisitStatus,
            ticketNumber: i + 1,
          }))
      : [];

  const liveSynced = getLiveBookedVisitsForDoctorMock(doc.doctorId, targetDate).map(
    (b, idx): SeedVisitRow => ({
      id: b.id,
      patientId: b.patientId ?? 1,
      ticketNumber: baseRowsForDoc.length + idx + 1,
      dateOffset: 0,
      timeSlot: b.timeSlot,
      hasInsurance: b.hasInsurance ?? true,
      visitStatus:
        liveVisitStatusOverrides.get(b.id) ??
        (b.status === 'COMPLETED'
          ? 'COMPLETED'
          : b.status === 'NO_SHOW'
            ? 'NO_SHOW'
            : b.status === 'IN_PROGRESS'
              ? 'IN_PROGRESS'
              : b.status === 'ARRIVED'
                ? 'ARRIVED'
                : 'WAITING'),
    }),
  );

  const rowsForDate = [...baseRowsForDoc, ...liveSynced];

  const slots = times.map((timeSlot) => {
    const items = rowsForDate.filter((r) => r.timeSlot === timeSlot).map(toItem);
    return {
      timeSlot,
      booked: items.length,
      capacity: SLOT_CAPACITY,
      appointments: items,
    };
  });

  return { date: targetDate, counts, slots };
}

export function getDoctorAppointmentDetailLiveMock(
  appointmentId: number,
  currentUser?: User | null,
): DoctorAppointmentDetail {
  const row = seedVisitRows.find((r) => r.id === appointmentId) ?? seedVisitRows[0];
  const doc = findDoctorAccountByUserMock(currentUser);
  const p = SEEDED_PATIENTS[row.patientId] ?? SEEDED_PATIENTS[1];
  return {
    id: appointmentId,
    ticketNumber: row.ticketNumber,
    date: addDays(todayVN(), row.dateOffset),
    timeSlot: row.timeSlot,
    visitStatus: liveVisitStatusOverrides.get(appointmentId) ?? row.visitStatus,
    hasInsurance: row.hasInsurance,
    reason: null,
    patient: {
      id: p.id,
      fullName: p.fullName,
      patientCode: p.patientCode,
      gender: p.gender,
      dateOfBirth: p.dateOfBirth,
      phone: p.phone,
      allergyStatus: p.allergyStatus,
      allergyNote: p.allergyNote,
    },
    previousVisit:
      p.id === 1
        ? {
            appointmentId: 9001,
            date: addDays(todayVN(), -14),
            specialty: { id: 1, name: 'Tiêu hóa' },
            doctorName: `${doc.title} ${doc.fullName}`,
            summary: 'Viêm sung huyết hang vị dạ dày mức độ nhẹ. Tái khám đánh giá đáp ứng thuốc.',
            images: [
              {
                id: 500,
                name: 'sieu-am-o-bung-cu',
                url: '/images/specialty-detail/gan-tuy-mat-overview.webp',
              },
            ],
          }
        : null,
  };
}

export function updateDoctorVisitStatusMock(
  appointmentId: number,
  body: unknown,
  currentUser?: User | null,
): UpdateVisitStatusResponse {
  const payload = (body ?? {}) as { visitStatus?: VisitStatus };
  if (!payload.visitStatus) throw createMockApiError(400, 'VALIDATION_ERROR');
  const doc = findDoctorAccountByUserMock(currentUser);
  const row = seedVisitRows.find((r) => r.id === appointmentId);
  if (row) {
    row.visitStatus = payload.visitStatus;
    const p = SEEDED_PATIENTS[row.patientId];
    syncDoctorVisitStatusToAdminMock(
      appointmentId,
      payload.visitStatus,
      p?.patientCode,
      doc.doctorId,
      row.timeSlot,
    );
    return { id: row.id, visitStatus: row.visitStatus };
  }
  liveVisitStatusOverrides.set(appointmentId, payload.visitStatus);
  syncDoctorVisitStatusToAdminMock(appointmentId, payload.visitStatus, undefined, doc.doctorId);
  return { id: appointmentId, visitStatus: payload.visitStatus };
}

export function getDoctorExamResultMock(appointmentId: number): ExamResult {
  const versions = getRecordVersionsForDoctorMock(appointmentId).versions;
  const draft = versions.find((v) => v.status === 'DRAFT');
  const latestPub = versions.find((v) => v.status === 'PUBLISHED');
  const existing = examResultStore.get(appointmentId);
  if (draft) {
    return {
      appointmentId,
      resultText: draft.resultText,
      labResults: draft.labResults,
      followUpDate: draft.followUpDate,
      prescription: draft.prescription.map((m, i) => ({ id: i + 1, ...m })),
      images: existing?.images.length
        ? existing.images
        : draft.images.map((img) => ({ ...img, fileName: `${img.name}.jpg`, size: 150000 })),
      createdAt: draft.createdAt,
      updatedAt: draft.publishedAt,
    };
  }
  if (existing && (existing.resultText || !latestPub)) return existing;
  if (latestPub) {
    return {
      appointmentId,
      resultText: latestPub.resultText,
      labResults: latestPub.labResults,
      followUpDate: latestPub.followUpDate,
      prescription: latestPub.prescription.map((m, i) => ({ id: i + 1, ...m })),
      images: latestPub.images.map((img) => ({
        ...img,
        fileName: `${img.name}.jpg`,
        size: 150000,
      })),
      createdAt: latestPub.createdAt,
      updatedAt: latestPub.publishedAt,
    };
  }
  return {
    appointmentId,
    resultText: '',
    labResults: null,
    followUpDate: null,
    prescription: [],
    images: [],
    createdAt: null,
    updatedAt: null,
  };
}

export function saveDoctorExamResultMock(
  appointmentId: number,
  body: unknown,
  currentUser?: User | null,
): ExamResult {
  const payload = (body ?? {}) as {
    resultText?: string;
    labResults?: string | null;
    followUpDate?: string | null;
    prescription?: { name: string; dosage: string; instructions: string }[];
    status?: 'DRAFT' | 'PUBLISHED';
    reason?: string;
    linkedRequestCode?: string | null;
  };
  const status = payload.status ?? 'PUBLISHED';
  if (status === 'PUBLISHED' && !payload.resultText?.trim()) {
    throw createMockApiError(400, 'VALIDATION_ERROR', 'Vui lòng nhập kết luận lâm sàng.');
  }
  const current = getDoctorExamResultMock(appointmentId);
  const now = new Date().toISOString();
  const cleanPrescription = (payload.prescription ?? [])
    .filter((m) => m.name.trim())
    .map((m) => ({
      id: nextPrescriptionItemId++,
      name: m.name.trim(),
      dosage: m.dosage.trim() || 'Theo chỉ định',
      instructions: m.instructions.trim() || 'Uống theo hướng dẫn bác sĩ',
    }));

  const saved: ExamResult = {
    appointmentId,
    resultText: (payload.resultText ?? '').trim(),
    labResults: payload.labResults?.trim() || null,
    followUpDate: payload.followUpDate || null,
    prescription: cleanPrescription,
    images: current.images,
    createdAt: current.createdAt ?? now,
    updatedAt: status === 'PUBLISHED' ? now : current.updatedAt,
  };
  examResultStore.set(appointmentId, saved);

  const doc = findDoctorAccountByUserMock(currentUser);
  const spec = getDoctorSpecialtyInfoMock(doc.specialtyId);
  const row = seedVisitRows.find((r) => r.id === appointmentId);
  const patient = SEEDED_PATIENTS[row?.patientId ?? 1] ?? SEEDED_PATIENTS[1];
  if (status === 'PUBLISHED') {
    if (row) row.visitStatus = 'COMPLETED';
    liveVisitStatusOverrides.set(appointmentId, 'COMPLETED');
    syncDoctorVisitStatusToAdminMock(
      appointmentId,
      'COMPLETED',
      patient.patientCode,
      doc.doctorId,
      row?.timeSlot,
      true,
    );
  }

  upsertRecordVersionFromDoctorMock({
    appointmentId,
    patientId: patient.id,
    patientName: patient.fullName,
    patientCode: patient.patientCode,
    specialtyId: spec.id,
    specialtyName: spec.name,
    visitDate: todayVN(),
    doctorTitle: doc.title,
    doctorName: doc.fullName,
    room: `${doc.room} · ${doc.floor}`,
    status,
    resultText: saved.resultText,
    labResults: saved.labResults,
    followUpDate: saved.followUpDate,
    prescription: saved.prescription.map(({ name, dosage, instructions }) => ({
      name,
      dosage,
      instructions,
    })),
    images: saved.images.map(({ id, name, url }) => ({ id, name, url })),
    reason: payload.reason ?? '',
    linkedRequestCode: payload.linkedRequestCode ?? null,
  });

  return saved;
}

export function uploadDoctorExamImageMock(appointmentId: number, body: unknown): ExamImage[] {
  const current = getDoctorExamResultMock(appointmentId);
  const created: ExamImage[] = [];

  // Giống máy chủ thật: nhận nhiều ảnh trong trường `images`, trả về mảng ảnh vừa tạo.
  const files = body instanceof FormData ? body.getAll('images') : [];
  if (files.length === 0) {
    throw createMockApiError(400, 'FILE_INVALID', 'Vui lòng chọn ít nhất một tệp ảnh JPG.');
  }
  if (current.images.length + files.length > MAX_IMAGES_PER_VISIT) {
    throw createMockApiError(
      400,
      'FILE_INVALID',
      `Mỗi lượt khám chỉ được tải tối đa ${MAX_IMAGES_PER_VISIT} ảnh.`,
    );
  }
  for (const file of files) {
    if (!(file instanceof File) || file.type !== 'image/jpeg' || file.size > MAX_IMAGE_SIZE_BYTES) {
      throw createMockApiError(400, 'FILE_INVALID');
    }
    created.push({
      id: nextImageId++,
      name: file.name.replace(/\.[^.]+$/, ''),
      fileName: file.name,
      size: file.size || 120000,
      url: URL.createObjectURL(file),
    });
  }
  examResultStore.set(appointmentId, {
    ...current,
    images: [...current.images, ...created],
  });
  return created;
}

export function deleteDoctorExamImageMock(appointmentId: number, imageId: number): void {
  const current = getDoctorExamResultMock(appointmentId);
  examResultStore.set(appointmentId, {
    ...current,
    images: current.images.filter((img) => img.id !== imageId),
  });
}

export function getDoctorPatientsLiveMock(queryString: string): DoctorPatientsResponse {
  const params = new URLSearchParams(queryString);
  const q = (params.get('q') ?? '').trim().toLowerCase();
  const filter = params.get('filter') ?? 'ALL';
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1);

  const followUps: Record<number, string | null> = {
    1: nextWorkingDay(addDays(todayVN(), 14)),
    2: null,
    3: nextWorkingDay(addDays(todayVN(), 4)),
    4: nextWorkingDay(addDays(todayVN(), 10)),
    5: null,
    6: null,
  };
  const summaries: Record<number, string> = {
    1: 'Viêm sung huyết hang vị dạ dày mức độ nhẹ, test HP âm tính.',
    2: 'Rối loạn tiêu hóa nhẹ, đáp ứng tốt với điều trị.',
    3: 'Đau thượng vị, hẹn làm xét nghiệm HP.',
    4: 'Gan nhiễm mỡ độ I, theo dõi men gan định kỳ.',
    5: 'Khám tiêu hóa lần đầu.',
    6: 'Rối loạn tiêu hóa cấp sau ăn hải sản.',
  };
  const lastVisitOffsets: Record<number, number> = {
    1: -14,
    2: 0,
    3: -12,
    4: -6,
    5: 0,
    6: -20,
  };

  const allItems: DoctorPatientsResponse['items'] = Object.values(SEEDED_PATIENTS).map((p) => ({
    id: p.id,
    fullName: p.fullName,
    patientCode: p.patientCode,
    gender: p.gender,
    age: p.age,
    allergyStatus: p.allergyStatus,
    allergyNote: p.allergyNote,
    lastVisitDate: addDays(todayVN(), lastVisitOffsets[p.id] ?? -5),
    lastSummary: summaries[p.id] ?? null,
    followUpDate: followUps[p.id] ?? null,
  }));

  const filtered = allItems.filter((item) => {
    if (
      q &&
      !item.fullName.toLowerCase().includes(q) &&
      !item.patientCode.toLowerCase().includes(q)
    ) {
      return false;
    }
    if (filter === 'FOLLOW_UP') return item.followUpDate !== null;
    if (filter === 'ALLERGY') return item.allergyStatus === 'HAS';
    if (filter === 'UNDECLARED') return item.allergyStatus === 'UNDECLARED';
    return true;
  });

  return {
    items: filtered.slice((page - 1) * 10, page * 10),
    page,
    pageSize: 10,
    total: filtered.length,
    counts: {
      all: allItems.length,
      visitedThisWeek: 3,
      followUp: allItems.filter((i) => i.followUpDate !== null).length,
      allergy: allItems.filter((i) => i.allergyStatus === 'HAS').length,
      undeclared: allItems.filter((i) => i.allergyStatus === 'UNDECLARED').length,
    },
  };
}

export function getDoctorPatientRecordMock(patientId: number): DoctorPatientRecord {
  const p = SEEDED_PATIENTS[patientId];
  if (!p) throw createMockApiError(404, 'NOT_FOUND');

  const todayRow = seedVisitRows.find((r) => r.patientId === p.id) ?? null;
  const savedResult = todayRow ? examResultStore.get(todayRow.id) : undefined;

  const history: DoctorPatientRecord['history'] = [];
  if (savedResult && savedResult.resultText) {
    history.push({
      appointmentId: savedResult.appointmentId,
      date: todayVN(),
      specialty: { id: 1, name: 'Tiêu hóa' },
      doctorName: 'BS. Nguyễn Văn An',
      isMine: true,
      summary: savedResult.resultText.slice(0, 85),
      resultText: savedResult.resultText,
      labResults: savedResult.labResults,
      followUpDate: savedResult.followUpDate,
      imageCount: savedResult.images.length,
    });
  }

  const published9000 = getLatestPublishedVersion(9000 + p.id);
  const existingTodayHasId = history.some((h) => h.appointmentId === 9000 + p.id);
  if (!existingTodayHasId) {
    history.push({
      appointmentId: 9000 + p.id,
      date: addDays(todayVN(), -14),
      specialty: { id: 1, name: 'Tiêu hóa' },
      doctorName: 'BS. Nguyễn Văn An',
      isMine: true,
      summary: (
        published9000?.resultText ??
        'Khám chuyên khoa Tiêu hóa định kỳ, theo dõi triệu chứng thượng vị.'
      ).slice(0, 85),
      resultText:
        published9000?.resultText ??
        'Viêm sung huyết hang vị nhẹ, không có dấu hiệu xuất huyết tiêu hóa. Tiếp tục theo dõi dinh dưỡng và tái khám đúng hẹn.',
      labResults:
        published9000?.labResults ??
        [
          'Test hơi thở C13-Urea (H. pylori) | Âm tính | DOB | < 4.0 | NORMAL',
          'ALT (SGPT) | 34 | U/L | ≤ 40 | NORMAL',
        ].join('\n'),
      followUpDate:
        published9000 !== null
          ? published9000.followUpDate
          : p.id === 1
            ? addDays(todayVN(), 14)
            : null,
      imageCount: published9000 ? published9000.images.length : p.id === 1 ? 1 : 0,
    });
  }

  if (p.id === 1 || p.id === 4) {
    const endocrinologyId = p.id === 1 ? 8842 : 8000 + p.id;
    const pub8842 = getLatestPublishedVersion(endocrinologyId);
    history.push({
      appointmentId: endocrinologyId,
      date: addDays(todayVN(), -38),
      specialty: { id: 2, name: 'Nội tiết' },
      doctorName: p.id === 1 ? 'ThS. BS Nguyễn Thị Kim Dung' : 'TS. BS. Lê Hoàng Cường',
      isMine: false,
      summary: (pub8842?.resultText ?? 'Tầm soát đường huyết lúc đói và mỡ máu định kỳ.').slice(
        0,
        85,
      ),
      resultText:
        pub8842?.resultText ??
        'Đường huyết lúc đói trong giới hạn bình thường. Chú ý kiểm soát cân nặng và vận động 30 phút/ngày.',
      labResults:
        pub8842?.labResults ??
        [
          'Glucose lúc đói | 5.2 | mmol/L | 3.9 – 6.1 | NORMAL',
          'HbA1c | 5.4 | % | < 5.7 | NORMAL',
        ].join('\n'),
      followUpDate: pub8842?.followUpDate ?? null,
      imageCount: pub8842?.images.length ?? 0,
    });
  }

  const prescriptions: DoctorPatientRecord['prescriptions'] = [];
  if (savedResult && savedResult.prescription.length > 0 && savedResult.resultText) {
    prescriptions.push({
      appointmentId: savedResult.appointmentId,
      date: todayVN(),
      doctorName: 'BS. Nguyễn Văn An',
      items: savedResult.prescription.map(({ name, dosage, instructions }) => ({
        name,
        dosage,
        instructions,
      })),
    });
  }
  prescriptions.push({
    appointmentId: 9000 + p.id,
    date: addDays(todayVN(), -14),
    doctorName: 'BS. Nguyễn Văn An',
    items: [
      {
        name: 'Esomeprazole 40mg (Nexium)',
        dosage: '1 viên/ngày · 14 ngày',
        instructions: 'Uống 1 viên buổi sáng trước ăn 30 phút',
      },
      {
        name: 'Gaviscon Dual Action (gói 10ml)',
        dosage: '2 gói/ngày · 14 ngày',
        instructions: 'Uống trưa và tối sau ăn 30 phút',
      },
    ],
  });

  const images: DoctorPatientRecord['images'] = [
    ...(savedResult?.images ?? []).map((img) => ({
      id: img.id,
      name: img.name,
      url: img.url,
      size: img.size,
      date: todayVN(),
      appointmentId: savedResult!.appointmentId,
    })),
    ...(p.id === 1
      ? [
          {
            id: 601,
            name: 'sieu-am-o-bung-tong-quat',
            url: '/images/specialty-detail/gan-tuy-mat-overview.webp',
            size: 184200,
            date: addDays(todayVN(), -14),
            appointmentId: 9001,
          },
        ]
      : []),
  ];

  return {
    patient: p,
    latestPrescription: prescriptions[0]
      ? {
          appointmentId: prescriptions[0].appointmentId,
          date: prescriptions[0].date,
          items: prescriptions[0].items,
        }
      : null,
    history,
    prescriptions,
    images,
    todayAppointment: todayRow
      ? {
          id: todayRow.id,
          ticketNumber: todayRow.ticketNumber,
          date: todayVN(),
          timeSlot: todayRow.timeSlot,
          room: 'Phòng 101 · Tầng 1',
          specialty: { id: 1, name: 'Tiêu hóa' },
          hasInsurance: todayRow.hasInsurance,
          visitStatus: todayRow.visitStatus,
        }
      : null,
  };
}

export function getDoctorPrescriptionsMock(queryString: string): DoctorPrescriptionsResponse {
  const params = new URLSearchParams(queryString);
  const q = (params.get('q') ?? '').trim().toLowerCase();
  const filter = params.get('filter') ?? 'ALL';
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1);

  const items: DoctorPrescriptionListItem[] = [];
  for (const [apptId, exam] of examResultStore.entries()) {
    if (!exam.resultText || exam.prescription.length === 0) continue;
    const row = seedVisitRows.find((r) => r.id === apptId);
    const p = SEEDED_PATIENTS[row?.patientId ?? 1];
    items.push({
      appointmentId: apptId,
      date: todayVN(),
      patient: {
        id: p.id,
        fullName: p.fullName,
        patientCode: p.patientCode,
        allergyStatus: p.allergyStatus,
        allergyNote: p.allergyNote,
      },
      summary: exam.resultText.slice(0, 90),
      medications: exam.prescription.map(({ name, dosage, instructions }) => ({
        name,
        dosage,
        instructions,
      })),
    });
  }

  items.push(
    {
      appointmentId: 9001,
      date: addDays(todayVN(), -5),
      patient: {
        id: 1,
        fullName: SEEDED_PATIENTS[1].fullName,
        patientCode: SEEDED_PATIENTS[1].patientCode,
        allergyStatus: SEEDED_PATIENTS[1].allergyStatus,
        allergyNote: SEEDED_PATIENTS[1].allergyNote,
      },
      summary: 'Viêm sung huyết hang vị dạ dày mức độ nhẹ (K29.5), test HP âm tính.',
      medications: [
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
      ],
    },
    {
      appointmentId: 9006,
      date: addDays(todayVN(), -20),
      patient: {
        id: 6,
        fullName: SEEDED_PATIENTS[6].fullName,
        patientCode: SEEDED_PATIENTS[6].patientCode,
        allergyStatus: SEEDED_PATIENTS[6].allergyStatus,
        allergyNote: SEEDED_PATIENTS[6].allergyNote,
      },
      summary: 'Rối loạn tiêu hóa cấp sau ăn hải sản, tránh NSAID nhóm Ibuprofen.',
      medications: [
        {
          name: 'Diosmectite 3g (Smecta)',
          dosage: '3 gói/ngày · 5 ngày',
          instructions: 'Pha nửa ly nước ấm, uống cách xa thuốc khác 2 giờ',
        },
        {
          name: 'Oresol 245',
          dosage: '2 gói/ngày · 3 ngày',
          instructions: 'Pha đúng 200ml nước đun sôi để nguội mỗi gói',
        },
      ],
    },
  );

  const filtered = items.filter((item) => {
    if (filter === 'ALLERGY' && item.patient.allergyStatus !== 'HAS') return false;
    if (!q) return true;
    return (
      item.patient.fullName.toLowerCase().includes(q) ||
      item.patient.patientCode.toLowerCase().includes(q) ||
      item.medications.some((m) => m.name.toLowerCase().includes(q))
    );
  });

  return {
    items: filtered.slice((page - 1) * 10, page * 10),
    page,
    pageSize: 10,
    total: filtered.length,
    counts: {
      all: items.length,
      allergy: items.filter((i) => i.patient.allergyStatus === 'HAS').length,
    },
  };
}

export function getDoctorLabResultsMock(queryString: string): DoctorLabResultsResponse {
  const params = new URLSearchParams(queryString);
  const filter = params.get('filter') ?? 'ALL';
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1);

  const items: DoctorLabResultListItem[] = [];
  for (const [apptId, exam] of examResultStore.entries()) {
    if (!exam.resultText || (!exam.labResults && exam.images.length === 0)) continue;
    const row = seedVisitRows.find((r) => r.id === apptId);
    const p = SEEDED_PATIENTS[row?.patientId ?? 1];
    items.push({
      appointmentId: apptId,
      date: todayVN(),
      patient: { id: p.id, fullName: p.fullName, patientCode: p.patientCode },
      labResults: exam.labResults,
      images: exam.images.map(({ id, name, url, size }) => ({ id, name, url, size })),
      followUpDate: exam.followUpDate,
    });
  }

  items.push(
    {
      appointmentId: 9001,
      date: addDays(todayVN(), -5),
      patient: {
        id: 1,
        fullName: SEEDED_PATIENTS[1].fullName,
        patientCode: SEEDED_PATIENTS[1].patientCode,
      },
      labResults: [
        'Test hơi thở C13-Urea (H. pylori) | Âm tính | DOB | < 4.0 | NORMAL',
        'WBC (Bạch cầu) | 7.4 | G/L | 4.0 – 10.0 | NORMAL',
        'ALT (SGPT) | 46 | U/L | ≤ 40 | HIGH',
        'AST (SGOT) | 31 | U/L | ≤ 37 | NORMAL',
        'Siêu âm ổ bụng tổng quát: Gan nhiễm mỡ nhẹ độ I, đường mật không giãn.',
      ].join('\n'),
      images: [
        {
          id: 601,
          name: 'sieu-am-o-bung-tong-quat',
          url: '/images/specialty-detail/gan-tuy-mat-overview.webp',
          size: 184200,
        },
      ],
      followUpDate: nextWorkingDay(addDays(todayVN(), 14)),
    },
    {
      appointmentId: 9003,
      date: addDays(todayVN(), -12),
      patient: {
        id: 3,
        fullName: SEEDED_PATIENTS[3].fullName,
        patientCode: SEEDED_PATIENTS[3].patientCode,
      },
      labResults: [
        'Nội soi thực quản - dạ dày | Viêm sung huyết nhẹ | — | Không có | NORMAL',
        'Clo-test nhanh (HP) | Âm tính | — | Âm tính | NORMAL',
      ].join('\n'),
      images: [
        {
          id: 602,
          name: 'noi-soi-da-day-bn000003',
          url: '/images/specialty-detail/tieu-hoa-overview.webp',
          size: 205100,
        },
      ],
      followUpDate: nextWorkingDay(addDays(todayVN(), 4)),
    },
  );

  const filtered = items.filter((item) => {
    if (filter === 'HAS_IMAGES') return item.images.length > 0;
    if (filter === 'FOLLOW_UP') return item.followUpDate !== null;
    return true;
  });

  return {
    items: filtered.slice((page - 1) * 10, page * 10),
    page,
    pageSize: 10,
    total: filtered.length,
    counts: {
      all: items.length,
      hasImages: items.filter((i) => i.images.length > 0).length,
      followUp: items.filter((i) => i.followUpDate !== null).length,
    },
  };
}
