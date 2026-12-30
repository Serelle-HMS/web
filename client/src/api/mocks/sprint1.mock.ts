import { SLOT_CAPACITY } from '../../lib/rules';
import { addDays, isSlotEnded, isWeekday, mondayOf, nextWorkingDay, todayVN } from '../../lib/time';
import type {
  Appointment,
  AppointmentListResponse,
  AppointmentStatusFilter,
  CancelAppointmentResponse,
  Invoice,
  DateInfo,
  DoctorAppointmentDetail,
  DoctorDayAppointments,
  DoctorMe,
  DoctorPatientsResponse,
  DoctorSchedule,
  PaymentInfo,
  PaymentMethod,
  Profile,
  Province,
  SlotInfo,
  TimeSlot,
} from '../types';
import { MOCK_APPOINTMENT } from './appointment.mock';
import {
  findLiveHealthPackageMock,
  getSyncedVisitOverlayMock,
  syncAppointmentToAdminMock,
  syncPatientProfileToAdminMock,
} from './admin.mock';
import { findPreviewProvider } from './booking-providers.mock';
import { createMockApiError, isMockApiError, type MockApiErrorShape } from './errors.mock';

export { createMockApiError, isMockApiError, type MockApiErrorShape };

/**
 * Biến bật/tắt các tình huống lỗi khi chạy VITE_USE_MOCKS=true.
 * Có thể bật qua biến môi trường `VITE_MOCK_TOO_MANY_PENDING=true` trong client/.env.local
 * hoặc chỉnh trực tiếp `MOCK_SPRINT1_FLAGS.tooManyPending = true` khi kiểm thử P6/P7.
 */
export const MOCK_SPRINT1_FLAGS = {
  tooManyPending: import.meta.env.VITE_MOCK_TOO_MANY_PENDING === 'true',
};

// Danh sách 34 tỉnh/thành mới đồng bộ với server/src/data/provinces.ts
export const MOCK_PROVINCES: Province[] = [
  { code: '01', name: 'Thành phố Hà Nội' },
  { code: '04', name: 'Tỉnh Cao Bằng' },
  { code: '08', name: 'Tỉnh Tuyên Quang' },
  { code: '11', name: 'Tỉnh Điện Biên' },
  { code: '12', name: 'Tỉnh Lai Châu' },
  { code: '14', name: 'Tỉnh Sơn La' },
  { code: '15', name: 'Tỉnh Lào Cai' },
  { code: '19', name: 'Tỉnh Thái Nguyên' },
  { code: '20', name: 'Tỉnh Lạng Sơn' },
  { code: '22', name: 'Tỉnh Quảng Ninh' },
  { code: '24', name: 'Tỉnh Bắc Ninh' },
  { code: '25', name: 'Tỉnh Phú Thọ' },
  { code: '31', name: 'Thành phố Hải Phòng' },
  { code: '33', name: 'Tỉnh Hưng Yên' },
  { code: '37', name: 'Tỉnh Ninh Bình' },
  { code: '38', name: 'Tỉnh Thanh Hóa' },
  { code: '40', name: 'Tỉnh Nghệ An' },
  { code: '42', name: 'Tỉnh Hà Tĩnh' },
  { code: '44', name: 'Tỉnh Quảng Trị' },
  { code: '46', name: 'Thành phố Huế' },
  { code: '48', name: 'Thành phố Đà Nẵng' },
  { code: '51', name: 'Tỉnh Quảng Ngãi' },
  { code: '52', name: 'Tỉnh Gia Lai' },
  { code: '56', name: 'Tỉnh Khánh Hòa' },
  { code: '66', name: 'Tỉnh Đắk Lắk' },
  { code: '68', name: 'Tỉnh Lâm Đồng' },
  { code: '75', name: 'Tỉnh Đồng Nai' },
  { code: '79', name: 'Thành phố Hồ Chí Minh' },
  { code: '80', name: 'Tỉnh Tây Ninh' },
  { code: '82', name: 'Tỉnh Đồng Tháp' },
  { code: '86', name: 'Tỉnh Vĩnh Long' },
  { code: '91', name: 'Tỉnh An Giang' },
  { code: '92', name: 'Thành phố Cần Thơ' },
  { code: '96', name: 'Tỉnh Cà Mau' },
];

