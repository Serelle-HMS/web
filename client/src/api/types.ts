import type { TimeSlot } from '../lib/rules';

export type { TimeSlot };

// ============================================================================
// Enum & union types (Danh sách API — mục 2, mục 3, mục 6)
// ============================================================================

export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'DATE_NOT_ALLOWED'
  | 'SLOT_PASSED'
  | 'FILE_INVALID'
  | 'UNAUTHENTICATED'
  | 'INVALID_CREDENTIALS'
  | 'FORBIDDEN'
  | 'PROFILE_REQUIRED'
  | 'NOT_FOUND'
  | 'EMAIL_TAKEN'
  | 'SLOT_FULL'
  | 'DUPLICATE_BOOKING'
  | 'HOLD_EXPIRED'
  | 'NOT_PENDING_PAYMENT'
  | 'TOO_MANY_PENDING'
  | 'NOT_CANCELLABLE'
  | 'ACCOUNT_LOCKED'
  | 'NOT_ACCEPTING'
  | 'INTERNAL_ERROR';

export type Role = 'PATIENT' | 'DOCTOR' | 'ADMIN';
export type Gender = 'MALE' | 'FEMALE';
export type AllergyStatus = 'NONE' | 'HAS' | 'UNDECLARED';
export type AppointmentStatus = 'PENDING_PAYMENT' | 'PAID' | 'CANCELLED' | 'EXPIRED';
export type VisitStatus = 'WAITING' | 'ARRIVED' | 'IN_PROGRESS' | 'COMPLETED' | 'NO_SHOW';
export type PaymentMethod = 'QR' | 'EWALLET';
export type PaymentStatus = 'PAID' | 'REFUNDED';
export type SlotState = 'AVAILABLE' | 'ALMOST_FULL' | 'FULL' | 'PASSED';
export type NotificationType =
  'MEDICATION_REMINDER' | 'PAYMENT_SUCCESS' | 'FOLLOW_UP' | 'RESULT_READY';
export type NotificationTargetType = 'APPOINTMENT' | 'RESULT' | 'REMINDER';
export type DateUnavailableReason = 'ALL_SLOTS_PASSED' | 'FULL';

export type AppointmentStatusFilter = 'ALL' | AppointmentStatus;
export type DoctorPatientsFilter = 'ALL' | 'FOLLOW_UP' | 'ALLERGY' | 'UNDECLARED';
export type DoctorPrescriptionsFilter = 'ALL' | 'ALLERGY';
export type DoctorLabResultsFilter = 'ALL' | 'HAS_IMAGES' | 'FOLLOW_UP';

// ============================================================================
// Phân trang dùng chung (Danh sách API — mục 2)
// ============================================================================

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

// ============================================================================
// P1 · Đăng ký và đăng nhập
// ============================================================================

export interface User {
  id: number;
  email: string;
  role: Role;
  fullName: string | null;
  avatarUrl: string | null;
  hasProfile: boolean;
}

// ============================================================================
// P2 · Hồ sơ bệnh nhân & Địa chỉ
// ============================================================================

export interface Profile {
  patientCode: string;
  email: string;
  fullName: string;
  dateOfBirth: string;
  gender: Gender;
  phone: string;
  provinceCode: string;
  provinceName: string;
  ward: string;
  street: string;
  allergyStatus: AllergyStatus;
  allergyNote: string | null;
}

export interface Province {
  code: string;
  name: string;
}

// ============================================================================
// P4 & P5 · Chọn ngày, chuyên khoa, bác sĩ, khung giờ
// ============================================================================

export interface DateInfo {
  date: string;
  selectable: boolean;
  reason: DateUnavailableReason | null;
}

export interface SpecialtyDoctorSummary {
  id: number;
  fullName: string;
  title: string;
  room: string;
}

export interface Specialty {
  id: number;
  name: string;
  shortDescription: string;
  price: number;
  scope: string[];
  note: string;
  doctors: SpecialtyDoctorSummary[];
}

export interface DoctorCard {
  profileUrl?: string;
  previewPhoto?: number;
  id: number;
  fullName: string;
  title: string;
  avatarUrl: string | null;
  room: string;
  floor: string;
  experience: string;
  scopeText: string;
  tags: string[];
  price: number;
}

