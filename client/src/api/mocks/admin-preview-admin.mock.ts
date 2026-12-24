import { HEALTH_ARTICLES_CATALOG, type HealthArticleItem } from '../../lib/healthArticlesCatalog';
import type { HealthPackage } from '../../lib/health-packages';
import { SLOT_CAPACITY } from '../../lib/rules';
import { addDays, dayjs, mondayOf, todayVN } from '../../lib/time';
import type {
  AdminAgeGroupStat,
  AdminAppointmentItem,
  AdminAppointmentRowStatus,
  AdminAppointmentsResponse,
  AdminArticleItem,
  AdminArticlesResponse,
  AdminAuditAction,
  AdminAuditActor,
  AdminAuditGroup,
  AdminAuditLogItem,
  AdminAuditLogsResponse,
  AdminDoctorItem,
  AdminDoctorsResponse,
  AdminPackageItem,
  AdminPackagesResponse,
  AdminPatientsResponse,
  AdminPaymentItem,
  AdminPaymentsResponse,
  AdminPatientsByWeekItem,
  AdminSpecialtiesResponse,
  AdminSpecialtyItem,
  AdminSpecialtyVisitStat,
  AdminStatsCapacity,
  AdminStatsPatients,
  AdminStatsReturnRate,
  AdminUpcomingItem,
  AdminVisitsByMonth,
  Appointment,
  ArticlePublishStatus,
  DoctorCard,
  LockUserResponse,
  PaymentStatus,
  Role,
  Specialty,
  TimeSlot,
  User,
  VisitStatus,
} from '../previewTypes';
import { createMockApiError } from './admin-preview-errors.mock';
import { MOCK_HEALTH_PACKAGES } from './admin-preview-health-packages.mock';
import { MOCK_DOCTOR_CARDS_BY_SPECIALTY, MOCK_SPECIALTIES } from './admin-preview-specialties.mock';

// ============================================================================
// Mutable Catalog & Account State synced across Patient / Doctor / Admin mocks
// ============================================================================

const SPECIALTY_SLUG_CODE: Record<number, string> = {
  1: 'tieuhoa',
  2: 'noitiet',
  3: 'dalieu',
  4: 'taimuihong',
  5: 'mat',
  6: 'thankinh',
};

const specialtyState = new Map<
  number,
  { name: string; shortDescription: string; note: string; price: number; isActive: boolean }
>(
  MOCK_SPECIALTIES.map((s) => [
    s.id,
    {
      name: s.name,
      shortDescription: s.shortDescription,
      note: s.note,
      price: s.price,
      isActive: true,
    },
  ]),
);

interface InternalDoctorAccount {
  doctorId: number;
  userId: number;
  fullName: string;
  title: string;
  email: string;
  password: string;
  avatarUrl: string | null;
  specialtyId: number;
  room: string;
  floor: string;
  experience: string;
  scopeText: string;
  tags: string[];
  createdAt: string;
  isActive: boolean;
  isAcceptingBookings: boolean;
}

const doctorAccounts: InternalDoctorAccount[] = [];
const perSpecialtyCounter = new Map<number, number>();

for (const spec of MOCK_SPECIALTIES) {
  const cards = MOCK_DOCTOR_CARDS_BY_SPECIALTY[spec.id] ?? [];
  for (const card of cards) {
    const seq = (perSpecialtyCounter.get(spec.id) ?? 0) + 1;
    perSpecialtyCounter.set(spec.id, seq);
    const code = SPECIALTY_SLUG_CODE[spec.id] ?? `khoa${spec.id}`;
    // 2 bác sĩ ở 2 chuyên khoa tạm ngưng để bảng Nhận khám & A1 có số liệu sát thực tế (28/30)
    const isInitialPaused = card.id === 14 || card.id === 24;
    doctorAccounts.push({
      doctorId: card.id,
      userId: 1000 + card.id,
      fullName: card.fullName,
      title: card.title,
      email: card.id === 1 ? 'bs.tieuhoa1@serelle.test' : `bs.${code}${seq}@serelle.test`,
      password: 'serelle123',
      avatarUrl: card.avatarUrl,
      specialtyId: spec.id,
      room: card.room,
      floor: card.floor,
      experience: card.experience,
      scopeText: card.scopeText,
      tags: card.tags,
      createdAt: dayjs('2026-10-15T08:00:00.000Z').add(card.id, 'day').toISOString(),
      isActive: true,
      isAcceptingBookings: !isInitialPaused,
    });
  }
}

let nextDoctorId = 100;
let nextDoctorUserId = 2000;

interface InternalPatientAccount {
  userId: number;
  email: string;
  fullName: string | null;
  patientCode: string | null;
  dateOfBirth: string | null;
  phone: string | null;
  registeredAt: string;
  isActive: boolean;
}

const patientAccounts: InternalPatientAccount[] = [
  {
    userId: 1,
    email: 'benhnhan@serelle.test',
    fullName: 'Nguyễn Thị Hoa',
    patientCode: 'BN000001',
    dateOfBirth: '1995-04-12',
    phone: '0901234567',
    registeredAt: dayjs().subtract(62, 'day').toISOString(),
    isActive: true,
  },
  {
    userId: 2,
    email: 'tranminhquan@example.com',
    fullName: 'Trần Minh Quân',
    patientCode: 'BN000002',
    dateOfBirth: '1988-09-21',
    phone: '0912345678',
    registeredAt: dayjs().subtract(48, 'day').toISOString(),
    isActive: true,
  },
  {
    userId: 3,
    email: 'lengocanh@example.com',
    fullName: 'Lê Ngọc Anh',
    patientCode: 'BN000003',
    dateOfBirth: '1992-06-08',
    phone: '0938765432',
    registeredAt: dayjs().subtract(41, 'day').toISOString(),
    isActive: true,
  },
  {
    userId: 4,
    email: 'phamquocbao@example.com',
    fullName: 'Phạm Quốc Bảo',
    patientCode: 'BN000004',
    dateOfBirth: '1984-11-19',
    phone: '0981122334',
    registeredAt: dayjs().subtract(34, 'day').toISOString(),
    isActive: true,
  },
  {
    userId: 5,
    email: 'dothanhtam@example.com',
    fullName: 'Đỗ Thanh Tâm',
    patientCode: 'BN000005',
    dateOfBirth: '2000-02-14',
    phone: '0976543210',
    registeredAt: dayjs().subtract(27, 'day').toISOString(),
    isActive: true,
  },
  {
    userId: 6,
    email: 'vohoangnam@example.com',
    fullName: 'Võ Hoàng Nam',
    patientCode: 'BN000006',
    dateOfBirth: '1990-07-03',
    phone: '0909888777',
    registeredAt: dayjs().subtract(21, 'day').toISOString(),
    isActive: true,
  },
  {
    userId: 7,
    email: 'buitranminhthu@example.com',
    fullName: 'Bùi Trần Minh Thư',
    patientCode: 'BN006730',
    dateOfBirth: '1979-05-11',
    phone: '0918442211',
    registeredAt: dayjs().subtract(19, 'day').toISOString(),
    isActive: true,
  },
  {
    userId: 8,
    email: 'nguyenvanphong@example.com',
    fullName: 'Nguyễn Văn Phong',
    patientCode: 'BN014209',
    dateOfBirth: '1963-10-25',
    phone: '0903771122',
    registeredAt: dayjs().subtract(15, 'day').toISOString(),
    isActive: true,
  },
  {
    userId: 9,
    email: 'trankhanhlinh@example.com',
    fullName: 'Trần Khánh Linh',
    patientCode: 'BN002918',
    dateOfBirth: '1997-01-30',
    phone: '0932119988',
    registeredAt: dayjs().subtract(12, 'day').toISOString(),
    isActive: true,
  },
  {
    userId: 10,
    email: 'huynhgiabao@example.com',
    fullName: 'Huỳnh Gia Bảo',
    patientCode: 'BN004812',
    dateOfBirth: '2012-08-04',
    phone: '0989223344',
    registeredAt: dayjs().subtract(9, 'day').toISOString(),
    isActive: true,
  },
  {
    userId: 11,
    email: 'lephuongdung@example.com',
    fullName: 'Lê Phương Dung',
    patientCode: 'BN009215',
    dateOfBirth: '1986-03-17',
    phone: '0916998877',
    registeredAt: dayjs().subtract(6, 'day').toISOString(),
    isActive: true,
  },
  {
    userId: 12,
    email: 'dangquocdat@example.com',
    fullName: 'Đặng Quốc Đạt',
    patientCode: 'BN011044',
    dateOfBirth: '1971-12-09',
    phone: '0905664433',
    registeredAt: dayjs().subtract(4, 'day').toISOString(),
    isActive: false,
  },
  {
    userId: 13,
    email: 'phamhoanganh@example.com',
    fullName: null,
    patientCode: null,
    dateOfBirth: null,
    phone: null,
    registeredAt: dayjs().subtract(2, 'day').toISOString(),
    isActive: true,
  },
  {
    userId: 14,
    email: 'ngokhanhvy@example.com',
    fullName: null,
    patientCode: null,
    dateOfBirth: null,
    phone: null,
    registeredAt: dayjs().subtract(1, 'day').toISOString(),
    isActive: true,
  },
  {
    userId: 15,
    email: 'truongvantu@example.com',
    fullName: 'Trương Văn Tú',
    patientCode: 'BN012890',
    dateOfBirth: '1958-04-29',
    phone: '0911223355',
    registeredAt: dayjs().subtract(3, 'day').toISOString(),
    isActive: false,
  },
];

// ============================================================================
// Seeded Paid Appointments & Payments (A2, A6 — strictly no patient names)
// ============================================================================

interface SeedBookingRecord {
  id: number;
  date: string;
  timeSlot: TimeSlot;
  specialtyId: number;
  doctorId: number;
  patientId?: number;
  patientCode: string;
  hasInsurance?: boolean;
  price: number;
  packageSlug?: string;
  status: AdminAppointmentRowStatus;
  paymentStatus: PaymentStatus;
  paidAt: string;
}

const SEED_BOOKING_IDS = new Set<number>();
const initialSeedStatusById = new Map<number, AdminAppointmentRowStatus>();