let mockProfile: Profile = {
  patientCode: 'BN000001',
  email: 'benhnhan@serelle.test',
  fullName: 'Nguyễn Thị Hoa',
  dateOfBirth: '1995-04-12',
  gender: 'FEMALE',
  phone: '0901234567',
  provinceCode: '79',
  provinceName: 'Thành phố Hồ Chí Minh',
  ward: 'Phường Phú Nhuận',
  street: '48 Đường Hoa Lan',
  allergyStatus: 'HAS',
  allergyNote: 'Dị ứng penicillin',
};

export function getProvincesMock(): Province[] {
  return MOCK_PROVINCES;
}

export function getProfileMock(): Profile {
  return { ...mockProfile };
}

export function updateProfileMock(body: unknown): Profile {
  if (typeof body === 'object' && body !== null) {
    const input = body as Partial<Profile>;
    const provinceCode = input.provinceCode ?? mockProfile.provinceCode;
    const provinceName =
      MOCK_PROVINCES.find((p) => p.code === provinceCode)?.name ?? mockProfile.provinceName;
    mockProfile = {
      ...mockProfile,
      ...input,
      provinceCode,
      provinceName,
      allergyNote: input.allergyStatus === 'HAS' ? (input.allergyNote ?? null) : null,
    };
    syncPatientProfileToAdminMock({
      email: mockProfile.email,
      fullName: mockProfile.fullName,
      patientCode: mockProfile.patientCode,
      dateOfBirth: mockProfile.dateOfBirth,
      phone: mockProfile.phone,
    });
  }
  return { ...mockProfile };
}

/** Trả danh sách ngày làm việc trong 30 ngày tới, luôn có mẫu ALL_SLOTS_PASSED và FULL để kiểm thử Q12. */
export function getDoctorDatesMock(): DateInfo[] {
  const today = todayVN();
  const weekdays: string[] = [];
  for (let offset = 0; offset <= 30; offset += 1) {
    const d = addDays(today, offset);
    if (isWeekday(d)) {
      weekdays.push(d);
    }
  }

  return weekdays.map((date, idx) => {
    if (idx === 0) {
      return { date, selectable: false, reason: 'ALL_SLOTS_PASSED' };
    }
    if (idx === 2) {
      return { date, selectable: false, reason: 'FULL' };
    }
    return { date, selectable: true, reason: null };
  });
}

/** Trả đủ cả 4 trạng thái khung giờ (PASSED, FULL, ALMOST_FULL, AVAILABLE) cho P5b. */
export function getDoctorSlotsMock(): SlotInfo[] {
  return [
    {
      timeSlot: '07:00',
      booked: 8,
      capacity: SLOT_CAPACITY,
      remaining: 7,
      state: 'PASSED',
    },
    {
      timeSlot: '09:00',
      booked: SLOT_CAPACITY,
      capacity: SLOT_CAPACITY,
      remaining: 0,
      state: 'FULL',
    },
    {
      timeSlot: '13:00',
      booked: SLOT_CAPACITY - 2,
      capacity: SLOT_CAPACITY,
      remaining: 2,
      state: 'ALMOST_FULL',
    },
    {
      timeSlot: '15:00',
      booked: 6,
      capacity: SLOT_CAPACITY,
      remaining: 9,
      state: 'AVAILABLE',
    },
  ];
}

const bookingStorage = 'serelle-preview-appointments';
const appointmentPackageSlugs = new Map<number, string>();
const createdAppointments = new Map<number, Appointment>();
try {
  const stored = JSON.parse(sessionStorage.getItem(bookingStorage) ?? '[]') as Appointment[];
  for (const item of stored) {
    if (findPreviewProvider(item.doctor.id)) createdAppointments.set(item.id, item);
  }
} catch {
  // The mock works in memory when session storage is unavailable.
}