export interface SlotInfo {
  timeSlot: TimeSlot;
  booked: number;
  capacity: number;
  remaining: number;
  state: SlotState;
}

// ============================================================================
// Dữ liệu một phiếu (P5, P8, P9, P10, P11, hộp M6)
// ============================================================================

export interface AppointmentPayment {
  method: PaymentMethod;
  status: PaymentStatus;
  paidAt: string;
  refundedAt: string | null;
}

export interface Appointment {
  id: number;
  status: AppointmentStatus;
  visitStatus: VisitStatus | null;
  ticketNumber: number | null;
  date: string;
  timeSlot: TimeSlot;
  specialty: {
    id: number;
    name: string;
  };
  doctor: {
    id: number;
    fullName: string;
    title: string;
    room: string;
    floor: string;
  };
  hasInsurance: boolean;
  price: number;
  patient: {
    fullName: string;
    patientCode: string;
    email: string;
    allergyStatus: AllergyStatus;
    allergyNote: string | null;
  };
  clinic: {
    name: string;
    address: string;
  };
  payment: AppointmentPayment | null;
  invoiceNumber: string | null;
  hasResult: boolean;
  createdAt: string;
}

// ============================================================================
// P8 · Thanh toán
// ============================================================================

export interface PaymentInfo {
  amount: number;
  bankName: string;
  accountNumber: string;
  accountName: string;
  transferContent: string;
}

// ============================================================================
// P10 & P11 · Lịch hẹn & Hủy phiếu
// ============================================================================

export interface AppointmentListResponse {
  counts: Record<AppointmentStatusFilter, number>;
  today: Appointment[];
  upcoming: Appointment[];
  past: Appointment[];
}

export interface CancelAppointmentResponse {
  appointment: Appointment;
  refundAmount: number;
}

// ============================================================================
// P12 · Thông báo
// ============================================================================

export interface NotificationTarget {
  type: NotificationTargetType;
  id: number;
}

export interface NotificationItem {
  id: number;
  type: NotificationType;
  title: string;
  body: string;
  createdAt: string;
  isRead: boolean;
  target: NotificationTarget;
}

export interface NotificationsResponse {
  unreadCount: number;
  upcoming: Appointment | null;
  items: NotificationItem[];
}

export interface UnreadCountResponse {
  count: number;
}

// ============================================================================
// P13 · Kết quả khám
// ============================================================================

export interface ExamImage {
  id: number;
  name: string;
  fileName: string;
  size: number;
  url: string;
}

export interface PrescriptionMedication {
  name: string;
  dosage: string;
  instructions: string;
}

export interface PrescriptionItem extends PrescriptionMedication {
  id: number;
}

export interface ExamResultListItem {
  appointmentId: number;
  date: string;
  specialty: {
    id: number;
    name: string;
  };
  doctorName: string;
  summary: string;
  imageCount: number;
  medicationCount: number;
}

export interface ExamResultDetail {
  appointmentId: number;
  date: string;
  timeSlot: TimeSlot;
  specialty: {
    id: number;
    name: string;
  };
  doctor: {
    id: number;
    fullName: string;
    title: string;
    room: string;
  };
  resultText: string;
  labResults: string | null;
  images: ExamImage[];
  prescription: PrescriptionItem[];
  followUpDate: string | null;
}

// ============================================================================
// P15 · Nhắc uống thuốc
// ============================================================================

export interface MedicationReminder {
  id: number;
  time: string;
  enabled: boolean;
  medications: PrescriptionMedication[];
  appointmentId: number;
}

export interface LatestPrescription {
  appointmentId: number;
  date: string;
  items: PrescriptionItem[];
}

export interface MedicationRemindersResponse {
  latestPrescription: LatestPrescription | null;
  items: MedicationReminder[];
}

// ============================================================================
// P17 · Hóa đơn
// ============================================================================

export interface InvoiceItem {
  description: string;
  amount: number;
}

export interface Invoice {
  invoiceNumber: string;
  issuedDate: string;
  seller: {
    name: string;
    address: string;
    email: string;
  };
  buyer: {
    fullName: string;
    patientCode: string;
    email: string;
  };
  paymentMethod: PaymentMethod;
  items: InvoiceItem[];
  total: number;
}