function buildSeedBookings(): SeedBookingRecord[] {
  const today = todayVN();
  const findDoc = (id: number) =>
    doctorAccounts.find((d) => d.doctorId === id) ?? doctorAccounts[0];

  const rows: {
    id: number;
    dayOffset: number;
    slot: TimeSlot;
    doctorId: number;
    patientCode: string;
    priceOverride?: number;
    status: AdminAppointmentRowStatus;
    paymentStatus: PaymentStatus;
  }[] = [
    {
      id: 55450,
      dayOffset: 0,
      slot: '07:00',
      doctorId: 1,
      patientCode: 'BN000002',
      status: 'COMPLETED',
      paymentStatus: 'PAID',
    },
    {
      id: 55451,
      dayOffset: 0,
      slot: '07:00',
      doctorId: 1,
      patientCode: 'BN000003',
      status: 'NO_SHOW',
      paymentStatus: 'PAID',
    },
    {
      id: 55452,
      dayOffset: 0,
      slot: '07:00',
      doctorId: 7,
      patientCode: 'BN006730',
      status: 'CANCELLED',
      paymentStatus: 'REFUNDED',
    },
    {
      id: 55453,
      dayOffset: 0,
      slot: '07:00',
      doctorId: 9,
      patientCode: 'BN014209',
      status: 'COMPLETED',
      paymentStatus: 'PAID',
    },
    {
      id: 55454,
      dayOffset: 0,
      slot: '07:00',
      doctorId: 11,
      patientCode: 'BN002918',
      priceOverride: 250000,
      status: 'NO_SHOW',
      paymentStatus: 'PAID',
    },
    {
      id: 55455,
      dayOffset: 0,
      slot: '09:00',
      doctorId: 1,
      patientCode: 'BN000001',
      status: 'IN_PROGRESS',
      paymentStatus: 'PAID',
    },
    {
      id: 55456,
      dayOffset: 0,
      slot: '09:00',
      doctorId: 11,
      patientCode: 'BN004812',
      status: 'ARRIVED',
      paymentStatus: 'PAID',
    },
    {
      id: 55457,
      dayOffset: 0,
      slot: '09:00',
      doctorId: 5,
      patientCode: 'BN009215',
      status: 'WAITING',
      paymentStatus: 'PAID',
    },
    {
      id: 55458,
      dayOffset: 0,
      slot: '13:00',
      doctorId: 1,
      patientCode: 'BN000006',
      status: 'WAITING',
      paymentStatus: 'PAID',
    },
    {
      id: 55459,
      dayOffset: 1,
      slot: '07:00',
      doctorId: 1,
      patientCode: 'BN000002',
      status: 'WAITING',
      paymentStatus: 'PAID',
    },
    {
      id: 55460,
      dayOffset: 1,
      slot: '09:00',
      doctorId: 3,
      patientCode: 'BN011044',
      status: 'WAITING',
      paymentStatus: 'PAID',
    },
    {
      id: 55461,
      dayOffset: 2,
      slot: '09:00',
      doctorId: 9,
      patientCode: 'BN000004',
      status: 'WAITING',
      paymentStatus: 'PAID',
    },
    {
      id: 55462,
      dayOffset: 3,
      slot: '13:00',
      doctorId: 11,
      patientCode: 'BN000005',
      status: 'WAITING',
      paymentStatus: 'PAID',
    },
    {
      id: 55463,
      dayOffset: -1,
      slot: '09:00',
      doctorId: 1,
      patientCode: 'BN000001',
      status: 'COMPLETED',
      paymentStatus: 'PAID',
    },
    {
      id: 55464,
      dayOffset: -2,
      slot: '07:00',
      doctorId: 3,
      patientCode: 'BN000004',
      priceOverride: 130000,
      status: 'COMPLETED',
      paymentStatus: 'PAID',
    },
    {
      id: 55465,
      dayOffset: -3,
      slot: '15:00',
      doctorId: 5,
      patientCode: 'BN000005',
      status: 'COMPLETED',
      paymentStatus: 'PAID',
    },
    {
      id: 55466,
      dayOffset: -4,
      slot: '09:00',
      doctorId: 7,
      patientCode: 'BN006730',
      status: 'CANCELLED',
      paymentStatus: 'REFUNDED',
    },
    {
      id: 55467,
      dayOffset: -5,
      slot: '09:00',
      doctorId: 1,
      patientCode: 'BN000001',
      status: 'COMPLETED',
      paymentStatus: 'PAID',
    },
    {
      id: 55468,
      dayOffset: -6,
      slot: '13:00',
      doctorId: 9,
      patientCode: 'BN014209',
      status: 'COMPLETED',
      paymentStatus: 'PAID',
    },
    {
      id: 55469,
      dayOffset: -8,
      slot: '07:00',
      doctorId: 11,
      patientCode: 'BN004812',
      priceOverride: 250000,
      status: 'COMPLETED',
      paymentStatus: 'PAID',
    },
    {
      id: 55470,
      dayOffset: -10,
      slot: '09:00',
      doctorId: 3,
      patientCode: 'BN000006',
      status: 'COMPLETED',
      paymentStatus: 'PAID',
    },
    {
      id: 55471,
      dayOffset: -12,
      slot: '13:00',
      doctorId: 1,
      patientCode: 'BN000003',
      status: 'COMPLETED',
      paymentStatus: 'PAID',
    },
    {
      id: 55472,
      dayOffset: -15,
      slot: '07:00',
      doctorId: 5,
      patientCode: 'BN009215',
      status: 'NO_SHOW',
      paymentStatus: 'PAID',
    },
    {
      id: 55473,
      dayOffset: -18,
      slot: '09:00',
      doctorId: 7,
      patientCode: 'BN002918',
      status: 'COMPLETED',
      paymentStatus: 'PAID',
    },
    {
      id: 55474,
      dayOffset: -22,
      slot: '15:00',
      doctorId: 11,
      patientCode: 'BN011044',
      status: 'COMPLETED',
      paymentStatus: 'PAID',
    },
  ];

  return rows.map((r) => {
    const doc = findDoc(r.doctorId);
    const spec = specialtyState.get(doc.specialtyId)!;
    let date = addDays(today, r.dayOffset);
    // Bảo đảm mọi ngày seed không rơi vào Thứ 7 / CN
    const dow = dayjs(date).day();
    if (dow === 6) date = addDays(date, 2);
    else if (dow === 0) date = addDays(date, 1);

    const paidAt = dayjs(date)
      .subtract(1, 'day')
      .hour(10 + (r.id % 8))
      .minute((r.id * 7) % 60)
      .toISOString();

    return {
      id: r.id,
      date,
      timeSlot: r.slot,
      specialtyId: doc.specialtyId,
      doctorId: doc.doctorId,
      patientCode: r.patientCode,
      price: r.priceOverride ?? spec.price,
      status: r.status,
      paymentStatus: r.paymentStatus,
      paidAt,
    };
  });
}

const adminBookings: SeedBookingRecord[] = buildSeedBookings();
for (const b of adminBookings) {
  SEED_BOOKING_IDS.add(b.id);
  initialSeedStatusById.set(b.id, b.status);
}

// ============================================================================
// Cross-Flow Sync Helpers (Patient <-> Doctor <-> Admin)
// ============================================================================

export function findDoctorAccountByUserMock(user: User | null | undefined) {
  if (!user || user.role !== 'DOCTOR') return doctorAccounts[0];
  const email = user.email.trim().toLowerCase();
  return (
    doctorAccounts.find((d) => d.userId === user.id || d.email.toLowerCase() === email) ??
    doctorAccounts[0]
  );
}

export function getDoctorSpecialtyInfoMock(specialtyId: number) {
  const spec = specialtyState.get(specialtyId);
  return {
    id: specialtyId,
    name: spec?.name ?? 'Tiêu hóa',
    price: spec?.price ?? 150000,
  };
}

export function getAuditActorForUserMock(user: User | null | undefined): {
  userId: number;
  name: string;
  role: Role;
  subtitle: string;
} {
  if (!user || user.role === 'ADMIN') {
    return { userId: 99, name: 'Quản trị viên', role: 'ADMIN', subtitle: 'Quản trị hệ thống' };
  }
  if (user.role === 'DOCTOR') {
    const doc = findDoctorAccountByUserMock(user);
    const specName = specialtyState.get(doc.specialtyId)?.name ?? 'Đa khoa';
    return {
      userId: doc.userId,
      name: `${doc.title} ${doc.fullName}`,
      role: 'DOCTOR',
      subtitle: `Bác sĩ · ${specName}`,
    };
  }
  const email = user.email.trim().toLowerCase();
  const pat = patientAccounts.find((p) => p.userId === user.id || p.email.toLowerCase() === email);
  const code = pat?.patientCode ?? 'BN000001';
  return {
    userId: pat?.userId ?? user.id,
    name: code,
    role: 'PATIENT',
    subtitle: `Bệnh nhân · ${code}`,
  };
}

function mapVisitStatusToAdminRow(visitStatus: VisitStatus | null): AdminAppointmentRowStatus {
  if (visitStatus === 'ARRIVED') return 'ARRIVED';
  if (visitStatus === 'IN_PROGRESS') return 'IN_PROGRESS';
  if (visitStatus === 'COMPLETED') return 'COMPLETED';
  if (visitStatus === 'NO_SHOW') return 'NO_SHOW';
  return 'WAITING';
}

export function syncAppointmentToAdminMock(appt: Appointment, packageSlug?: string) {
  // Quy tắc 5.44: A2 & A6 chỉ hiển thị phiếu đã/sau thanh toán (PAID hoặc CANCELLED sau khi PAID).
  if (appt.status === 'PENDING_PAYMENT') return;
  if (appt.status === 'CANCELLED' && appt.payment?.status !== 'REFUNDED') return;

  const nextStatus: AdminAppointmentRowStatus =
    appt.status === 'CANCELLED' ? 'CANCELLED' : mapVisitStatusToAdminRow(appt.visitStatus);
  const nextPayStatus: PaymentStatus =
    appt.status === 'CANCELLED' || appt.payment?.status === 'REFUNDED' ? 'REFUNDED' : 'PAID';
  const paidAt = appt.payment?.paidAt ?? appt.createdAt;

  const existing = adminBookings.find((b) => b.id === appt.id);
  if (existing) {
    existing.date = appt.date;
    existing.timeSlot = appt.timeSlot;
    existing.specialtyId = appt.specialty.id;
    existing.doctorId = appt.doctor.id;
    existing.patientCode = appt.patient.patientCode;
    existing.hasInsurance = appt.hasInsurance;
    existing.price = appt.price;
    if (packageSlug) existing.packageSlug = packageSlug;
    existing.status = nextStatus;
    existing.paymentStatus = nextPayStatus;
    existing.paidAt = paidAt;
    return;
  }

  adminBookings.unshift({
    id: appt.id,
    date: appt.date,
    timeSlot: appt.timeSlot,
    specialtyId: appt.specialty.id,
    doctorId: appt.doctor.id,
    patientId: 1,
    patientCode: appt.patient.patientCode,
    hasInsurance: appt.hasInsurance,
    price: appt.price,
    packageSlug,
    status: nextStatus,
    paymentStatus: nextPayStatus,
    paidAt,
  });
}