if (createdAppointments.size === 0) {
  const upcomingProvider = findPreviewProvider(1);
  if (upcomingProvider) {
    createdAppointments.set(1, {
      ...MOCK_APPOINTMENT,
      id: 1,
      status: 'PAID',
      visitStatus: 'WAITING',
      ticketNumber: 4,
      date: addDays(todayVN(), 2),
      timeSlot: '09:00',
      specialty: { id: upcomingProvider.specialty.id, name: upcomingProvider.specialty.name },
      doctor: {
        id: upcomingProvider.doctor.id,
        fullName: upcomingProvider.doctor.fullName,
        title: upcomingProvider.doctor.title,
        room: upcomingProvider.doctor.room,
        floor: upcomingProvider.doctor.floor,
      },
      price: upcomingProvider.specialty.price,
      invoiceNumber: 'INV-20261224-0001',
      hasResult: false,
      payment: {
        method: 'QR',
        status: 'PAID',
        paidAt: new Date().toISOString(),
        refundedAt: null,
      },
    });
  }
  const pastProvider = findPreviewProvider(1);
  if (pastProvider) {
    createdAppointments.set(9001, {
      ...MOCK_APPOINTMENT,
      id: 9001,
      status: 'PAID',
      visitStatus: 'COMPLETED',
      ticketNumber: 12,
      date: addDays(todayVN(), -5),
      timeSlot: '09:00',
      specialty: { id: pastProvider.specialty.id, name: pastProvider.specialty.name },
      doctor: {
        id: pastProvider.doctor.id,
        fullName: pastProvider.doctor.fullName,
        title: pastProvider.doctor.title,
        room: pastProvider.doctor.room,
        floor: pastProvider.doctor.floor,
      },
      price: pastProvider.specialty.price,
      invoiceNumber: 'INV-20261219-0012',
      hasResult: true,
      payment: {
        method: 'QR',
        status: 'PAID',
        paidAt: addDays(todayVN(), -6) + 'T09:00:00.000Z',
        refundedAt: null,
      },
    });
  }
}

function saveAppointment(appointment: Appointment) {
  createdAppointments.set(appointment.id, appointment);
  syncAppointmentToAdminMock(appointment, appointmentPackageSlugs.get(appointment.id));
  try {
    sessionStorage.setItem(bookingStorage, JSON.stringify([...createdAppointments.values()]));
  } catch {
    // Storage may be disabled in the preview.
  }
}

for (const appt of createdAppointments.values()) {
  syncAppointmentToAdminMock(appt, appointmentPackageSlugs.get(appt.id));
}

function withSyncedVisitOverlay(appt: Appointment): Appointment {
  if (appt.status !== 'PAID') return appt;
  const overlay = getSyncedVisitOverlayMock(appt.id);
  if (!overlay) return appt;
  return {
    ...appt,
    visitStatus: overlay.visitStatus,
    hasResult: overlay.hasResult ?? appt.hasResult,
  };
}

export function findDemoAppointment(id: number): Appointment {
  const appointment = createdAppointments.get(id);
  if (appointment) return withSyncedVisitOverlay(appointment);
  if (id === MOCK_APPOINTMENT.id) return withSyncedVisitOverlay(MOCK_APPOINTMENT);
  throw createMockApiError(404, 'NOT_FOUND');
}