// ============================================================================
// P18 · Bài viết
// ============================================================================

export interface Article {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  coverImageUrl: string;
  specialty: {
    id: number;
    name: string;
  };
  readingMinutes: number;
  publishedAt: string;
  isFeatured: boolean;
}

export interface ArticleSpecialtyCount {
  specialtyId: number;
  count: number;
}

/** Danh sách bài viết (Q2): `counts` luôn tính trên toàn bộ bài, không phụ thuộc `specialtyId`. */
export interface ArticleListResponse {
  counts: {
    all: number;
    bySpecialty: ArticleSpecialtyCount[];
  };
  items: Article[];
}

export interface ArticleDetail extends Omit<Article, 'specialty'> {
  content: string;
  specialty: {
    id: number;
    name: string;
    price: number;
    doctors: {
      id: number;
      fullName: string;
      title: string;
      avatarUrl: string | null;
    }[];
  };
  /** Tối đa 3 bài: ưu tiên cùng chuyên khoa mới nhất trước, thiếu bù bài mới nhất khoa khác (Q3). */
  relatedArticles: Article[];
}

// ============================================================================
// D1 · Hồ sơ bác sĩ
// ============================================================================

export interface DoctorMe {
  id: number;
  fullName: string;
  title: string;
  email: string;
  avatarUrl: string | null;
  specialty: {
    id: number;
    name: string;
    price: number;
  };
  room: string;
  floor: string;
  capacityPerSlot: number;
  todayCount: number;
}

// ============================================================================
// D2 · Lịch làm việc
// ============================================================================

export interface DoctorScheduleSlot {
  timeSlot: TimeSlot;
  booked: number;
  capacity: number;
  state: SlotState;
}

export interface DoctorScheduleDay {
  date: string;
  total: number;
  slots: DoctorScheduleSlot[];
}

export interface DoctorSchedule {
  weekStart: string;
  days: DoctorScheduleDay[];
}

// ============================================================================
// D3 & D4 · Lịch hẹn hôm nay & Trạng thái lượt khám
// ============================================================================

export interface DoctorDayAppointmentItem {
  id: number;
  ticketNumber: number | null;
  patient: {
    id: number;
    fullName: string;
    patientCode: string;
    gender: Gender;
    birthYear: number;
    allergyStatus: AllergyStatus;
    allergyNote: string | null;
  };
  hasInsurance: boolean;
  visitStatus: VisitStatus;
}

export interface DoctorDaySlot {
  timeSlot: TimeSlot;
  booked: number;
  capacity: number;
  appointments: DoctorDayAppointmentItem[];
}

export interface DoctorDayAppointments {
  date: string;
  counts: Record<VisitStatus, number>;
  slots: DoctorDaySlot[];
}

export interface PreviousVisit {
  appointmentId: number;
  date: string;
  specialty: {
    id: number;
    name: string;
  };
  doctorName: string;
  summary: string;
  images: {
    id: number;
    name: string;
    url: string;
  }[];
}

export interface DoctorAppointmentDetail {
  id: number;
  ticketNumber: number | null;
  date: string;
  timeSlot: TimeSlot;
  visitStatus: VisitStatus;
  hasInsurance: boolean;
  /** Lý do thăm khám người bệnh ghi lúc đặt lịch. */
  reason: string | null;
  patient: {
    id: number;
    fullName: string;
    patientCode: string;
    gender: Gender;
    dateOfBirth: string;
    phone: string;
    allergyStatus: AllergyStatus;
    allergyNote: string | null;
  };
  previousVisit: PreviousVisit | null;
}

export interface UpdateVisitStatusResponse {
  id: number;
  visitStatus: VisitStatus;
}

// ============================================================================
// D5 · Nhập kết quả khám
// ============================================================================

export interface ExamResult {
  appointmentId: number;
  resultText: string;
  labResults: string | null;
  followUpDate: string | null;
  prescription: PrescriptionItem[];
  images: ExamImage[];
  createdAt: string | null;
  updatedAt: string | null;
}

// ============================================================================
// D6 & D6a · Hồ sơ & Danh sách bệnh nhân
// ============================================================================