const syncedVisitOverlays = new Map<number, { visitStatus: VisitStatus; hasResult?: boolean }>();

export function getSyncedVisitOverlayMock(appointmentId: number) {
  return syncedVisitOverlays.get(appointmentId);
}

export function syncDoctorVisitStatusToAdminMock(
  appointmentId: number,
  visitStatus: VisitStatus,
  patientCode?: string,
  doctorId?: number,
  timeSlot?: TimeSlot,
  hasResult?: boolean,
) {
  const prevOverlay = syncedVisitOverlays.get(appointmentId);
  syncedVisitOverlays.set(appointmentId, {
    visitStatus,
    hasResult: hasResult ?? prevOverlay?.hasResult,
  });
  const mapped = mapVisitStatusToAdminRow(visitStatus);
  const direct = adminBookings.find((b) => b.id === appointmentId);
  if (direct) {
    if (direct.status !== 'CANCELLED') {
      direct.status = mapped;
    }
    return;
  }
  if (patientCode && doctorId) {
    const today = todayVN();
    const matched = adminBookings.find(
      (b) =>
        b.date === today &&
        b.doctorId === doctorId &&
        b.patientCode === patientCode &&
        (!timeSlot || b.timeSlot === timeSlot) &&
        b.status !== 'CANCELLED',
    );
    if (matched) {
      matched.status = mapped;
    }
  }
}

export function getLiveBookedVisitsForDoctorMock(doctorId: number, date: string) {
  return adminBookings.filter(
    (b) =>
      b.doctorId === doctorId &&
      b.date === date &&
      b.paymentStatus === 'PAID' &&
      b.status !== 'CANCELLED' &&
      !SEED_BOOKING_IDS.has(b.id),
  );
}

export function syncPatientProfileToAdminMock(profile: {
  email: string;
  fullName: string;
  patientCode: string;
  dateOfBirth: string;
  phone: string;
}) {
  const email = profile.email.trim().toLowerCase();
  const pat = patientAccounts.find((p) => p.email.toLowerCase() === email) ?? patientAccounts[0];
  if (!pat) return;
  pat.fullName = profile.fullName;
  pat.patientCode = profile.patientCode;
  pat.dateOfBirth = profile.dateOfBirth;
  pat.phone = profile.phone;
}

// ============================================================================
// Audit Logs (A7 + MR10 — strictly metadata only, ZERO clinical content)
// ============================================================================

let nextAuditId = 200;
const auditLogs: AdminAuditLogItem[] = [
  {
    id: 112,
    createdAt: dayjs().subtract(15, 'minute').toISOString(),
    group: 'RECORD',
    actor: {
      userId: 1001,
      name: 'BS. Nguyễn Văn An',
      role: 'DOCTOR',
      subtitle: 'Bác sĩ · Tiêu hóa',
    },
    action: 'PUBLISH_VERSION',
    targetLabel: 'Hồ sơ HS-2041 · v2 (Công bố)',
  },
  {
    id: 111,
    createdAt: dayjs().subtract(28, 'minute').toISOString(),
    group: 'RECORD',
    actor: {
      userId: 1001,
      name: 'BS. Nguyễn Văn An',
      role: 'DOCTOR',
      subtitle: 'Bác sĩ · Tiêu hóa',
    },
    action: 'APPROVE_AMENDMENT',
    targetLabel: 'Yêu cầu hiệu chỉnh REQ-018 · HS-2041',
  },
  {
    id: 110,
    createdAt: dayjs().subtract(45, 'minute').toISOString(),
    group: 'RECORD',
    actor: { userId: 1, name: 'BN000001', role: 'PATIENT', subtitle: 'Bệnh nhân · BN000001' },
    action: 'CREATE_AMENDMENT',
    targetLabel: 'Yêu cầu hiệu chỉnh REQ-018 · HS-2041 v1',
  },
  {
    id: 109,
    createdAt: dayjs().subtract(90, 'minute').toISOString(),
    group: 'RECORD',
    actor: {
      userId: 1001,
      name: 'BS. Nguyễn Văn An',
      role: 'DOCTOR',
      subtitle: 'Bác sĩ · Tiêu hóa',
    },
    action: 'COMPLETE_RECORD',
    targetLabel: 'Lượt khám LK-2026-055450 · BN000002',
  },
  {
    id: 108,
    createdAt: dayjs().subtract(2, 'hour').toISOString(),
    group: 'RECORD',
    actor: {
      userId: 1001,
      name: 'BS. Nguyễn Văn An',
      role: 'DOCTOR',
      subtitle: 'Bác sĩ · Tiêu hóa',
    },
    action: 'OPEN_PATIENT_RECORD',
    targetLabel: 'Hồ sơ bệnh nhân BN000001',
  },
  {
    id: 107,
    createdAt: dayjs().subtract(3, 'hour').toISOString(),
    group: 'CATALOG',
    actor: { userId: 99, name: 'Quản trị viên', role: 'ADMIN', subtitle: 'Quản trị hệ thống' },
    action: 'UPDATE_CATALOG',
    targetLabel: 'Chuyên khoa Thần kinh (cập nhật giá niêm yết)',
  },
  {
    id: 106,
    createdAt: dayjs().subtract(5, 'hour').toISOString(),
    group: 'ACCOUNT',
    actor: { userId: 99, name: 'Quản trị viên', role: 'ADMIN', subtitle: 'Quản trị hệ thống' },
    action: 'LOCK_ACCOUNT',
    targetLabel: 'Tài khoản dangquocdat@example.com',
  },
  {
    id: 105,
    createdAt: dayjs().subtract(1, 'day').toISOString(),
    group: 'CATALOG',
    actor: { userId: 99, name: 'Quản trị viên', role: 'ADMIN', subtitle: 'Quản trị hệ thống' },
    action: 'UPDATE_ARTICLE',
    targetLabel: 'Bài viết BV-01 · Bảo vệ niêm mạc dạ dày (Đã xuất bản)',
  },
  {
    id: 104,
    createdAt: dayjs().subtract(2, 'day').toISOString(),
    group: 'ACCOUNT',
    actor: { userId: 99, name: 'Quản trị viên', role: 'ADMIN', subtitle: 'Quản trị hệ thống' },
    action: 'CREATE_DOCTOR',
    targetLabel: 'Bác sĩ Giang Văn Lợi · Khoa Thần kinh',
  },
  {
    id: 103,
    createdAt: dayjs().subtract(3, 'day').toISOString(),
    group: 'RECORD',
    actor: {
      userId: 1003,
      name: 'BS. Lê Hoàng Cường',
      role: 'DOCTOR',
      subtitle: 'Bác sĩ · Nội tiết',
    },
    action: 'CREATE_RECORD',
    targetLabel: 'Lượt khám LK-2026-055464 · BN000004',
  },
  {
    id: 102,
    createdAt: dayjs().subtract(4, 'day').toISOString(),
    group: 'ACCOUNT',
    actor: { userId: 99, name: 'Quản trị viên', role: 'ADMIN', subtitle: 'Quản trị hệ thống' },
    action: 'UNLOCK_ACCOUNT',
    targetLabel: 'Tài khoản vohoangnam@example.com',
  },
  {
    id: 101,
    createdAt: dayjs().subtract(5, 'day').toISOString(),
    group: 'ACCOUNT',
    actor: { userId: 99, name: 'Quản trị viên', role: 'ADMIN', subtitle: 'Quản trị hệ thống' },
    action: 'LOGIN',
    targetLabel: 'Tài khoản admin@serelle.test',
  },
];

function groupForAction(action: AdminAuditAction): AdminAuditGroup {
  if (
    action === 'LOGIN' ||
    action === 'LOCK_ACCOUNT' ||
    action === 'UNLOCK_ACCOUNT' ||
    action === 'CREATE_DOCTOR'
  ) {
    return 'ACCOUNT';
  }
  if (action === 'UPDATE_CATALOG' || action === 'UPDATE_ARTICLE') return 'CATALOG';
  return 'RECORD';
}

export function writeAuditMock(
  actor: { userId: number; name: string; role: Role; subtitle: string },
  action: AdminAuditAction,
  targetLabel: string,
) {
  auditLogs.unshift({
    id: nextAuditId++,
    createdAt: new Date().toISOString(),
    group: groupForAction(action),
    actor,
    action,
    targetLabel,
  });
}

// ============================================================================
// Health Articles Store (MR11 + public P18 sync)
// ============================================================================

let nextArticleId = 50;

function findSpecialtyIdByName(name: string): number {
  for (const [id, spec] of specialtyState.entries()) {
    if (spec.name.toLowerCase() === name.trim().toLowerCase()) return id;
  }
  return 1;
}

const articleStore: AdminArticleItem[] = [
  {
    id: 49,
    slug: 'luu-y-truoc-noi-soi-dai-trang-gay-me',
    title: 'Lưu ý làm sạch đường ruột và nhịn ăn trước nội soi đại tràng gây mê',
    excerpt:
      'Hướng dẫn từng bước ăn nhẹ trước 24 giờ, uống thuốc xổ đúng khung giờ và sắp xếp người nhà đi cùng sau nội soi.',
    content:
      '## 1. Chế độ ăn 24 giờ trước nội soi\n\nTránh rau xanh nhiều xơ, hạt nhỏ và trái cây có vỏ đậm màu. Ưu tiên cháo trắng, súp lọc trong.\n\n## 2. Nhịn ăn và nhịn uống hoàn toàn trước gây mê\n\nNgưng uống nước lọc tối thiểu 2–4 giờ trước thủ thuật theo hướng dẫn của điều dưỡng tiếp nhận.',
    coverImageUrl: '/images/specialty-detail/gan-tuy-mat-overview.webp',
    specialtyId: 1,
    specialtyName: 'Tiêu hóa',
    category: 'Chuẩn bị khám',
    readingMinutes: 4,
    isFeatured: false,
    status: 'DRAFT',
    publishedAt: dayjs().subtract(1, 'day').toISOString(),
    updatedAt: dayjs().subtract(2, 'hour').toISOString(),
  },
  ...HEALTH_ARTICLES_CATALOG.map((item, idx) => ({
    id: idx + 1,
    slug: item.slug,
    title: item.title,
    excerpt: item.excerpt,
    content: item.content,
    coverImageUrl: item.coverImageUrl,
    specialtyId: findSpecialtyIdByName(item.specialtyName),
    specialtyName: item.specialtyName,
    category: item.category,
    readingMinutes: item.readingMinutes,
    isFeatured: item.isFeatured,
    status: 'PUBLISHED' as ArticlePublishStatus,
    publishedAt: item.publishedAt,
    updatedAt: item.publishedAt,
  })),
];