export function listDemoAppointments(status: AppointmentStatusFilter): AppointmentListResponse {
  const all = [...createdAppointments.values()].map(withSyncedVisitOverlay);
  const counts = {
    ALL: all.length,
    PENDING_PAYMENT: all.filter((item) => item.status === 'PENDING_PAYMENT').length,
    PAID: all.filter((item) => item.status === 'PAID').length,
    EXPIRED: all.filter((item) => item.status === 'EXPIRED').length,
    CANCELLED: all.filter((item) => item.status === 'CANCELLED').length,
  };
  const selected = status === 'ALL' ? all : all.filter((item) => item.status === status);
  const today = todayVN();
  const byDate = (a: Appointment, b: Appointment) =>
    `${a.date} ${a.timeSlot}`.localeCompare(`${b.date} ${b.timeSlot}`);
  const isExpiredPending = (item: Appointment) =>
    item.status === 'PENDING_PAYMENT' && isSlotEnded(item.date, item.timeSlot);
  return {
    counts,
    today: selected.filter((item) => item.date === today && !isExpiredPending(item)).sort(byDate),
    upcoming: selected.filter((item) => item.date > today).sort(byDate),
    past: selected
      .filter((item) => item.date < today || (item.date === today && isExpiredPending(item)))
      .sort((a, b) => byDate(b, a)),
  };
}

export function cancelDemoAppointment(id: number): CancelAppointmentResponse {
  const existing = findDemoAppointment(id);
  if (
    existing.status !== 'PENDING_PAYMENT' &&
    !(existing.status === 'PAID' && existing.visitStatus === 'WAITING')
  ) {
    throw createMockApiError(409, 'NOT_CANCELLABLE');
  }
  const refundAmount = existing.status === 'PAID' ? existing.price : 0;
  const appointment: Appointment = {
    ...existing,
    status: 'CANCELLED',
    payment: existing.payment
      ? { ...existing.payment, status: 'REFUNDED', refundedAt: new Date().toISOString() }
      : null,
  };
  saveAppointment(appointment);
  return { appointment, refundAmount };
}

export function getDemoInvoice(id: number): Invoice {
  const appointment = findDemoAppointment(id);
  if (appointment.status !== 'PAID' || !appointment.invoiceNumber || !appointment.payment) {
    throw createMockApiError(404, 'NOT_FOUND');
  }
  return {
    invoiceNumber: appointment.invoiceNumber,
    issuedDate: appointment.payment.paidAt,
    seller: { ...appointment.clinic, email: 'hotro@serelle.vn' },
    buyer: {
      fullName: appointment.patient.fullName,
      patientCode: appointment.patient.patientCode,
      email: appointment.patient.email,
    },
    paymentMethod: appointment.payment.method,
    items: [{ description: `Khám ${appointment.specialty.name}`, amount: appointment.price }],
    total: appointment.price,
  };
}

export function createAppointmentMock(body: unknown): Appointment {
  if (
    MOCK_SPRINT1_FLAGS.tooManyPending ||
    [...createdAppointments.values()].some((item) => item.status === 'PENDING_PAYMENT')
  ) {
    throw createMockApiError(409, 'TOO_MANY_PENDING');
  }

  const payload =
    typeof body === 'object' && body !== null
      ? (body as {
          doctorId?: number;
          date?: string;
          timeSlot?: TimeSlot;
          hasInsurance?: boolean;
          packageSlug?: string;
        })
      : {};

  const provider =
    typeof payload.doctorId === 'number' ? findPreviewProvider(payload.doctorId) : undefined;
  if (!provider) throw createMockApiError(404, 'NOT_FOUND');
  if (!provider.isAccepting) {
    throw createMockApiError(
      409,
      'NOT_ACCEPTING',
      'Bác sĩ hoặc chuyên khoa này đang tạm ngưng nhận khám.',
    );
  }
  const { specialty, doctor: doctorCard } = provider;
  const selectedPkg = payload.packageSlug
    ? findLiveHealthPackageMock(payload.packageSlug)
    : undefined;
  if (payload.packageSlug && !selectedPkg) {
    throw createMockApiError(409, 'NOT_ACCEPTING', 'Gói khám này hiện đã tạm ngưng áp dụng.');
  }
  const effectivePrice =
    selectedPkg && selectedPkg.price !== null ? selectedPkg.price : specialty.price;

  const id = Math.max(99, ...createdAppointments.keys()) + 1;
  if (selectedPkg) {
    appointmentPackageSlugs.set(id, selectedPkg.slug);
  }

  const appointment: Appointment = {
    id,
    status: 'PENDING_PAYMENT',
    visitStatus: null,
    ticketNumber: null,
    date: payload.date ?? todayVN(),
    timeSlot: payload.timeSlot ?? '15:00',
    specialty: { id: specialty.id, name: specialty.name },
    doctor: {
      id: doctorCard.id,
      fullName: doctorCard.fullName,
      title: doctorCard.title,
      room: doctorCard.room,
      floor: doctorCard.floor,
    },
    hasInsurance: payload.hasInsurance ?? true,
    price: effectivePrice,
    patient: {
      fullName: mockProfile.fullName,
      patientCode: mockProfile.patientCode,
      email: mockProfile.email,
      allergyStatus: mockProfile.allergyStatus,
      allergyNote: mockProfile.allergyNote,
    },
    clinic: {
      name: 'Phòng khám SERELLE',
      address: 'Khu phố 34, Phường Linh Xuân, TP. Hồ Chí Minh',
    },
    payment: null,
    invoiceNumber: null,
    hasResult: false,
    createdAt: new Date().toISOString(),
  };

  saveAppointment(appointment);
  return appointment;
}