export interface DoctorPatientHistoryItem {
  appointmentId: number;
  date: string;
  specialty: {
    id: number;
    name: string;
  };
  doctorName: string;
  isMine: boolean;
  summary: string;
  resultText: string;
  labResults: string | null;
  followUpDate: string | null;
  imageCount: number;
}

export interface DoctorPatientPrescriptionGroup {
  appointmentId: number;
  date: string;
  doctorName: string;
  items: PrescriptionMedication[];
}

export interface DoctorPatientImageItem {
  id: number;
  name: string;
  url: string;
  size: number;
  date: string;
  appointmentId: number;
}

export interface DoctorPatientTodayAppointment {
  id: number;
  ticketNumber: number | null;
  date: string;
  timeSlot: TimeSlot;
  room: string;
  specialty: {
    id: number;
    name: string;
  };
  hasInsurance: boolean;
  visitStatus: VisitStatus;
}

export interface DoctorPatientRecord {
  patient: {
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
  };
  latestPrescription: {
    appointmentId: number;
    date: string;
    items: PrescriptionMedication[];
  } | null;
  history: DoctorPatientHistoryItem[];
  prescriptions: DoctorPatientPrescriptionGroup[];
  images: DoctorPatientImageItem[];
  todayAppointment: DoctorPatientTodayAppointment | null;
}

export interface DoctorPatientListItem {
  id: number;
  fullName: string;
  patientCode: string;
  gender: Gender;
  age: number;
  allergyStatus: AllergyStatus;
  allergyNote: string | null;
  lastVisitDate: string | null;
  lastSummary: string | null;
  followUpDate: string | null;
}

export interface DoctorPatientsResponse extends Paginated<DoctorPatientListItem> {
  counts: {
    all: number;
    visitedThisWeek: number;
    followUp: number;
    allergy: number;
    undeclared: number;
  };
}

// ============================================================================
// D5b · Đơn thuốc đã kê
// ============================================================================

export interface DoctorPrescriptionListItem {
  appointmentId: number;
  date: string;
  patient: {
    id: number;
    fullName: string;
    patientCode: string;
    allergyStatus: AllergyStatus;
    allergyNote: string | null;
  };
  summary: string;
  medications: PrescriptionMedication[];
}

export interface DoctorPrescriptionsResponse extends Paginated<DoctorPrescriptionListItem> {
  counts: {
    all: number;
    allergy: number;
  };
}

// ============================================================================
// D5c · Kết quả cận lâm sàng
// ============================================================================

export interface DoctorLabResultListItem {
  appointmentId: number;
  date: string;
  patient: {
    id: number;
    fullName: string;
    patientCode: string;
  };
  labResults: string | null;
  images: {
    id: number;
    name: string;
    url: string;
    size: number;
  }[];
  followUpDate: string | null;
}

export interface DoctorLabResultsResponse extends Paginated<DoctorLabResultListItem> {
  counts: {
    all: number;
    hasImages: number;
    followUp: number;
  };
}

// ============================================================================
// MR03 · Khai báo sức khỏe trước buổi khám (phía Bác sĩ xem & xác nhận)
// ============================================================================

export interface DoctorPreVisitDeclaration {
  appointmentId: number;
  hasDeclaration: boolean;
  submittedAt: string | null;
  confirmedAt: string | null;
  confirmedByDoctor: string | null;
  emergencyContact: {
    name: string;
    relation: string;
    phone: string;
  } | null;
  reason: string;
  symptom: string;
  onset: string;
  severity: string;
  diagnosedHistory: string;
  allergySummary: string;
  currentMedications: {
    name: string;
    dose: string;
    usage: string;
  }[];
  attachments: {
    name: string;
    type: string;
    url?: string;
  }[];
}

// ============================================================================
// MR04–MR09 · Quản lý phiên bản bệnh án & Yêu cầu hiệu chỉnh
// ============================================================================

export type RecordVersionStatus = 'DRAFT' | 'PUBLISHED';

export interface MedicalRecordVersion {
  id: number;
  versionNumber: number;
  status: RecordVersionStatus;
  resultText: string;
  labResults: string | null;
  followUpDate: string | null;
  prescription: PrescriptionMedication[];
  images: {
    id: number;
    name: string;
    url: string;
  }[];
  authorDoctorName: string;
  reason: string;
  linkedRequestCode: string | null;
  createdAt: string;
  publishedAt: string | null;
}