export function getPublishedArticlesPublicMock(): HealthArticleItem[] {
  return articleStore
    .filter((a) => a.status === 'PUBLISHED')
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .map((a) => ({
      slug: a.slug,
      title: a.title,
      excerpt: a.excerpt,
      content: a.content,
      coverImageUrl: a.coverImageUrl,
      specialtyName: specialtyState.get(a.specialtyId)?.name ?? a.specialtyName,
      readingMinutes: a.readingMinutes,
      isFeatured: a.isFeatured,
      publishedAt: a.publishedAt,
      category: a.category,
      authorLabel: `Chuyên khoa ${specialtyState.get(a.specialtyId)?.name ?? a.specialtyName} · SERELLE`,
    }));
}

// ============================================================================
// Sync helpers for Booking & Auth Guards (5.38, 5.39, 5.40)
// ============================================================================

export function getLiveSpecialtiesMock(): Specialty[] {
  return MOCK_SPECIALTIES.filter((s) => specialtyState.get(s.id)?.isActive !== false).map((s) => {
    const state = specialtyState.get(s.id)!;
    const activeDoctors = doctorAccounts
      .filter((d) => d.specialtyId === s.id && d.isActive && d.isAcceptingBookings)
      .map((d) => ({
        id: d.doctorId,
        fullName: d.fullName,
        title: d.title,
        room: d.room,
      }));
    return {
      ...s,
      name: state.name,
      shortDescription: state.shortDescription,
      note: state.note,
      price: state.price,
      doctors: activeDoctors,
    };
  });
}

export function getLiveDoctorsBySpecialtyMock(specialtyId: number): DoctorCard[] {
  const spec = specialtyState.get(specialtyId);
  if (!spec || !spec.isActive) return [];
  return doctorAccounts
    .filter((d) => d.specialtyId === specialtyId && d.isActive && d.isAcceptingBookings)
    .map((d) => ({
      id: d.doctorId,
      fullName: d.fullName,
      title: d.title,
      avatarUrl: d.avatarUrl,
      room: d.room,
      floor: d.floor,
      experience: d.experience,
      scopeText: d.scopeText,
      tags: d.tags,
      price: spec.price,
    }));
}

export function findLiveProviderMock(doctorId: number) {
  const doc = doctorAccounts.find((d) => d.doctorId === doctorId);
  if (!doc) return undefined;
  const spec = specialtyState.get(doc.specialtyId);
  const baseSpec = MOCK_SPECIALTIES.find((s) => s.id === doc.specialtyId);
  if (!spec || !baseSpec) return undefined;
  return {
    specialty: {
      ...baseSpec,
      name: spec.name,
      shortDescription: spec.shortDescription,
      note: spec.note,
      price: spec.price,
    },
    doctor: {
      id: doc.doctorId,
      fullName: doc.fullName,
      title: doc.title,
      avatarUrl: doc.avatarUrl,
      room: doc.room,
      floor: doc.floor,
      experience: doc.experience,
      scopeText: doc.scopeText,
      tags: doc.tags,
      price: spec.price,
    },
    isAccepting: spec.isActive && doc.isActive && doc.isAcceptingBookings,
  };
}

export function resolveMockLoginUser(emailRaw: string, password: string): User {
  const email = emailRaw.trim().toLowerCase();
  if (!email || !password || password.length < 6) {
    throw createMockApiError(400, 'VALIDATION_ERROR', 'Email hoặc mật khẩu chưa hợp lệ.');
  }

  if (email === 'admin@serelle.test') {
    if (password !== 'serelle123') throw createMockApiError(401, 'INVALID_CREDENTIALS');
    const admin: User = {
      id: 99,
      email,
      role: 'ADMIN',
      fullName: 'Quản trị viên',
      avatarUrl: null,
      hasProfile: true,
    };
    writeAuditMock(
      { userId: 99, name: 'Quản trị viên', role: 'ADMIN', subtitle: 'Quản trị hệ thống' },
      'LOGIN',
      `Tài khoản ${email}`,
    );
    return admin;
  }

  // Kiểm tra tài khoản bác sĩ theo danh sách bác sĩ thật (bao gồm tài khoản mới tạo ở A5)
  const matchedDoc = doctorAccounts.find((d) => d.email.toLowerCase() === email);
  if (matchedDoc) {
    if (password !== matchedDoc.password) {
      throw createMockApiError(401, 'INVALID_CREDENTIALS');
    }
    if (!matchedDoc.isActive) {
      throw createMockApiError(
        403,
        'ACCOUNT_LOCKED',
        'Tài khoản đã bị khóa. Liên hệ phòng khám để được hỗ trợ.',
      );
    }
    const specName = specialtyState.get(matchedDoc.specialtyId)?.name ?? 'Đa khoa';
    writeAuditMock(
      {
        userId: matchedDoc.userId,
        name: `${matchedDoc.title} ${matchedDoc.fullName}`,
        role: 'DOCTOR',
        subtitle: `Bác sĩ · ${specName}`,
      },
      'LOGIN',
      `Tài khoản ${email}`,
    );
    return {
      id: matchedDoc.userId,
      email: matchedDoc.email,
      role: 'DOCTOR',
      fullName: `${matchedDoc.title} ${matchedDoc.fullName}`,
      avatarUrl: matchedDoc.avatarUrl,
      hasProfile: true,
    };
  }

  // Tài khoản bệnh nhân
  const matchedPatient = patientAccounts.find((p) => p.email.toLowerCase() === email);
  if (!matchedPatient || password !== 'serelle123')
    throw createMockApiError(401, 'INVALID_CREDENTIALS');
  if (!matchedPatient.isActive) {
    throw createMockApiError(
      403,
      'ACCOUNT_LOCKED',
      'Tài khoản đã bị khóa. Liên hệ phòng khám để được hỗ trợ.',
    );
  }
  const userObj: User = {
    id: matchedPatient?.userId ?? 1,
    email,
    role: 'PATIENT',
    fullName: matchedPatient?.fullName ?? 'Nguyễn Thị Hoa',
    avatarUrl: null,
    hasProfile: matchedPatient ? Boolean(matchedPatient.fullName) : true,
  };
  writeAuditMock(
    {
      userId: userObj.id,
      name: matchedPatient?.patientCode ?? 'BN000001',
      role: 'PATIENT',
      subtitle: `Bệnh nhân · ${matchedPatient?.patientCode ?? 'BN000001'}`,
    },
    'LOGIN',
    `Tài khoản ${email}`,
  );
  return userObj;
}

export function checkActiveSessionLockedMock(user: User): boolean {
  if (user.role === 'ADMIN') return false;
  const email = user.email.toLowerCase();
  if (user.role === 'DOCTOR') {
    const doc = doctorAccounts.find((d) => d.email.toLowerCase() === email || d.userId === user.id);
    return doc ? !doc.isActive : false;
  }
  const pat = patientAccounts.find((p) => p.email.toLowerCase() === email || p.userId === user.id);
  return pat ? !pat.isActive : false;
}

// ============================================================================
// Period & Date Helpers (5.42)
// ============================================================================