export function getPaymentInfoMock(appointmentId: number): PaymentInfo {
  const appt = findDemoAppointment(appointmentId);
  if (appt.status !== 'PENDING_PAYMENT') throw createMockApiError(409, 'NOT_PENDING_PAYMENT');
  return {
    amount: appt.price,
    bankName: 'Vietcombank',
    accountNumber: '1028492019',
    accountName: 'PHONG KHAM SERELLE',
    transferContent: `SERELLE ${appt.id}`,
  };
}

export function payAppointmentMock(appointmentId: number, body: unknown): Appointment {
  const existing = findDemoAppointment(appointmentId);
  if (existing.status !== 'PENDING_PAYMENT') throw createMockApiError(409, 'NOT_PENDING_PAYMENT');
  const method: PaymentMethod =
    typeof body === 'object' &&
    body !== null &&
    (body as { method?: PaymentMethod }).method === 'EWALLET'
      ? 'EWALLET'
      : 'QR';

  const year = existing.date.slice(0, 4);
  const paid: Appointment = {
    ...existing,
    status: 'PAID',
    visitStatus: 'WAITING',
    ticketNumber:
      existing.ticketNumber ??
      Math.max(
        0,
        ...[...createdAppointments.values()]
          .filter(
            (item) =>
              item.doctor.id === existing.doctor.id &&
              item.date === existing.date &&
              item.timeSlot === existing.timeSlot,
          )
          .map((item) => item.ticketNumber ?? 0),
      ) + 1,
    invoiceNumber: existing.invoiceNumber ?? `HD-${year}-${String(appointmentId).padStart(6, '0')}`,
    payment: {
      method,
      status: 'PAID',
      paidAt: new Date().toISOString(),
      refundedAt: null,
    },
  };
  saveAppointment(paid);
  return paid;
}

export function getDoctorMeMock(): DoctorMe {
  return {
    id: 1,
    fullName: 'Nguyễn Văn An',
    title: 'BS.',
    email: 'bs.tieuhoa1@serelle.test',
    avatarUrl: '/images/doctors/bs-nguyen-van-an.jpg',
    specialty: {
      id: 1,
      name: 'Tiêu hóa',
      price: 150000,
    },
    room: 'Phòng 101',
    floor: 'Tầng 1',
    capacityPerSlot: SLOT_CAPACITY,
    todayCount: 6,
  };
}