export interface MedicalRecordVersionsResponse {
  appointmentId: number;
  recordCode: string;
  patientName: string;
  patientCode: string;
  specialtyName: string;
  visitDate: string;
  currentPublishedVersion: number;
  versions: MedicalRecordVersion[];
}

export type AmendmentCategory = 'DIAGNOSIS' | 'LAB' | 'PRESCRIPTION' | 'FOLLOW_UP' | 'OTHER';

export type AmendmentRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface AmendmentRequestItem {
  id: number;
  requestCode: string;
  appointmentId: number;
  recordCode: string;
  targetVersionNumber: number;
  patientId: number;
  patientName: string;
  patientCode: string;
  doctorName: string;
  specialtyName: string;
  visitDate: string;
  category: AmendmentCategory;
  requestedContent: string;
  reason: string;
  status: AmendmentRequestStatus;
  createdAt: string;
  reviewedAt: string | null;
  reviewedBy: string | null;
  reviewerNote: string | null;
  publishedVersionNumber: number | null;
}

export interface DoctorAmendmentsResponse {
  counts: {
    all: number;
    pending: number;
    approved: number;
    rejected: number;
  };
  items: AmendmentRequestItem[];
}

// ============================================================================
// Sprint 3 · Cổng quản trị (A1–A7, MR10, MR11)
// ============================================================================

export type AdminAppointmentRowStatus =
  'WAITING' | 'ARRIVED' | 'IN_PROGRESS' | 'COMPLETED' | 'NO_SHOW' | 'CANCELLED';

export type AdminAuditAction =
  | 'LOGIN'
  | 'LOCK_ACCOUNT'
  | 'UNLOCK_ACCOUNT'
  | 'CREATE_DOCTOR'
  | 'UPDATE_CATALOG'
  | 'CREATE_RECORD'
  | 'UPDATE_RECORD'
  | 'COMPLETE_RECORD'
  | 'OPEN_PATIENT_RECORD'
  | 'PUBLISH_VERSION'
  | 'CREATE_AMENDMENT'
  | 'APPROVE_AMENDMENT'
  | 'REJECT_AMENDMENT'
  | 'UPDATE_ARTICLE';

export type AdminAuditGroup = 'ACCOUNT' | 'RECORD' | 'CATALOG';

export interface AdminStatsCapacity {
  from: string;
  to: string;
  booked: number;
  capacity: number;
  rate: number;
  bookedChange: number | null;
  capacityChange: number | null;
  acceptingDoctors: number;
}

export interface AdminStatsPatients {
  totalProfiles: number;
  newProfiles: number;
}

export interface AdminStatsReturnRate {
  returnVisits: number;
  totalVisits: number;
  rate: number;
  updatedAt: string;
}

export interface AdminVisitsByMonth {
  year: number;
  months: {
    month: number;
    completed: number;
    cancelled: number;
  }[];
  totalCompleted: number;
  totalCancelled: number;
  completedChange: number | null;
  cancelledChange: number | null;
}

export interface AdminSpecialtyVisitStat {
  specialtyId: number;
  name: string;
  booked: number;
  completed: number;
}

export interface AdminUpcomingItem {
  doctor: {
    id: number;
    fullName: string;
    title: string;
  };
  specialty: {
    id: number;
    name: string;
  };
  date: string;
  count: number;
}

export interface AdminPatientsByWeekItem {
  weekStart: string;
  newVisits: number;
  returnVisits: number;
}

export type AdminAgeGroupKey = 'OVER_60' | '45_60' | '30_45' | '18_30' | 'UNDER_18';

export interface AdminAgeGroupStat {
  group: AdminAgeGroupKey;
  count: number;
  percent: number;
  change: number | null;
}

export interface AdminAppointmentItem {
  id: number;
  code: string;
  date: string;
  timeSlot: TimeSlot;
  specialty: {
    id: number;
    name: string;
  };
  doctor: {
    id: number;
    fullName: string;
    title: string;
  };
  patientCode: string;
  price: number;
  status: AdminAppointmentRowStatus;
  paymentStatus: PaymentStatus;
}