function resolvePeriodRange(
  period: string | null,
  fromParam?: string | null,
  toParam?: string | null,
) {
  const today = todayVN();
  if (period === 'CUSTOM' && fromParam && toParam) {
    if (fromParam > toParam) {
      throw createMockApiError(
        400,
        'VALIDATION_ERROR',
        'Ngày bắt đầu không được lớn hơn ngày kết thúc.',
      );
    }
    return { from: fromParam, to: toParam };
  }
  if (period === 'MONTH') {
    return {
      from: dayjs(today).startOf('month').format('YYYY-MM-DD'),
      to: dayjs(today).endOf('month').format('YYYY-MM-DD'),
    };
  }
  if (period === 'NEXT_WEEK') {
    const nextMon = addDays(mondayOf(today), 7);
    return { from: nextMon, to: addDays(nextMon, 6) };
  }
  if (period === 'LAST_7_DAYS') {
    return { from: addDays(today, -6), to: today };
  }
  if (period === 'LAST_30_DAYS') {
    return { from: addDays(today, -29), to: today };
  }
  if (period === 'TODAY') {
    return { from: today, to: today };
  }
  const mon = mondayOf(today);
  return { from: mon, to: addDays(mon, 6) };
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function paginateItems<T>(all: T[], pageParam: string | null, pageSize: number) {
  const page = Math.max(1, Number.parseInt(pageParam ?? '1', 10) || 1);
  const start = (page - 1) * pageSize;
  return {
    items: all.slice(start, start + pageSize),
    page,
    pageSize,
    total: all.length,
  };
}

// ============================================================================
// A1 · Thống kê Tổng quan (/api/admin/stats/*)
// ============================================================================

export function getAdminStatsCapacityMock(period: string | null): AdminStatsCapacity {
  const range = resolvePeriodRange(period === 'MONTH' ? 'MONTH' : 'WEEK');
  const acceptingDoctors = doctorAccounts.filter(
    (d) =>
      d.isActive && d.isAcceptingBookings && specialtyState.get(d.specialtyId)?.isActive !== false,
  ).length;
  // Đếm ngày Thứ 2..Thứ 6 trong kỳ
  let weekdays = 0;
  let cursor = range.from;
  while (cursor <= range.to) {
    const d = dayjs(cursor).day();
    if (d >= 1 && d <= 5) weekdays += 1;
    cursor = addDays(cursor, 1);
  }
  const capacity = acceptingDoctors * 4 * weekdays * SLOT_CAPACITY;
  const liveDelta = adminBookings.reduce((delta, b) => {
    if (b.date < range.from || b.date > range.to) return delta;
    if (!SEED_BOOKING_IDS.has(b.id)) {
      return b.paymentStatus === 'PAID' && b.status !== 'CANCELLED' ? delta + 1 : delta;
    }
    const initialStatus = initialSeedStatusById.get(b.id);
    if (initialStatus !== 'CANCELLED' && b.status === 'CANCELLED') return delta - 1;
    return delta;
  }, 0);
  const baseBooked = Math.max(0, (period === 'MONTH' ? 1482 : 418) + liveDelta);
  const rate = capacity > 0 ? round1((baseBooked / capacity) * 100) : 0;

  return {
    from: range.from,
    to: range.to,
    booked: baseBooked,
    capacity,
    rate,
    bookedChange: period === 'MONTH' ? 8.4 : 6.2,
    capacityChange: 0,
    acceptingDoctors,
  };
}

export function getAdminStatsPatientsMock(period: string | null): AdminStatsPatients {
  const declared = patientAccounts.filter((p) => Boolean(p.fullName)).length;
  const totalProfiles = 18445 + declared;
  const newProfiles = (period === 'LAST_30_DAYS' ? 214 : 58) + Math.max(0, declared - 13);
  return { totalProfiles, newProfiles };
}

export function getAdminStatsReturnRateMock(period: string | null): AdminStatsReturnRate {
  const liveDelta = adminBookings.reduce((delta, b) => {
    if (!SEED_BOOKING_IDS.has(b.id) && b.paymentStatus === 'PAID' && b.status !== 'CANCELLED') {
      return delta + 1;
    }
    return delta;
  }, 0);
  const baseReturn = period === 'LAST_30_DAYS' ? 512 : 142;
  const baseTotal = (period === 'LAST_30_DAYS' ? 1482 : 418) + liveDelta;
  return {
    returnVisits: baseReturn,
    totalVisits: baseTotal,
    rate: baseTotal > 0 ? round1((baseReturn / baseTotal) * 100) : 0,
    updatedAt: new Date().toISOString(),
  };
}

export function getAdminVisitsByMonthMock(yearParam: string | null): AdminVisitsByMonth {
  const currentYear = dayjs(todayVN()).year();
  const year = Number(yearParam) || currentYear;
  const isCurrentYear = year === currentYear;
  const currentMonth = dayjs(todayVN()).month() + 1;

  const baseCompleted = [980, 1040, 1185, 1120, 1245, 1310, 1290, 1360, 1410, 1495, 1520, 1482];
  const baseCancelled = [68, 74, 82, 79, 88, 91, 84, 96, 98, 104, 108, 102];

  const months = Array.from({ length: 12 }, (_, idx) => {
    const m = idx + 1;
    if (isCurrentYear && m > currentMonth) {
      return { month: m, completed: 0, cancelled: 0 };
    }
    const factor = isCurrentYear ? 1 : 0.89;
    return {
      month: m,
      completed: Math.round(baseCompleted[idx] * factor),
      cancelled: Math.round(baseCancelled[idx] * factor),
    };
  });

  const totalCompleted = months.reduce((s, m) => s + m.completed, 0);
  const totalCancelled = months.reduce((s, m) => s + m.cancelled, 0);
  return {
    year,
    months,
    totalCompleted,
    totalCancelled,
    completedChange: isCurrentYear ? 12.4 : -4.2,
    cancelledChange: isCurrentYear ? -3.1 : 1.8,
  };
}

export function getAdminVisitsBySpecialtyMock(period: string | null): AdminSpecialtyVisitStat[] {
  const mult = period === 'LAST_30_DAYS' ? 3.4 : 1;
  const range = resolvePeriodRange(period === 'LAST_30_DAYS' ? 'LAST_30_DAYS' : 'LAST_7_DAYS');
  const baseCounts: Record<number, { booked: number; completed: number }> = {
    1: { booked: 108, completed: 97 },
    2: { booked: 74, completed: 68 },
    3: { booked: 66, completed: 61 },
    4: { booked: 58, completed: 52 },
    5: { booked: 62, completed: 57 },
    6: { booked: 50, completed: 44 },
  };
  return MOCK_SPECIALTIES.map((s) => {
    const state = specialtyState.get(s.id)!;
    const base = baseCounts[s.id] ?? { booked: 45, completed: 40 };
    const extraBooked = adminBookings.filter(
      (b) =>
        b.specialtyId === s.id &&
        !SEED_BOOKING_IDS.has(b.id) &&
        b.paymentStatus === 'PAID' &&
        b.status !== 'CANCELLED' &&
        b.date >= range.from &&
        b.date <= range.to,
    ).length;
    const extraCompleted = adminBookings.filter((b) => {
      if (b.specialtyId !== s.id || b.date < range.from || b.date > range.to) return false;
      if (!SEED_BOOKING_IDS.has(b.id)) return b.status === 'COMPLETED';
      return initialSeedStatusById.get(b.id) !== 'COMPLETED' && b.status === 'COMPLETED';
    }).length;

    return {
      specialtyId: s.id,
      name: state.name,
      booked: Math.round(base.booked * mult) + extraBooked,
      completed: Math.round(base.completed * mult) + extraCompleted,
    };
  });
}

export function getAdminUpcomingStatsMock(period: string | null): AdminUpcomingItem[] {
  const today = todayVN();
  const sunThisWeek = addDays(mondayOf(today), 6);
  const start = period === 'NEXT_WEEK' ? addDays(mondayOf(today), 7) : today;
  const end = period === 'NEXT_WEEK' ? addDays(mondayOf(today), 13) : sunThisWeek;

  // Tổng hợp trực tiếp từ phiếu PAID chưa hủy trong kỳ (spec A1)
  const grouped = new Map<
    string,
    { doctorId: number; specialtyId: number; date: string; count: number }
  >();
  for (const b of adminBookings) {
    if (b.paymentStatus !== 'PAID' || b.status === 'CANCELLED') continue;
    if (b.date < start || b.date > end) continue;
    const key = `${b.doctorId}:${b.date}`;
    const prev = grouped.get(key);
    if (prev) {
      prev.count += 1;
    } else {
      grouped.set(key, {
        doctorId: b.doctorId,
        specialtyId: b.specialtyId,
        date: b.date,
        count: 1,
      });
    }
  }

  // Giữ thêm các mẫu tuần tới khi dữ liệu đặt trước chưa phủ hết NEXT_WEEK
  if (grouped.size === 0 && period === 'NEXT_WEEK') {
    const nextMon = addDays(mondayOf(today), 7);
    const samples = [
      { doctorId: 1, offset: 0, count: 14 },
      { doctorId: 3, offset: 1, count: 11 },
      { doctorId: 11, offset: 2, count: 9 },
    ];
    return samples.map((item) => {
      const doc = doctorAccounts.find((d) => d.doctorId === item.doctorId) ?? doctorAccounts[0];
      return {
        doctor: { id: doc.doctorId, fullName: doc.fullName, title: doc.title },
        specialty: {
          id: doc.specialtyId,
          name: specialtyState.get(doc.specialtyId)?.name ?? 'Đa khoa',
        },
        date: addDays(nextMon, item.offset),
        count: item.count,
      };
    });
  }

  return [...grouped.values()]
    .sort((a, b) => a.date.localeCompare(b.date) || b.count - a.count)
    .slice(0, 3)
    .map((item) => {
      const doc = doctorAccounts.find((d) => d.doctorId === item.doctorId) ?? doctorAccounts[0];
      return {
        doctor: { id: doc.doctorId, fullName: doc.fullName, title: doc.title },
        specialty: {
          id: item.specialtyId,
          name: specialtyState.get(item.specialtyId)?.name ?? 'Đa khoa',
        },
        date: item.date,
        count: item.count,
      };
    });
}

export function getAdminPatientsByWeekMock(weeksParam: string | null): AdminPatientsByWeekItem[] {
  const count = weeksParam === '12' ? 12 : 6;
  const currentMon = mondayOf(todayVN());
  const seriesNew = [212, 228, 240, 231, 255, 268, 246, 262, 274, 281, 276, 276];
  const seriesRet = [104, 112, 118, 121, 129, 136, 128, 134, 139, 145, 141, 142];
  return Array.from({ length: count }, (_, idx) => {
    const offsetWeeks = count - 1 - idx;
    const weekStart = addDays(currentMon, -offsetWeeks * 7);
    const tailIdx = 12 - count + idx;
    return {
      weekStart,
      newVisits: seriesNew[tailIdx] ?? 240,
      returnVisits: seriesRet[tailIdx] ?? 130,
    };
  });
}

export function getAdminAgeGroupsMock(): AdminAgeGroupStat[] {
  return [
    { group: 'OVER_60', count: 3322, percent: 18.0, change: 2.4 },
    { group: '45_60', count: 4430, percent: 24.0, change: 3.1 },
    { group: '30_45', count: 4984, percent: 27.0, change: 1.8 },
    { group: '18_30', count: 4061, percent: 22.0, change: -0.9 },
    { group: 'UNDER_18', count: 1661, percent: 9.0, change: 0.6 },
  ];
}

// ============================================================================
// A2 · Lịch đặt khám (chỉ xem, 8 dòng/trang, không tên bệnh nhân)
// ============================================================================

export function getAdminAppointmentsMock(queryString: string): AdminAppointmentsResponse {
  const params = new URLSearchParams(queryString);
  const statusFilter = params.get('status') ?? 'ALL';
  const period = params.get('period') ?? 'MONTH';
  const specialtyId = Number(params.get('specialtyId') || 0);
  const doctorId = Number(params.get('doctorId') || 0);
  const q = (params.get('q') ?? '').trim().toLowerCase();
  const sort = params.get('sort') ?? 'code';
  const order = params.get('order') === 'asc' ? 'asc' : 'desc';

  const range =
    period === 'ALL'
      ? { from: '2026-01-01', to: '2027-12-31' }
      : resolvePeriodRange(period, params.get('from'), params.get('to'));

  const mapped: AdminAppointmentItem[] = adminBookings.map((b) => {
    const doc = doctorAccounts.find((d) => d.doctorId === b.doctorId) ?? doctorAccounts[0];
    const specName = specialtyState.get(b.specialtyId)?.name ?? 'Đa khoa';
    const year = b.date.slice(0, 4);
    return {
      id: b.id,
      code: `LK-${year}-${String(b.id).padStart(6, '0')}`,
      date: b.date,
      timeSlot: b.timeSlot,
      specialty: { id: b.specialtyId, name: specName },
      doctor: { id: doc.doctorId, fullName: doc.fullName, title: doc.title },
      patientCode: b.patientCode,
      price: b.price,
      status: b.status,
      paymentStatus: b.paymentStatus,
    };
  });

  const scoped = mapped.filter((item) => {
    if (period !== 'ALL' && (item.date < range.from || item.date > range.to)) return false;
    if (specialtyId && item.specialty.id !== specialtyId) return false;
    if (doctorId && item.doctor.id !== doctorId) return false;
    return true;
  });

  const summary = {
    from: range.from,
    to: range.to,
    total: scoped.length,
    totalChange: scoped.length > 0 ? 7.5 : null,
    waiting: scoped.filter(
      (i) => i.status === 'WAITING' || i.status === 'ARRIVED' || i.status === 'IN_PROGRESS',
    ).length,
    completed: scoped.filter((i) => i.status === 'COMPLETED').length,
    noShowOrCancelled: scoped.filter((i) => i.status === 'NO_SHOW' || i.status === 'CANCELLED')
      .length,
  };

  const filtered = scoped.filter((item) => {
    if (statusFilter === 'WAITING') {
      if (item.status !== 'WAITING' && item.status !== 'ARRIVED' && item.status !== 'IN_PROGRESS') {
        return false;
      }
    } else if (statusFilter !== 'ALL' && item.status !== statusFilter) {
      return false;
    }
    if (q) {
      const hitCode = item.code.toLowerCase().includes(q) || String(item.id).includes(q);
      const hitPat = item.patientCode.toLowerCase().includes(q);
      if (!hitCode && !hitPat) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    let cmp: number;
    switch (sort) {
      case 'date':
        cmp = `${a.date} ${a.timeSlot}`.localeCompare(`${b.date} ${b.timeSlot}`);
        break;
      case 'specialty':
        cmp = a.specialty.name.localeCompare(b.specialty.name, 'vi');
        break;
      case 'doctor':
        cmp = a.doctor.fullName.localeCompare(b.doctor.fullName, 'vi');
        break;
      case 'patientCode':
        cmp = a.patientCode.localeCompare(b.patientCode);
        break;
      case 'price':
        cmp = a.price - b.price;
        break;
      case 'status':
        cmp = a.status.localeCompare(b.status);
        break;
      default:
        cmp = a.code.localeCompare(b.code);
        break;
    }
    return order === 'asc' ? cmp : -cmp;
  });

  const paged = paginateItems(filtered, params.get('page'), 8);
  return { summary, ...paged };
}

// ============================================================================
// A3 · Quản lý bệnh nhân & Khóa tài khoản dùng chung
// ============================================================================

export function getAdminPatientsMock(queryString: string): AdminPatientsResponse {
  const params = new URLSearchParams(queryString);
  const status = params.get('status') ?? 'ALL';
  const profile = params.get('profile') ?? 'ALL';
  const q = (params.get('q') ?? '').trim().toLowerCase();

  const summary = {
    total: patientAccounts.length,
    totalChange: 12.5,
    active: patientAccounts.filter((p) => p.isActive).length,
    locked: patientAccounts.filter((p) => !p.isActive).length,
    undeclared: patientAccounts.filter((p) => !p.fullName).length,
  };

  const filtered = patientAccounts
    .filter((p) => {
      if (status === 'ACTIVE' && !p.isActive) return false;
      if (status === 'LOCKED' && p.isActive) return false;
      if (profile === 'DECLARED' && !p.fullName) return false;
      if (profile === 'UNDECLARED' && p.fullName) return false;
      if (q) {
        const hay = [p.fullName ?? '', p.email, p.patientCode ?? ''].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => b.registeredAt.localeCompare(a.registeredAt));

  const paged = paginateItems(filtered, params.get('page'), 8);
  return { summary, ...paged };
}

export function toggleUserLockMock(userId: number, body: unknown): LockUserResponse {
  if (userId === 99) {
    throw createMockApiError(400, 'VALIDATION_ERROR', 'Không thể khóa tài khoản quản trị viên.');
  }
  const locked =
    typeof body === 'object' && body !== null && (body as { locked?: boolean }).locked === true;

  const pat = patientAccounts.find((p) => p.userId === userId);
  if (pat) {
    pat.isActive = !locked;
    writeAuditMock(
      { userId: 99, name: 'Quản trị viên', role: 'ADMIN', subtitle: 'Quản trị hệ thống' },
      locked ? 'LOCK_ACCOUNT' : 'UNLOCK_ACCOUNT',
      `Tài khoản ${pat.email}`,
    );
    return { userId, isActive: pat.isActive };
  }

  const doc = doctorAccounts.find((d) => d.userId === userId);
  if (doc) {
    doc.isActive = !locked;
    // Khóa bác sĩ tự tắt nhận khám; mở khóa KHÔNG tự bật lại (spec 5.38)
    if (locked) {
      doc.isAcceptingBookings = false;
    }
    writeAuditMock(
      { userId: 99, name: 'Quản trị viên', role: 'ADMIN', subtitle: 'Quản trị hệ thống' },
      locked ? 'LOCK_ACCOUNT' : 'UNLOCK_ACCOUNT',
      `Tài khoản ${doc.email}`,
    );
    return { userId, isActive: doc.isActive, isAcceptingBookings: doc.isAcceptingBookings };
  }

  throw createMockApiError(404, 'NOT_FOUND');
}

// ============================================================================
// A4 · Quản lý chuyên khoa
// ============================================================================

export function getAdminSpecialtiesMock(queryString: string): AdminSpecialtiesResponse {
  const params = new URLSearchParams(queryString);
  const accepting = params.get('accepting') ?? 'ALL';

  const allItems: AdminSpecialtyItem[] = MOCK_SPECIALTIES.map((s) => {
    const state = specialtyState.get(s.id)!;
    const docs = doctorAccounts.filter((d) => d.specialtyId === s.id);
    const acceptingDoctorCount = state.isActive
      ? docs.filter((d) => d.isActive && d.isAcceptingBookings).length
      : 0;
    return {
      id: s.id,
      name: state.name,
      shortDescription: state.shortDescription,
      note: state.note,
      price: state.price,
      doctorCount: docs.length,
      acceptingDoctorCount,
      isActive: state.isActive,
    };
  });

  const prices = allItems.map((s) => s.price);
  const summary = {
    activeSpecialties: allItems.filter((s) => s.isActive).length,
    totalSpecialties: allItems.length,
    acceptingDoctors: doctorAccounts.filter(
      (d) =>
        d.isActive &&
        d.isAcceptingBookings &&
        specialtyState.get(d.specialtyId)?.isActive !== false,
    ).length,
    totalDoctors: doctorAccounts.length,
    minPrice: Math.min(...prices),
    maxPrice: Math.max(...prices),
  };

  const items = allItems.filter((s) => {
    if (accepting === 'ACTIVE') return s.isActive;
    if (accepting === 'PAUSED') return !s.isActive;
    return true;
  });

  return { summary, items };
}

export function updateAdminSpecialtyMock(specialtyId: number, body: unknown): AdminSpecialtyItem {
  const existing = specialtyState.get(specialtyId);
  if (!existing) throw createMockApiError(404, 'NOT_FOUND');
  const payload = (body ?? {}) as Partial<AdminSpecialtyItem>;

  const nextName = (payload.name ?? existing.name).trim();
  if (!nextName) {
    throw createMockApiError(400, 'VALIDATION_ERROR', 'Tên chuyên khoa không được để trống.', {
      name: 'Tên chuyên khoa không được để trống.',
    });
  }
  for (const [id, spec] of specialtyState.entries()) {
    if (id !== specialtyId && spec.name.toLowerCase() === nextName.toLowerCase()) {
      throw createMockApiError(400, 'VALIDATION_ERROR', 'Tên chuyên khoa đã tồn tại.', {
        name: 'Tên chuyên khoa đã tồn tại.',
      });
    }
  }

  const nextPrice =
    payload.price !== undefined ? Math.trunc(Number(payload.price)) : existing.price;
  if (!Number.isFinite(nextPrice) || nextPrice < 1000 || nextPrice > 10_000_000) {
    throw createMockApiError(
      400,
      'VALIDATION_ERROR',
      'Giá khám phải từ 1.000 đ đến 10.000.000 đ.',
      { price: 'Giá khám hợp lệ từ 1.000 đ đến 10.000.000 đ.' },
    );
  }

  const updated = {
    name: nextName,
    shortDescription:
      (payload.shortDescription ?? existing.shortDescription).trim() || existing.shortDescription,
    note: (payload.note ?? existing.note).trim(),
    price: nextPrice,
    isActive: payload.isActive !== undefined ? Boolean(payload.isActive) : existing.isActive,
  };
  specialtyState.set(specialtyId, updated);

  writeAuditMock(
    { userId: 99, name: 'Quản trị viên', role: 'ADMIN', subtitle: 'Quản trị hệ thống' },
    'UPDATE_CATALOG',
    `Chuyên khoa ${updated.name}`,
  );

  const docCount = doctorAccounts.filter((d) => d.specialtyId === specialtyId).length;
  const accCount = updated.isActive
    ? doctorAccounts.filter(
        (d) => d.specialtyId === specialtyId && d.isActive && d.isAcceptingBookings,
      ).length
    : 0;

  return {
    id: specialtyId,
    ...updated,
    doctorCount: docCount,
    acceptingDoctorCount: accCount,
  };
}

// ============================================================================
// A4b · Bảng giá gói khám sức khỏe (đồng bộ /goi-kham và /dat-lich/chuyen-khoa)
// ============================================================================

const packageState = new Map<
  string,
  { name: string; description: string; audience: string; price: number | null; isActive: boolean }
>(
  MOCK_HEALTH_PACKAGES.map((pkg) => [
    pkg.slug,
    {
      name: pkg.name,
      description: pkg.description,
      audience: pkg.audience,
      price: pkg.price,
      isActive: true,
    },
  ]),
);

export function getLiveHealthPackagesMock(): HealthPackage[] {
  return MOCK_HEALTH_PACKAGES.filter((pkg) => packageState.get(pkg.slug)?.isActive !== false).map(
    (pkg) => {
      const state = packageState.get(pkg.slug)!;
      return {
        ...pkg,
        name: state.name,
        description: state.description,
        audience: state.audience,
        price: state.price,
      };
    },
  );
}

export function findLiveHealthPackageMock(slug: string): HealthPackage | undefined {
  return getLiveHealthPackagesMock().find((pkg) => pkg.slug === slug);
}

export function getAdminPackagesMock(queryString: string): AdminPackagesResponse {
  const params = new URLSearchParams(queryString);
  const status = params.get('status') ?? 'ALL';
  const q = (params.get('q') ?? '').trim().toLowerCase();

  const allItems: AdminPackageItem[] = MOCK_HEALTH_PACKAGES.map((pkg) => {
    const state = packageState.get(pkg.slug)!;
    return {
      slug: pkg.slug,
      name: state.name,
      description: state.description,
      audience: state.audience,
      specialties: pkg.specialties,
      itemCount: pkg.items.length,
      price: state.price,
      isActive: state.isActive,
    };
  });

  const numericPrices = allItems
    .map((p) => p.price)
    .filter((price): price is number => typeof price === 'number');

  const summary = {
    total: allItems.length,
    active: allItems.filter((p) => p.isActive).length,
    paused: allItems.filter((p) => !p.isActive).length,
    pricedCount: numericPrices.length,
    minPrice: numericPrices.length ? Math.min(...numericPrices) : null,
    maxPrice: numericPrices.length ? Math.max(...numericPrices) : null,
  };

  const items = allItems.filter((pkg) => {
    if (status === 'ACTIVE' && !pkg.isActive) return false;
    if (status === 'PAUSED' && pkg.isActive) return false;
    if (q) {
      const hay = [pkg.name, pkg.audience, pkg.specialties.join(' ')].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return { summary, items };
}

export function updateAdminPackageMock(slug: string, body: unknown): AdminPackageItem {
  const base = MOCK_HEALTH_PACKAGES.find((p) => p.slug === slug);
  const existing = packageState.get(slug);
  if (!base || !existing) throw createMockApiError(404, 'NOT_FOUND');
  const payload = (body ?? {}) as Partial<AdminPackageItem>;

  const nextName = (payload.name ?? existing.name).trim();
  if (!nextName) {
    throw createMockApiError(400, 'VALIDATION_ERROR', 'Tên gói khám không được để trống.', {
      name: 'Tên gói khám không được để trống.',
    });
  }

  let nextPrice = existing.price;
  if (payload.price !== undefined) {
    if (payload.price === null) {
      nextPrice = null;
    } else {
      const parsed = Math.trunc(Number(payload.price));
      if (!Number.isFinite(parsed) || parsed < 1000 || parsed > 50_000_000) {
        throw createMockApiError(
          400,
          'VALIDATION_ERROR',
          'Giá gói khám hợp lệ từ 1.000 đ đến 50.000.000 đ.',
          { price: 'Giá gói khám từ 1.000 đ đến 50.000.000 đ.' },
        );
      }
      nextPrice = parsed;
    }
  }

  const updated = {
    name: nextName,
    description: (payload.description ?? existing.description).trim() || existing.description,
    audience: (payload.audience ?? existing.audience).trim() || existing.audience,
    price: nextPrice,
    isActive: payload.isActive !== undefined ? Boolean(payload.isActive) : existing.isActive,
  };
  packageState.set(slug, updated);

  writeAuditMock(
    { userId: 99, name: 'Quản trị viên', role: 'ADMIN', subtitle: 'Quản trị hệ thống' },
    'UPDATE_CATALOG',
    `Gói khám ${updated.name}`,
  );

  return {
    slug,
    name: updated.name,
    description: updated.description,
    audience: updated.audience,
    specialties: base.specialties,
    itemCount: base.items.length,
    price: updated.price,
    isActive: updated.isActive,
  };
}

// ============================================================================
// A5 · Quản lý bác sĩ (Tab Tài khoản + Tab Nhận khám)
// ============================================================================

function toAdminDoctorItem(d: InternalDoctorAccount): AdminDoctorItem {
  return {
    doctorId: d.doctorId,
    userId: d.userId,
    fullName: d.fullName,
    title: d.title,
    email: d.email,
    avatarUrl: d.avatarUrl,
    specialty: {
      id: d.specialtyId,
      name: specialtyState.get(d.specialtyId)?.name ?? 'Đa khoa',
    },
    room: d.room,
    floor: d.floor,
    experience: d.experience,
    createdAt: d.createdAt,
    isActive: d.isActive,
    isAcceptingBookings: d.isAcceptingBookings,
  };
}

export function getAdminDoctorsMock(queryString: string): AdminDoctorsResponse {
  const params = new URLSearchParams(queryString);
  const status = params.get('status') ?? 'ALL';
  const accepting = params.get('accepting') ?? 'ALL';
  const specialtyId = Number(params.get('specialtyId') || 0);
  const q = (params.get('q') ?? '').trim().toLowerCase();
  const hasPage = params.has('page');

  const summary = {
    total: doctorAccounts.length,
    specialtyCount: MOCK_SPECIALTIES.length,
    active: doctorAccounts.filter((d) => d.isActive).length,
    locked: doctorAccounts.filter((d) => !d.isActive).length,
    accepting: doctorAccounts.filter((d) => d.isActive && d.isAcceptingBookings).length,
    paused: doctorAccounts.filter((d) => !d.isAcceptingBookings).length,
    pausedLocked: doctorAccounts.filter((d) => !d.isActive).length,
    weeklyCapacity: doctorAccounts.filter((d) => d.isActive && d.isAcceptingBookings).length * 300,
  };

  const filtered = doctorAccounts
    .filter((d) => {
      if (status === 'ACTIVE' && !d.isActive) return false;
      if (status === 'LOCKED' && d.isActive) return false;
      if (accepting === 'ACCEPTING' && !d.isAcceptingBookings) return false;
      if (accepting === 'PAUSED' && d.isAcceptingBookings) return false;
      if (specialtyId && d.specialtyId !== specialtyId) return false;
      if (q) {
        const hay = [d.fullName, d.title, d.email, d.room].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .map(toAdminDoctorItem);

  if (!hasPage) {
    return {
      summary,
      items: filtered,
      page: 1,
      pageSize: filtered.length || 30,
      total: filtered.length,
    };
  }

  const paged = paginateItems(filtered, params.get('page'), 8);
  return { summary, ...paged };
}

export function createAdminDoctorMock(body: unknown): AdminDoctorItem {
  const payload = (body ?? {}) as {
    fullName?: string;
    title?: string;
    email?: string;
    tempPassword?: string;
    specialtyId?: number;
    room?: string;
    floor?: string;
  };

  const fullName = (payload.fullName ?? '').trim();
  const title = (payload.title ?? 'BS.').trim();
  const email = (payload.email ?? '').trim().toLowerCase();
  const tempPassword = payload.tempPassword ?? '';
  const specialtyId = Number(payload.specialtyId);
  const room = (payload.room ?? '').trim();
  const floor = (payload.floor ?? '').trim();

  const fields: Record<string, string> = {};
  if (fullName.length < 2 || fullName.length > 100) {
    fields.fullName = 'Họ và tên phải từ 2 đến 100 ký tự.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    fields.email = 'Email đăng nhập chưa đúng định dạng.';
  }
  if (tempPassword.length < 6) {
    fields.tempPassword = 'Mật khẩu tạm thời tối thiểu 6 ký tự.';
  }
  if (!specialtyState.has(specialtyId)) {
    fields.specialtyId = 'Vui lòng chọn chuyên khoa hợp lệ.';
  }
  if (!room) fields.room = 'Vui lòng nhập phòng khám.';
  if (!floor) fields.floor = 'Vui lòng nhập tầng.';

  if (Object.keys(fields).length > 0) {
    throw createMockApiError(
      400,
      'VALIDATION_ERROR',
      'Vui lòng kiểm tra thông tin tài khoản bác sĩ.',
      fields,
    );
  }

  if (
    doctorAccounts.some((d) => d.email.toLowerCase() === email) ||
    patientAccounts.some((p) => p.email.toLowerCase() === email) ||
    email === 'admin@serelle.test'
  ) {
    throw createMockApiError(409, 'EMAIL_TAKEN', 'Email này đã được đăng ký.');
  }

  const specName = specialtyState.get(specialtyId)?.name ?? 'Đa khoa';
  const created: InternalDoctorAccount = {
    doctorId: nextDoctorId++,
    userId: nextDoctorUserId++,
    fullName,
    title: ['BS.', 'ThS. BS.', 'TS. BS.'].includes(title) ? title : 'BS.',
    email,
    password: tempPassword,
    avatarUrl: null,
    specialtyId,
    room,
    floor,
    experience: 'Bác sĩ chuyên khoa đang công tác tại phòng khám SERELLE.',
    scopeText: `Khám và tư vấn chuyên khoa ${specName}.`,
    tags: [specName],
    createdAt: new Date().toISOString(),
    isActive: true,
    isAcceptingBookings: true,
  };

  doctorAccounts.unshift(created);
  writeAuditMock(
    { userId: 99, name: 'Quản trị viên', role: 'ADMIN', subtitle: 'Quản trị hệ thống' },
    'CREATE_DOCTOR',
    `Bác sĩ ${created.fullName} · Khoa ${specName}`,
  );

  return toAdminDoctorItem(created);
}

export function toggleDoctorAcceptingMock(doctorId: number, body: unknown): AdminDoctorItem {
  const doc = doctorAccounts.find((d) => d.doctorId === doctorId);
  if (!doc) throw createMockApiError(404, 'NOT_FOUND');
  const nextAccepting =
    typeof body === 'object' &&
    body !== null &&
    Boolean((body as { isAcceptingBookings?: boolean }).isAcceptingBookings);

  if (nextAccepting && !doc.isActive) {
    throw createMockApiError(
      400,
      'VALIDATION_ERROR',
      'Không thể bật nhận khám khi tài khoản bác sĩ đang bị khóa.',
    );
  }

  doc.isAcceptingBookings = nextAccepting;
  writeAuditMock(
    { userId: 99, name: 'Quản trị viên', role: 'ADMIN', subtitle: 'Quản trị hệ thống' },
    'UPDATE_CATALOG',
    `Bác sĩ ${doc.fullName}`,
  );
  return toAdminDoctorItem(doc);
}

// ============================================================================
// A6 · Thanh toán (chỉ xem, 8 dòng/trang, hiển thị isOldPrice, không tên BN)
// ============================================================================

export function getAdminPaymentsMock(queryString: string): AdminPaymentsResponse {
  const params = new URLSearchParams(queryString);
  const statusFilter = params.get('status') ?? 'ALL';
  const period = params.get('period') ?? 'MONTH';
  const specialtyId = Number(params.get('specialtyId') || 0);
  const q = (params.get('q') ?? '').trim().toLowerCase();
  const sort = params.get('sort') ?? 'code';
  const order = params.get('order') === 'asc' ? 'asc' : 'desc';

  const range =
    period === 'ALL'
      ? { from: '2026-01-01', to: '2027-12-31' }
      : resolvePeriodRange(period, params.get('from'), params.get('to'));

  const mapped: AdminPaymentItem[] = adminBookings.map((b) => {
    const paidYear = b.paidAt.slice(0, 4);
    const apptYear = b.date.slice(0, 4);
    const currentRefPrice = b.packageSlug
      ? (packageState.get(b.packageSlug)?.price ?? b.price)
      : (specialtyState.get(b.specialtyId)?.price ?? b.price);
    const payId = b.id + 6200;
    return {
      id: payId,
      code: `GD-${paidYear}-${String(payId).padStart(6, '0')}`,
      paidAt: b.paidAt,
      appointmentCode: `LK-${apptYear}-${String(b.id).padStart(6, '0')}`,
      specialty: {
        id: b.specialtyId,
        name: specialtyState.get(b.specialtyId)?.name ?? 'Đa khoa',
      },
      patientCode: b.patientCode,
      amount: b.price,
      status: b.paymentStatus,
      isOldPrice: b.price !== currentRefPrice,
    };
  });

  const scoped = mapped.filter((item) => {
    const paidDay = item.paidAt.slice(0, 10);
    if (period !== 'ALL' && (paidDay < range.from || paidDay > range.to)) return false;
    if (specialtyId && item.specialty.id !== specialtyId) return false;
    return true;
  });

  const paidRows = scoped.filter((i) => i.status === 'PAID');
  const refundedRows = scoped.filter((i) => i.status === 'REFUNDED');
  // Tổng thu trong kỳ = tiền phiếu đã thanh toán + tiền phiếu đã hoàn (lúc thu ban đầu)
  // Thực nhận = tổng thu - tiền đã hoàn = tổng tiền của các phiếu đang PAID (tránh trừ hoàn 2 lần).
  const paidSum = paidRows.reduce((s, r) => s + r.amount, 0);
  const refundedAmount = refundedRows.reduce((s, r) => s + r.amount, 0);
  const grossCollected = paidSum + refundedAmount;

  const summary = {
    netRevenue: grossCollected - refundedAmount,
    netRevenueChange: scoped.length > 0 ? 9.2 : null,
    paidCount: paidRows.length,
    paidRate: scoped.length > 0 ? round1((paidRows.length / scoped.length) * 100) : 0,
    refundedCount: refundedRows.length,
    refundedRate: scoped.length > 0 ? round1((refundedRows.length / scoped.length) * 100) : 0,
    refundedAmount,
  };

  const filtered = scoped.filter((item) => {
    if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
    if (q) {
      const hit =
        item.code.toLowerCase().includes(q) ||
        item.appointmentCode.toLowerCase().includes(q) ||
        item.patientCode.toLowerCase().includes(q) ||
        String(item.id).includes(q);
      if (!hit) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    let cmp: number;
    switch (sort) {
      case 'paidAt':
        cmp = a.paidAt.localeCompare(b.paidAt);
        break;
      case 'appointmentCode':
        cmp = a.appointmentCode.localeCompare(b.appointmentCode);
        break;
      case 'specialty':
        cmp = a.specialty.name.localeCompare(b.specialty.name, 'vi');
        break;
      case 'patientCode':
        cmp = a.patientCode.localeCompare(b.patientCode);
        break;
      case 'amount':
        cmp = a.amount - b.amount;
        break;
      case 'status':
        cmp = a.status.localeCompare(b.status);
        break;
      default:
        cmp = a.code.localeCompare(b.code);
        break;
    }
    return order === 'asc' ? cmp : -cmp;
  });

  const paged = paginateItems(filtered, params.get('page'), 8);
  return { summary, ...paged };
}

// ============================================================================
// A7 + MR10 · Nhật ký hoạt động (chỉ metadata, 10 dòng/trang)
// ============================================================================

export function getAdminAuditLogsMock(queryString: string): AdminAuditLogsResponse {
  const params = new URLSearchParams(queryString);
  const group = params.get('group') ?? 'ALL';
  const period = params.get('period') ?? 'LAST_7_DAYS';
  const actorUserId = Number(params.get('actorUserId') || 0);
  const range =
    period === 'ALL'
      ? { from: '2026-01-01', to: '2027-12-31' }
      : resolvePeriodRange(period, params.get('from'), params.get('to'));

  const filtered = auditLogs.filter((item) => {
    const day = dayjs(item.createdAt).format('YYYY-MM-DD');
    if (period !== 'ALL' && (day < range.from || day > range.to)) return false;
    if (group !== 'ALL' && item.group !== group) return false;
    if (actorUserId && item.actor.userId !== actorUserId) return false;
    return true;
  });

  return paginateItems(filtered, params.get('page'), 10);
}

export function getAdminAuditActorsMock(): AdminAuditActor[] {
  return [
    { userId: 99, name: 'Quản trị viên', role: 'ADMIN' },
    ...doctorAccounts.map((d) => ({
      userId: d.userId,
      name: `${d.title} ${d.fullName}`,
      role: 'DOCTOR' as Role,
    })),
  ];
}

// ============================================================================
// MR11 · Quản lý bài viết sức khỏe (/api/admin/articles)
// ============================================================================

function toArticleSummary(items: AdminArticleItem[]) {
  return {
    total: items.length,
    published: items.filter((a) => a.status === 'PUBLISHED').length,
    draft: items.filter((a) => a.status === 'DRAFT').length,
    hidden: items.filter((a) => a.status === 'HIDDEN').length,
  };
}

export function getAdminArticlesMock(queryString: string): AdminArticlesResponse {
  const params = new URLSearchParams(queryString);
  const status = params.get('status') ?? 'ALL';
  const specialtyId = Number(params.get('specialtyId') || 0);
  const q = (params.get('q') ?? '').trim().toLowerCase();

  const summary = toArticleSummary(articleStore);
  const items = articleStore
    .filter((a) => {
      if (status !== 'ALL' && a.status !== status) return false;
      if (specialtyId && a.specialtyId !== specialtyId) return false;
      if (q && !a.title.toLowerCase().includes(q) && !a.specialtyName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    })
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return { summary, items };
}

function slugifyVN(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
}

export function saveAdminArticleMock(idParam: number | null, body: unknown): AdminArticleItem {
  const payload = (body ?? {}) as Partial<AdminArticleItem>;
  const title = (payload.title ?? '').trim();
  const excerpt = (payload.excerpt ?? '').trim();
  const content = (payload.content ?? '').trim();
  const specialtyId = Number(payload.specialtyId || 1);
  const status = (payload.status ?? 'DRAFT') as ArticlePublishStatus;
  const specName = specialtyState.get(specialtyId)?.name ?? 'Tiêu hóa';

  if (idParam === null && (!title || !content)) {
    throw createMockApiError(
      400,
      'VALIDATION_ERROR',
      'Vui lòng nhập tiêu đề và nội dung bài viết.',
    );
  }
  if (idParam !== null) {
    if (payload.title !== undefined && !title) {
      throw createMockApiError(400, 'VALIDATION_ERROR', 'Tiêu đề bài viết không được để trống.');
    }
    if (payload.content !== undefined && !content) {
      throw createMockApiError(400, 'VALIDATION_ERROR', 'Nội dung bài viết không được để trống.');
    }
  }

  const now = new Date().toISOString();
  if (idParam !== null) {
    const idx = articleStore.findIndex((a) => a.id === idParam);
    if (idx === -1) throw createMockApiError(404, 'NOT_FOUND');
    const prev = articleStore[idx];
    const next: AdminArticleItem = {
      ...prev,
      title: title || prev.title,
      excerpt: excerpt || prev.excerpt,
      content: content || prev.content,
      coverImageUrl: payload.coverImageUrl?.trim() || prev.coverImageUrl,
      specialtyId: payload.specialtyId ? specialtyId : prev.specialtyId,
      specialtyName: payload.specialtyId ? specName : prev.specialtyName,
      category: payload.category?.trim() || prev.category,
      readingMinutes: Number(payload.readingMinutes) || prev.readingMinutes,
      isFeatured: payload.isFeatured !== undefined ? Boolean(payload.isFeatured) : prev.isFeatured,
      status: payload.status ?? prev.status,
      publishedAt: status === 'PUBLISHED' && prev.status !== 'PUBLISHED' ? now : prev.publishedAt,
      updatedAt: now,
    };
    articleStore[idx] = next;
    writeAuditMock(
      { userId: 99, name: 'Quản trị viên', role: 'ADMIN', subtitle: 'Quản trị hệ thống' },
      'UPDATE_ARTICLE',
      `Bài viết BV-${String(next.id).padStart(2, '0')} (${next.status})`,
    );
    return next;
  }

  const id = nextArticleId++;
  const slug = `${slugifyVN(title) || 'bai-viet'}-${id}`;
  const created: AdminArticleItem = {
    id,
    slug,
    title,
    excerpt: excerpt || content.slice(0, 140),
    content,
    coverImageUrl:
      payload.coverImageUrl?.trim() || '/images/specialty-detail/gan-tuy-mat-overview.webp',
    specialtyId,
    specialtyName: specName,
    category: payload.category?.trim() || 'Chuẩn bị khám',
    readingMinutes: Math.max(1, Number(payload.readingMinutes) || 3),
    isFeatured: Boolean(payload.isFeatured),
    status,
    publishedAt: now,
    updatedAt: now,
  };
  articleStore.unshift(created);
  writeAuditMock(
    { userId: 99, name: 'Quản trị viên', role: 'ADMIN', subtitle: 'Quản trị hệ thống' },
    'UPDATE_ARTICLE',
    `Bài viết BV-${String(created.id).padStart(2, '0')} (${created.status})`,
  );
  return created;
}