export function getDoctorScheduleMock(weekStartParam?: string | null): DoctorSchedule {
  const weekStart =
    weekStartParam && /^\d{4}-\d{2}-\d{2}$/.test(weekStartParam)
      ? mondayOf(weekStartParam)
      : mondayOf(todayVN());

  const slotTemplates: { booked: number; state: SlotInfo['state'] }[][] = [
    [
      { booked: 6, state: 'AVAILABLE' },
      { booked: 13, state: 'ALMOST_FULL' },
      { booked: 4, state: 'AVAILABLE' },
      { booked: 2, state: 'AVAILABLE' },
    ],
    [
      { booked: 15, state: 'FULL' },
      { booked: 9, state: 'AVAILABLE' },
      { booked: 5, state: 'AVAILABLE' },
      { booked: 0, state: 'AVAILABLE' },
    ],
    [
      { booked: 4, state: 'AVAILABLE' },
      { booked: 7, state: 'AVAILABLE' },
      { booked: 12, state: 'ALMOST_FULL' },
      { booked: 3, state: 'AVAILABLE' },
    ],
    [
      { booked: 3, state: 'AVAILABLE' },
      { booked: 6, state: 'AVAILABLE' },
      { booked: 2, state: 'AVAILABLE' },
      { booked: 1, state: 'AVAILABLE' },
    ],
    [
      { booked: 5, state: 'AVAILABLE' },
      { booked: 4, state: 'AVAILABLE' },
      { booked: 0, state: 'AVAILABLE' },
      { booked: 0, state: 'AVAILABLE' },
    ],
  ];

  const times: TimeSlot[] = ['07:00', '09:00', '13:00', '15:00'];

  return {
    weekStart,
    days: slotTemplates.map((daySlots, idx) => {
      const date = addDays(weekStart, idx);
      const slots = times.map((timeSlot, slotIdx) => ({
        timeSlot,
        booked: daySlots[slotIdx].booked,
        capacity: SLOT_CAPACITY,
        state: daySlots[slotIdx].state,
      }));
      const total = slots.reduce((sum, s) => sum + s.booked, 0);
      return { date, total, slots };
    }),
  };
}

export function getDoctorDayAppointmentsMock(dateParam?: string | null): DoctorDayAppointments {
  const date = dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : todayVN();
  return {
    date,
    counts: {
      WAITING: 2,
      ARRIVED: 1,
      IN_PROGRESS: 1,
      COMPLETED: 1,
      NO_SHOW: 1,
    },
    slots: [
      {
        timeSlot: '07:00',
        booked: 2,
        capacity: SLOT_CAPACITY,
        appointments: [
          {
            id: 11,
            ticketNumber: 1,
            patient: {
              id: 2,
              fullName: 'Trần Minh Quân',
              patientCode: 'BN000002',
              gender: 'MALE',
              birthYear: 1988,
              allergyStatus: 'NONE',
              allergyNote: null,
            },
            hasInsurance: true,
            visitStatus: 'COMPLETED',
          },
          {
            id: 12,
            ticketNumber: 2,
            patient: {
              id: 3,
              fullName: 'Lê Ngọc Anh',
              patientCode: 'BN000003',
              gender: 'FEMALE',
              birthYear: 1992,
              allergyStatus: 'UNDECLARED',
              allergyNote: null,
            },
            hasInsurance: false,
            visitStatus: 'NO_SHOW',
          },
        ],
      },
      {
        timeSlot: '09:00',
        booked: 3,
        capacity: SLOT_CAPACITY,
        appointments: [
          {
            id: 1,
            ticketNumber: 1,
            patient: {
              id: 1,
              fullName: 'Nguyễn Thị Hoa',
              patientCode: 'BN000001',
              gender: 'FEMALE',
              birthYear: 1995,
              allergyStatus: 'HAS',
              allergyNote: 'Dị ứng penicillin',
            },
            hasInsurance: true,
            visitStatus: 'IN_PROGRESS',
          },
          {
            id: 13,
            ticketNumber: 2,
            patient: {
              id: 4,
              fullName: 'Phạm Quốc Bảo',
              patientCode: 'BN000004',
              gender: 'MALE',
              birthYear: 1984,
              allergyStatus: 'NONE',
              allergyNote: null,
            },
            hasInsurance: true,
            visitStatus: 'ARRIVED',
          },
          {
            id: 14,
            ticketNumber: 3,
            patient: {
              id: 5,
              fullName: 'Đỗ Thanh Tâm',
              patientCode: 'BN000005',
              gender: 'FEMALE',
              birthYear: 2000,
              allergyStatus: 'UNDECLARED',
              allergyNote: null,
            },
            hasInsurance: false,
            visitStatus: 'WAITING',
          },
        ],
      },
      {
        timeSlot: '13:00',
        booked: 1,
        capacity: SLOT_CAPACITY,
        appointments: [
          {
            id: 15,
            ticketNumber: 1,
            patient: {
              id: 6,
              fullName: 'Võ Hoàng Nam',
              patientCode: 'BN000006',
              gender: 'MALE',
              birthYear: 1990,
              allergyStatus: 'HAS',
              allergyNote: 'Dị ứng hải sản',
            },
            hasInsurance: true,
            visitStatus: 'WAITING',
          },
        ],
      },
      {
        timeSlot: '15:00',
        booked: 0,
        capacity: SLOT_CAPACITY,
        appointments: [],
      },
    ],
  };
}