export interface AdminAppointmentsResponse {
  summary: {
    from: string;
    to: string;
    total: number;
    totalChange: number | null;
    waiting: number;
    completed: number;
    noShowOrCancelled: number;
  };
  items: AdminAppointmentItem[];
  page: number;
  pageSize: number;
  total: number;
}

export interface AdminPatientAccountItem {
  userId: number;
  email: string;
  fullName: string | null;
  patientCode: string | null;
  dateOfBirth: string | null;
  phone: string | null;
  registeredAt: string;
  isActive: boolean;
}

export interface AdminPatientsResponse {
  summary: {
    total: number;
    totalChange: number | null;
    active: number;
    locked: number;
    undeclared: number;
  };
  items: AdminPatientAccountItem[];
  page: number;
  pageSize: number;
  total: number;
}

export interface LockUserResponse {
  userId: number;
  isActive: boolean;
  isAcceptingBookings?: boolean;
}

export interface AdminSpecialtyItem {
  id: number;
  name: string;
  shortDescription: string;
  note: string;
  price: number;
  doctorCount: number;
  acceptingDoctorCount?: number;
  isActive: boolean;
}

export interface AdminSpecialtiesResponse {
  summary: {
    activeSpecialties: number;
    totalSpecialties: number;
    acceptingDoctors: number;
    totalDoctors: number;
    minPrice: number;
    maxPrice: number;
  };
  items: AdminSpecialtyItem[];
}

export interface AdminPackageItem {
  slug: string;
  name: string;
  description: string;
  audience: string;
  specialties: string[];
  itemCount: number;
  price: number | null;
  isActive: boolean;
}

export interface AdminPackagesResponse {
  summary: {
    total: number;
    active: number;
    paused: number;
    pricedCount: number;
    minPrice: number | null;
    maxPrice: number | null;
  };
  items: AdminPackageItem[];
}

export interface AdminDoctorItem {
  doctorId: number;
  userId: number;
  fullName: string;
  title: string;
  email: string;
  avatarUrl: string | null;
  specialty: {
    id: number;
    name: string;
  };
  room: string;
  floor: string;
  experience: string;
  createdAt: string;
  isActive: boolean;
  isAcceptingBookings: boolean;
}

export interface AdminDoctorsResponse {
  summary: {
    total: number;
    specialtyCount: number;
    active: number;
    locked: number;
    accepting: number;
    paused: number;
    pausedLocked: number;
    weeklyCapacity: number;
  };
  items: AdminDoctorItem[];
  page: number;
  pageSize: number;
  total: number;
}

export interface AdminPaymentItem {
  id: number;
  code: string;
  paidAt: string;
  appointmentCode: string;
  specialty: {
    id: number;
    name: string;
  };
  patientCode: string;
  amount: number;
  status: PaymentStatus;
  isOldPrice: boolean;
}

export interface AdminPaymentsResponse {
  summary: {
    netRevenue: number;
    netRevenueChange: number | null;
    paidCount: number;
    paidRate: number;
    refundedCount: number;
    refundedRate: number;
    refundedAmount: number;
  };
  items: AdminPaymentItem[];
  page: number;
  pageSize: number;
  total: number;
}

export interface AdminAuditLogItem {
  id: number;
  createdAt: string;
  group: AdminAuditGroup;
  actor: {
    userId: number;
    name: string;
    role: Role;
    subtitle: string;
  };
  action: AdminAuditAction;
  targetLabel: string;
}

export interface AdminAuditLogsResponse {
  items: AdminAuditLogItem[];
  page: number;
  pageSize: number;
  total: number;
}

export interface AdminAuditActor {
  userId: number;
  name: string;
  role: Role;
}

export type ArticlePublishStatus = 'DRAFT' | 'PUBLISHED' | 'HIDDEN';

export interface AdminArticleItem {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  coverImageUrl: string;
  specialtyId: number;
  specialtyName: string;
  category: string;
  readingMinutes: number;
  isFeatured: boolean;
  status: ArticlePublishStatus;
  publishedAt: string;
  updatedAt: string;
}

export interface AdminArticlesResponse {
  summary: {
    total: number;
    published: number;
    draft: number;
    hidden: number;
  };
  items: AdminArticleItem[];
}