export function getDoctorAppointmentDetailMock(appointmentId: number): DoctorAppointmentDetail {
  return {
    id: appointmentId,
    ticketNumber: 1,
    date: todayVN(),
    timeSlot: '09:00',
    visitStatus: 'IN_PROGRESS',
    hasInsurance: true,
    reason: null,
    patient: {
      id: 1,
      fullName: 'Nguyễn Thị Hoa',
      patientCode: 'BN000001',
      gender: 'FEMALE',
      dateOfBirth: '1995-04-12',
      phone: '0901234567',
      allergyStatus: 'HAS',
      allergyNote: 'Dị ứng penicillin',
    },
    previousVisit: {
      appointmentId: 90,
      date: addDays(todayVN(), -14),
      specialty: { id: 1, name: 'Tiêu hóa' },
      doctorName: 'BS. Nguyễn Văn An',
      summary: 'Viêm dạ dày nhẹ do trào ngược. Tái khám sau 2 tuần.',
      images: [],
    },
  };
}

export function getDoctorPatientsMock(queryString: string): DoctorPatientsResponse {
  const params = new URLSearchParams(queryString);
  const q = (params.get('q') ?? '').trim().toLowerCase();
  const filter = params.get('filter') ?? 'ALL';

  const allItems: DoctorPatientsResponse['items'] = [
    {
      id: 1,
      fullName: 'Nguyễn Thị Hoa',
      patientCode: 'BN000001',
      gender: 'FEMALE',
      age: 31,
      allergyStatus: 'HAS',
      allergyNote: 'Dị ứng penicillin',
      lastVisitDate: addDays(todayVN(), -7),
      lastSummary: 'Viêm dạ dày nhẹ do trào ngược.',
      followUpDate: nextWorkingDay(addDays(todayVN(), 7)),
    },
    {
      id: 2,
      fullName: 'Trần Minh Quân',
      patientCode: 'BN000002',
      gender: 'MALE',
      age: 38,
      allergyStatus: 'NONE',
      allergyNote: null,
      lastVisitDate: todayVN(),
      lastSummary: 'Rối loạn tiêu hóa nhẹ, đáp ứng tốt với điều trị.',
      followUpDate: null,
    },
    {
      id: 3,
      fullName: 'Lê Ngọc Anh',
      patientCode: 'BN000003',
      gender: 'FEMALE',
      age: 34,
      allergyStatus: 'UNDECLARED',
      allergyNote: null,
      lastVisitDate: addDays(todayVN(), -12),
      lastSummary: 'Đau thượng vị, hẹn làm xét nghiệm HP.',
      followUpDate: nextWorkingDay(addDays(todayVN(), 4)),
    },
  ];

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
    items: filtered,
    page: 1,
    pageSize: 10,
    total: filtered.length,
    counts: {
      all: allItems.length,
      visitedThisWeek: 2,
      followUp: allItems.filter((i) => i.followUpDate !== null).length,
      allergy: allItems.filter((i) => i.allergyStatus === 'HAS').length,
      undeclared: allItems.filter((i) => i.allergyStatus === 'UNDECLARED').length,
    },
  };
}
