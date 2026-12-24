import type {
  AppointmentStatusFilter,
  ExamResultDetail,
  ExamResultListItem,
  MedicationReminder,
  MedicationRemindersResponse,
  NotificationItem,
  PrescriptionMedication,
  User,
} from '../previewTypes';
import {
  findPreviewProvider,
  getClinicWeekdays,
  getPreviewDoctors,
  getPreviewSpecialties,
} from './admin-preview-booking-providers.mock';
import {
  checkActiveSessionLockedMock,
  createAdminDoctorMock,
  getAdminAgeGroupsMock,
  getAdminAppointmentsMock,
  getAdminArticlesMock,
  getAdminAuditActorsMock,
  getAdminAuditLogsMock,
  getAdminDoctorsMock,
  getAdminPackagesMock,
  getAdminPatientsByWeekMock,
  getAdminPatientsMock,
  getAdminPaymentsMock,
  getAdminSpecialtiesMock,
  getAdminStatsCapacityMock,
  getAdminStatsPatientsMock,
  getAdminStatsReturnRateMock,
  getAdminUpcomingStatsMock,
  getAdminVisitsByMonthMock,
  getAdminVisitsBySpecialtyMock,
  getAuditActorForUserMock,
  getLiveHealthPackagesMock,
  getPublishedArticlesPublicMock,
  resolveMockLoginUser,
  saveAdminArticleMock,
  toggleDoctorAcceptingMock,
  toggleUserLockMock,
  updateAdminPackageMock,
  updateAdminSpecialtyMock,
  writeAuditMock,
} from './admin-preview-admin.mock';
import { dayjs } from '../../lib/time';
import {
  cancelDemoAppointment,
  createAppointmentMock,
  findDemoAppointment,
  getDemoInvoice,
  listDemoAppointments,
  getDoctorDatesMock,
  getDoctorScheduleMock,
  getDoctorSlotsMock,
  createMockApiError,
  getPaymentInfoMock,
  getProfileMock,
  getProvincesMock,
  isMockApiError,
  MOCK_SPRINT1_FLAGS,
  payAppointmentMock,
  updateProfileMock,
} from './admin-preview-sprint1.mock';
import {
  confirmDoctorPreVisitPrepMock,
  deleteDoctorExamImageMock,
  getDoctorAppointmentDetailLiveMock,
  getDoctorDayAppointmentsLiveMock,
  getDoctorExamResultMock,
  getDoctorLabResultsMock,
  getDoctorMeFullMock,
  getDoctorPatientRecordMock,
  getDoctorPatientsLiveMock,
  getDoctorPrescriptionsMock,
  getDoctorPreVisitPrepMock,
  saveDoctorExamResultMock,
  updateDoctorVisitStatusMock,
  uploadDoctorExamImageMock,
} from './admin-preview-doctor.mock';
import {
  createPatientAmendmentRequestMock,
  getLatestPublishedVersion,
  getRecordVersionsForDoctorMock,
  getRecordVersionsForPatientMock,
  listDoctorAmendmentsMock,
  listPatientAmendmentRequestsMock,
  reviewDoctorAmendmentMock,
} from './admin-preview-records.mock';

export { isMockApiError, MOCK_SPRINT1_FLAGS };

// Mặc định TẮT. Chỉ bật khi tạo client/.env.local có VITE_USE_MOCKS=true.

const MOCK_DELAY_MS = 120;

function delay(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

function splitPathAndQuery(path: string): { pathname: string; query: string } {
  const index = path.indexOf('?');
  if (index === -1) return { pathname: path, query: '' };
  return { pathname: path.slice(0, index), query: path.slice(index + 1) };
}

const DEMO_PATIENT_USER: User = {
  id: 1,
  email: 'benhnhan@serelle.test',
  role: 'PATIENT',
  fullName: 'Nguyễn Minh An',
  avatarUrl: null,
  hasProfile: true,
};

const MOCK_USER_STORAGE_KEY = 'serelle-ui-preview-session';

function loadInitialMockUser(): User | null {
  try {
    switch (sessionStorage.getItem(MOCK_USER_STORAGE_KEY)) {
      case 'SIGNED_OUT':
        return null;
      case 'ADMIN':
        return {
          id: 99,
          email: 'admin@serelle.test',
          role: 'ADMIN',
          fullName: 'Quản trị viên',
          avatarUrl: null,
          hasProfile: true,
        };
      case 'DOCTOR':
        return {
          ...resolveMockLoginUser('bs.tieuhoa1@serelle.test', 'serelle123'),
          email: 'bacsi@serelle.test',
        };
      case 'PATIENT_NEW':
        return { ...DEMO_PATIENT_USER, hasProfile: false };
      default:
        return DEMO_PATIENT_USER;
    }
  } catch {
    return DEMO_PATIENT_USER;
  }
}
function saveMockUser(user: User | null): User | null {
  mockCurrentUser = user;
  try {
    const token = !user
      ? 'SIGNED_OUT'
      : user.role === 'ADMIN'
        ? 'ADMIN'
        : user.role === 'DOCTOR'
          ? user.email === 'bacsi@serelle.test' || user.email === 'bs.tieuhoa1@serelle.test'
            ? 'DOCTOR'
            : 'SIGNED_OUT'
          : user.hasProfile
            ? 'PATIENT'
            : 'PATIENT_NEW';
    sessionStorage.setItem(MOCK_USER_STORAGE_KEY, token);
  } catch {
    /* demo remains available without storage */
  }
  return user;
}
let mockCurrentUser: User | null = loadInitialMockUser();

const mockExamResults: ExamResultDetail[] = [
  {
    appointmentId: 9001,
    date: dayjs().subtract(5, 'day').format('YYYY-MM-DD'),
    timeSlot: '09:00',
    specialty: { id: 1, name: 'Tiêu hóa' },
    doctor: { id: 1, fullName: 'Nguyễn Văn An', title: 'BS.', room: 'Phòng 101 · Tầng 1' },
    resultText:
      'Viêm sung huyết hang vị dạ dày mức độ nhẹ (K29.5), test HP âm tính. Tiếp tục duy trì chế độ ăn uống điều độ, hạn chế đồ cay nóng, cà phê và tránh nằm ngay sau bữa ăn.',
    labResults: [
      'Test hơi thở C13-Urea (H. pylori) | Âm tính | DOB | < 4.0 | NORMAL',
      'WBC (Bạch cầu) | 7.4 | G/L | 4.0 – 10.0 | NORMAL',
      'ALT (SGPT) | 46 | U/L | ≤ 40 | HIGH',
      'AST (SGOT) | 31 | U/L | ≤ 37 | NORMAL',
      'Siêu âm ổ bụng tổng quát: Gan nhiễm mỡ nhẹ độ I, đường mật không giãn.',
    ].join('\n'),
    images: [
      {
        id: 1,
        name: 'sieu-am-o-bung-tong-quat',
        fileName: 'sieu-am-o-bung-tong-quat.jpg',
        size: 184200,
        url: '/images/specialty-detail/gan-tuy-mat-overview.webp',
      },
    ],
    prescription: [
      {
        id: 1,
        name: 'Esomeprazole 40mg (Nexium)',
        dosage: '1 viên/ngày · 14 ngày',
        instructions: 'Uống 1 viên buổi sáng trước ăn 30 phút',
      },
      {
        id: 2,
        name: 'Gaviscon Dual Action (gói 10ml)',
        dosage: '2 gói/ngày · 14 ngày',
        instructions: 'Uống buổi trưa và buổi tối sau ăn 30 phút',
      },
      {
        id: 3,
        name: 'Rebamipide 100mg',
        dosage: '2 viên/ngày · 14 ngày',
        instructions: 'Uống sáng 1 viên, tối 1 viên sau ăn',
      },
    ],
    followUpDate: dayjs().add(14, 'day').format('YYYY-MM-DD'),
  },
  {
    appointmentId: 8842,
    date: dayjs().subtract(38, 'day').format('YYYY-MM-DD'),
    timeSlot: '07:00',
    specialty: { id: 2, name: 'Nội tiết' },
    doctor: { id: 3, fullName: 'Lê Hoàng Cường', title: 'BS.', room: 'Phòng 103 · Tầng 1' },
    resultText:
      'Rối loạn dung nạp đường huyết lúc đói (R73.0), mỡ máu LDL-C tăng nhẹ. Tư vấn điều chỉnh dinh dưỡng giảm tinh bột nhanh, tăng vận động 150 phút/tuần và kiểm tra lại sau 3 tháng.',
    labResults: [
      'Glucose máu đói | 6.3 | mmol/L | 3.9 – 5.9 | HIGH',
      'HbA1c | 5.8 | % | 4.0 – 6.0 | NORMAL',
      'LDL-Cholesterol | 3.7 | mmol/L | ≤ 3.4 | HIGH',
      'HDL-Cholesterol | 1.28 | mmol/L | > 1.03 | NORMAL',
    ].join('\n'),
    images: [],
    prescription: [
      {
        id: 4,
        name: 'Omega-3 EPA/DHA 1000mg',
        dosage: '1 viên/ngày · 30 ngày',
        instructions: 'Uống buổi tối ngay sau bữa ăn',
      },
    ],
    followUpDate: null,
  },
];

let mockNotifications: NotificationItem[] = [
  {
    id: 1,
    type: 'RESULT_READY',
    title: 'Đã có kết quả khám & đơn thuốc khoa Tiêu hóa',
    body: 'BS. Nguyễn Văn An đã hoàn tất kết luận lâm sàng, bảng chỉ số xét nghiệm và đơn thuốc ngoại trú.',
    createdAt: dayjs().subtract(2, 'hour').toISOString(),
    isRead: false,
    target: { type: 'RESULT', id: 9001 },
  },
  {
    id: 2,
    type: 'FOLLOW_UP',
    title: 'Nhắc lịch hẹn tái khám chuyên khoa Tiêu hóa',
    body: `Bác sĩ hẹn kiểm tra lại sau điều trị vào ngày ${dayjs().add(14, 'day').format('DD/MM/YYYY')}.`,
    createdAt: dayjs().subtract(6, 'hour').toISOString(),
    isRead: false,
    target: { type: 'RESULT', id: 9001 },
  },
  {
    id: 3,
    type: 'PAYMENT_SUCCESS',
    title: 'Xác nhận thanh toán & cấp phiếu khám điện tử',
    body: 'Phiếu khám khoa Tiêu hóa đã được thanh toán thành công và xuất hóa đơn GTGT điện tử.',
    createdAt: dayjs().subtract(1, 'day').toISOString(),
    isRead: true,
    target: { type: 'APPOINTMENT', id: 1 },
  },
];

let mockReminders: MedicationReminder[] = [
  {
    id: 1,
    time: '07:30',
    enabled: true,
    appointmentId: 9001,
    medications: [
      {
        name: 'Esomeprazole 40mg (Nexium)',
        dosage: '1 viên/ngày · 14 ngày',
        instructions: 'Uống 1 viên buổi sáng trước ăn 30 phút',
      },
    ],
  },
  {
    id: 2,
    time: '19:30',
    enabled: true,
    appointmentId: 9001,
    medications: [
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
];
let nextReminderId = 3;

/**
 * Trả dữ liệu giả đúng kiểu trong client/src/api/types.ts khi VITE_USE_MOCKS=true.
 * Nếu API chưa có mock tương ứng, trả undefined để apiClient gọi thẳng máy chủ thật.
 */
export async function resolveMockResponse<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T | undefined> {
  const normalizedMethod = method.toUpperCase();
  const { pathname, query } = splitPathAndQuery(path);
  const params = new URLSearchParams(query);

  // P1 · Đăng nhập / Đăng xuất / Phiên hiện tại (Demo local)
  if (normalizedMethod === 'GET' && pathname === '/api/auth/me') {
    await delay(MOCK_DELAY_MS);
    if (!mockCurrentUser) throw createMockApiError(401, 'UNAUTHENTICATED');
    if (checkActiveSessionLockedMock(mockCurrentUser)) {
      saveMockUser(null);
      throw createMockApiError(
        403,
        'ACCOUNT_LOCKED',
        'Tài khoản đã bị khóa. Liên hệ phòng khám để được hỗ trợ.',
      );
    }
    return { user: mockCurrentUser } as T;
  }
  if (normalizedMethod === 'POST' && pathname === '/api/auth/login') {
    await delay(MOCK_DELAY_MS);
    const payload = (body ?? {}) as { email?: string; password?: string };
    const email = (payload.email ?? '').trim().toLowerCase();
    const password = payload.password ?? '';
    if (!email.endsWith('@serelle.test'))
      throw createMockApiError(
        400,
        'VALIDATION_ERROR',
        'Chỉ sử dụng tài khoản demo @serelle.test.',
      );
    const normalizedPassword = password === 'demo123' ? 'serelle123' : password;
    const nextUser =
      email === 'bacsi@serelle.test'
        ? { ...resolveMockLoginUser('bs.tieuhoa1@serelle.test', normalizedPassword), email }
        : resolveMockLoginUser(email, normalizedPassword);
    return { user: saveMockUser(nextUser) } as T;
  }
  if (normalizedMethod === 'POST' && pathname === '/api/auth/register') {
    await delay(MOCK_DELAY_MS);
    const nextUser: User = {
      ...DEMO_PATIENT_USER,
      email: DEMO_PATIENT_USER.email,
      hasProfile: false,
    };
    return { user: saveMockUser(nextUser) } as T;
  }
  if (normalizedMethod === 'POST' && pathname === '/api/auth/logout') {
    await delay(MOCK_DELAY_MS);
    saveMockUser(null);
    return undefined as T;
  }
  if (normalizedMethod === 'POST' && pathname === '/api/auth/reset-password') {
    await delay(MOCK_DELAY_MS);
    return { ok: true } as T;
  }

  // P2 · Hồ sơ & Địa chỉ
  if (normalizedMethod === 'GET' && pathname === '/api/me/profile') {
    await delay(MOCK_DELAY_MS);
    return { profile: getProfileMock() } as T;
  }
  if (normalizedMethod === 'PUT' && pathname === '/api/me/profile') {
    await delay(MOCK_DELAY_MS);
    return { profile: updateProfileMock(body) } as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/locations/provinces') {
    await delay(MOCK_DELAY_MS);
    return getProvincesMock() as T;
  }

  // P0 · Gói khám & dịch vụ (đồng bộ trực tiếp với bảng giá Admin A4)
  if (normalizedMethod === 'GET' && pathname === '/api/health-packages') {
    await delay(MOCK_DELAY_MS);
    return getLiveHealthPackagesMock() as T;
  }

  // P5a & P5b · Chuyên khoa, bác sĩ, ngày, khung giờ
  if (normalizedMethod === 'GET' && pathname === '/api/specialties') {
    await delay(MOCK_DELAY_MS);
    return getPreviewSpecialties() as T;
  }
  const specialtyDoctorsMatch = pathname.match(/^\/api\/specialties\/(\d+)\/doctors$/);
  if (normalizedMethod === 'GET' && specialtyDoctorsMatch) {
    await delay(MOCK_DELAY_MS);
    const doctors = getPreviewDoctors(Number(specialtyDoctorsMatch[1]));
    const date = params.get('date');
    if (!date) return doctors as T;
    const day = dayjs(date).day() + 1;
    return doctors.filter((doctor) => getClinicWeekdays(doctor.id)?.includes(day)) as T;
  }
  const doctorDatesMatch = pathname.match(/^\/api\/doctors\/(\d+)\/dates$/);
  if (normalizedMethod === 'GET' && doctorDatesMatch) {
    if (!findPreviewProvider(Number(doctorDatesMatch[1])))
      throw createMockApiError(404, 'NOT_FOUND');
    await delay(MOCK_DELAY_MS);
    const days = getClinicWeekdays(Number(doctorDatesMatch[1]));
    const dates = getDoctorDatesMock();
    return (days ? dates.filter(({ date }) => days.includes(dayjs(date).day() + 1)) : dates) as T;
  }
  const doctorSlotsMatch = pathname.match(/^\/api\/doctors\/(\d+)\/slots$/);
  if (normalizedMethod === 'GET' && doctorSlotsMatch) {
    const prov = findPreviewProvider(Number(doctorSlotsMatch[1]));
    if (!prov) throw createMockApiError(404, 'NOT_FOUND');
    if (!prov.isAccepting) {
      throw createMockApiError(
        409,
        'NOT_ACCEPTING',
        'Bác sĩ hoặc chuyên khoa này đang tạm ngưng nhận khám.',
      );
    }
    await delay(MOCK_DELAY_MS);
    return getDoctorSlotsMock() as T;
  }

  // P18 · Danh sách bài viết công khai (đồng bộ trạng thái xuất bản từ MR11)
  if (normalizedMethod === 'GET' && pathname === '/api/articles') {
    await delay(MOCK_DELAY_MS);
    return getPublishedArticlesPublicMock() as T;
  }

  // P6/P7, P8, P9 · Đặt lịch & Thanh toán
  if (normalizedMethod === 'GET' && pathname === '/api/appointments') {
    await delay(MOCK_DELAY_MS);
    return listDemoAppointments((params.get('status') ?? 'ALL') as AppointmentStatusFilter) as T;
  }
  const cancelMatch = pathname.match(/^\/api\/appointments\/(\d+)\/cancel$/);
  if (normalizedMethod === 'POST' && cancelMatch) {
    await delay(MOCK_DELAY_MS);
    return cancelDemoAppointment(Number(cancelMatch[1])) as T;
  }
  const invoiceMatch = pathname.match(/^\/api\/appointments\/(\d+)\/invoice$/);
  if (normalizedMethod === 'GET' && invoiceMatch) {
    await delay(MOCK_DELAY_MS);
    return getDemoInvoice(Number(invoiceMatch[1])) as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/me/exam-results') {
    await delay(MOCK_DELAY_MS);
    const synced = mockExamResults.map((item) => {
      const latestPub = getLatestPublishedVersion(item.appointmentId);
      const resultText = latestPub ? latestPub.resultText : item.resultText;
      const images = latestPub ? latestPub.images : item.images;
      const prescription = latestPub ? latestPub.prescription : item.prescription;
      return {
        appointmentId: item.appointmentId,
        date: item.date,
        specialty: item.specialty,
        doctorName: `${item.doctor.title} ${item.doctor.fullName}`,
        summary: resultText.slice(0, 80),
        imageCount: images.length,
        medicationCount: prescription.length,
      } satisfies ExamResultListItem;
    });
    return synced as T;
  }
  const examVersionsMatch = pathname.match(/^\/api\/me\/exam-results\/(\d+)\/versions$/);
  if (normalizedMethod === 'GET' && examVersionsMatch) {
    await delay(MOCK_DELAY_MS);
    return getRecordVersionsForPatientMock(Number(examVersionsMatch[1])) as T;
  }
  const examAmendMatch = pathname.match(/^\/api\/me\/exam-results\/(\d+)\/amendments$/);
  if (normalizedMethod === 'POST' && examAmendMatch) {
    await delay(MOCK_DELAY_MS);
    const created = createPatientAmendmentRequestMock(Number(examAmendMatch[1]), body);
    writeAuditMock(
      getAuditActorForUserMock(mockCurrentUser),
      'CREATE_AMENDMENT',
      `Yêu cầu hiệu chỉnh ${created.requestCode} · ${created.recordCode} v${created.targetVersionNumber}`,
    );
    return created as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/me/amendment-requests') {
    await delay(MOCK_DELAY_MS);
    const apptParam = params.get('appointmentId');
    return listPatientAmendmentRequestsMock(apptParam ? Number(apptParam) : undefined) as T;
  }
  const examDetailMatch = pathname.match(/^\/api\/me\/exam-results\/(\d+)$/);
  if (normalizedMethod === 'GET' && examDetailMatch) {
    await delay(MOCK_DELAY_MS);
    const id = Number(examDetailMatch[1]);
    const found = mockExamResults.find((item) => item.appointmentId === id);
    if (!found) throw createMockApiError(404, 'NOT_FOUND');
    const latestPub = getLatestPublishedVersion(id);
    if (!latestPub) return found as T;
    return {
      ...found,
      resultText: latestPub.resultText,
      labResults: latestPub.labResults,
      followUpDate: latestPub.followUpDate,
      prescription: latestPub.prescription.map((m, i) => ({ id: i + 1, ...m })),
      images: latestPub.images.map((img) => ({
        id: img.id,
        name: img.name,
        fileName: `${img.name}.jpg`,
        size: 184200,
        url: img.url,
      })),
    } as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/me/notifications/unread-count') {
    await delay(MOCK_DELAY_MS);
    return { count: mockNotifications.filter((n) => !n.isRead).length } as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/me/notifications') {
    await delay(MOCK_DELAY_MS);
    const paidUpcoming =
      listDemoAppointments('PAID').upcoming[0] ?? listDemoAppointments('PAID').today[0] ?? null;
    return {
      unreadCount: mockNotifications.filter((n) => !n.isRead).length,
      upcoming: paidUpcoming,
      items: mockNotifications,
    } as T;
  }
  if (normalizedMethod === 'POST' && pathname === '/api/me/notifications/read-all') {
    await delay(MOCK_DELAY_MS);
    mockNotifications = mockNotifications.map((n) => ({ ...n, isRead: true }));
    return { ok: true } as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/me/medication-reminders') {
    await delay(MOCK_DELAY_MS);
    const latest = mockExamResults[0];
    const res: MedicationRemindersResponse = {
      latestPrescription: latest
        ? {
            appointmentId: latest.appointmentId,
            date: latest.date,
            items: latest.prescription,
          }
        : null,
      items: mockReminders,
    };
    return res as T;
  }
  if (normalizedMethod === 'POST' && pathname === '/api/me/medication-reminders') {
    await delay(MOCK_DELAY_MS);
    const payload = body as {
      appointmentId: number;
      time: string;
      medications: PrescriptionMedication[];
    };
    const created: MedicationReminder = {
      id: nextReminderId++,
      time: payload.time,
      enabled: true,
      appointmentId: payload.appointmentId,
      medications: payload.medications,
    };
    mockReminders = [...mockReminders, created];
    return created as T;
  }
  const patchReminderMatch = pathname.match(/^\/api\/me\/medication-reminders\/(\d+)$/);
  if (normalizedMethod === 'PATCH' && patchReminderMatch) {
    await delay(MOCK_DELAY_MS);
    const id = Number(patchReminderMatch[1]);
    const payload = body as { enabled: boolean };
    mockReminders = mockReminders.map((r) =>
      r.id === id ? { ...r, enabled: payload.enabled } : r,
    );
    return { ok: true } as T;
  }
  if (normalizedMethod === 'DELETE' && patchReminderMatch) {
    await delay(MOCK_DELAY_MS);
    const id = Number(patchReminderMatch[1]);
    mockReminders = mockReminders.filter((r) => r.id !== id);
    return undefined as T;
  }
  if (normalizedMethod === 'POST' && pathname === '/api/me/medication-reminders/send-test') {
    await delay(MOCK_DELAY_MS);
    return { ok: true } as T;
  }
  const sendApptReminderMatch = pathname.match(/^\/api\/appointments\/(\d+)\/send-reminder$/);
  if (normalizedMethod === 'POST' && sendApptReminderMatch) {
    await delay(MOCK_DELAY_MS);
    return { ok: true } as T;
  }
  if (normalizedMethod === 'POST' && pathname === '/api/appointments') {
    await delay(MOCK_DELAY_MS);
    return createAppointmentMock(body) as T;
  }
  const paymentInfoMatch = pathname.match(/^\/api\/appointments\/(\d+)\/payment-info$/);
  if (normalizedMethod === 'GET' && paymentInfoMatch) {
    await delay(MOCK_DELAY_MS);
    return getPaymentInfoMock(Number(paymentInfoMatch[1])) as T;
  }
  const payMatch = pathname.match(/^\/api\/appointments\/(\d+)\/pay$/);
  if (normalizedMethod === 'POST' && payMatch) {
    await delay(MOCK_DELAY_MS);
    return payAppointmentMock(Number(payMatch[1]), body) as T;
  }
  const appointmentMatch = pathname.match(/^\/api\/appointments\/(\d+)$/);
  if (normalizedMethod === 'GET' && appointmentMatch) {
    await delay(MOCK_DELAY_MS);
    return findDemoAppointment(Number(appointmentMatch[1])) as T;
  }

  // D1–D6a + MR03 · Cổng bác sĩ
  if (normalizedMethod === 'GET' && pathname === '/api/doctor/me') {
    await delay(MOCK_DELAY_MS);
    return getDoctorMeFullMock(mockCurrentUser) as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/doctor/schedule') {
    await delay(MOCK_DELAY_MS);
    return getDoctorScheduleMock(params.get('weekStart')) as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/doctor/appointments') {
    await delay(MOCK_DELAY_MS);
    return getDoctorDayAppointmentsLiveMock(params.get('date'), mockCurrentUser) as T;
  }
  const doctorStatusMatch = pathname.match(/^\/api\/doctor\/appointments\/(\d+)\/status$/);
  if (normalizedMethod === 'PATCH' && doctorStatusMatch) {
    await delay(MOCK_DELAY_MS);
    const apptId = Number(doctorStatusMatch[1]);
    const updated = updateDoctorVisitStatusMock(apptId, body, mockCurrentUser);
    if (updated.visitStatus === 'COMPLETED') {
      const year = dayjs().format('YYYY');
      writeAuditMock(
        getAuditActorForUserMock(mockCurrentUser),
        'COMPLETE_RECORD',
        `Lượt khám LK-${year}-${String(apptId).padStart(6, '0')}`,
      );
    }
    return updated as T;
  }
  const doctorPrepMatch = pathname.match(/^\/api\/doctor\/appointments\/(\d+)\/preparation$/);
  if (normalizedMethod === 'GET' && doctorPrepMatch) {
    await delay(MOCK_DELAY_MS);
    return getDoctorPreVisitPrepMock(Number(doctorPrepMatch[1])) as T;
  }
  const doctorPrepConfirmMatch = pathname.match(
    /^\/api\/doctor\/appointments\/(\d+)\/preparation\/confirm$/,
  );
  if (normalizedMethod === 'POST' && doctorPrepConfirmMatch) {
    await delay(MOCK_DELAY_MS);
    return confirmDoctorPreVisitPrepMock(Number(doctorPrepConfirmMatch[1]), mockCurrentUser) as T;
  }
  const doctorResultImagesDeleteMatch = pathname.match(
    /^\/api\/doctor\/appointments\/(\d+)\/result\/images\/(\d+)$/,
  );
  if (normalizedMethod === 'DELETE' && doctorResultImagesDeleteMatch) {
    await delay(MOCK_DELAY_MS);
    return deleteDoctorExamImageMock(
      Number(doctorResultImagesDeleteMatch[1]),
      Number(doctorResultImagesDeleteMatch[2]),
    ) as T;
  }
  const doctorResultImagesMatch = pathname.match(
    /^\/api\/doctor\/appointments\/(\d+)\/result\/images$/,
  );
  if (normalizedMethod === 'POST' && doctorResultImagesMatch) {
    await delay(MOCK_DELAY_MS);
    return uploadDoctorExamImageMock(Number(doctorResultImagesMatch[1]), body) as T;
  }
  const doctorResultMatch = pathname.match(/^\/api\/doctor\/appointments\/(\d+)\/result$/);
  if (normalizedMethod === 'GET' && doctorResultMatch) {
    await delay(MOCK_DELAY_MS);
    return getDoctorExamResultMock(Number(doctorResultMatch[1])) as T;
  }
  if (normalizedMethod === 'PUT' && doctorResultMatch) {
    await delay(MOCK_DELAY_MS);
    const apptId = Number(doctorResultMatch[1]);
    const isPublish =
      typeof body === 'object' &&
      body !== null &&
      ((body as { status?: string }).status ?? 'PUBLISHED') === 'PUBLISHED';
    const saved = saveDoctorExamResultMock(apptId, body, mockCurrentUser);
    const docActor = getAuditActorForUserMock(mockCurrentUser);
    const versionsInfo = getRecordVersionsForDoctorMock(apptId);
    const latestPub = versionsInfo.versions.find((v) => v.status === 'PUBLISHED');
    if (isPublish && latestPub) {
      writeAuditMock(
        docActor,
        'PUBLISH_VERSION',
        `Hồ sơ ${versionsInfo.recordCode} · v${latestPub.versionNumber} (Công bố)`,
      );
    } else {
      writeAuditMock(
        docActor,
        saved.createdAt === saved.updatedAt ? 'CREATE_RECORD' : 'UPDATE_RECORD',
        `Lượt khám LK-${dayjs().format('YYYY')}-${String(apptId).padStart(6, '0')}`,
      );
    }
    return saved as T;
  }
  const doctorApptDetailMatch = pathname.match(/^\/api\/doctor\/appointments\/(\d+)$/);
  if (normalizedMethod === 'GET' && doctorApptDetailMatch) {
    await delay(MOCK_DELAY_MS);
    return getDoctorAppointmentDetailLiveMock(
      Number(doctorApptDetailMatch[1]),
      mockCurrentUser,
    ) as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/doctor/prescriptions') {
    await delay(MOCK_DELAY_MS);
    return getDoctorPrescriptionsMock(query) as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/doctor/lab-results') {
    await delay(MOCK_DELAY_MS);
    return getDoctorLabResultsMock(query) as T;
  }
  const doctorPatientRecordMatch = pathname.match(/^\/api\/doctor\/patients\/(\d+)$/);
  if (normalizedMethod === 'GET' && doctorPatientRecordMatch) {
    await delay(MOCK_DELAY_MS);
    const patId = Number(doctorPatientRecordMatch[1]);
    const rec = getDoctorPatientRecordMock(patId);
    writeAuditMock(
      getAuditActorForUserMock(mockCurrentUser),
      'OPEN_PATIENT_RECORD',
      `Hồ sơ bệnh nhân ${rec.patient.patientCode}`,
    );
    return rec as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/doctor/amendments') {
    await delay(MOCK_DELAY_MS);
    return listDoctorAmendmentsMock(query) as T;
  }
  const doctorAmendReviewMatch = pathname.match(/^\/api\/doctor\/amendments\/(\d+)\/review$/);
  if (normalizedMethod === 'POST' && doctorAmendReviewMatch) {
    await delay(MOCK_DELAY_MS);
    const docActor = getAuditActorForUserMock(mockCurrentUser);
    const reviewed = reviewDoctorAmendmentMock(
      Number(doctorAmendReviewMatch[1]),
      body,
      docActor.name,
    );
    writeAuditMock(
      docActor,
      reviewed.status === 'APPROVED' ? 'APPROVE_AMENDMENT' : 'REJECT_AMENDMENT',
      `Yêu cầu ${reviewed.requestCode} · ${reviewed.recordCode}`,
    );
    return reviewed as T;
  }
  const doctorVersionsMatch = pathname.match(/^\/api\/doctor\/appointments\/(\d+)\/versions$/);
  if (normalizedMethod === 'GET' && doctorVersionsMatch) {
    await delay(MOCK_DELAY_MS);
    return getRecordVersionsForDoctorMock(Number(doctorVersionsMatch[1])) as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/doctor/patients') {
    await delay(MOCK_DELAY_MS);
    return getDoctorPatientsLiveMock(query) as T;
  }

  // A1–A7, MR10, MR11 · Cổng quản trị (/api/admin/*)
  if (normalizedMethod === 'GET' && pathname === '/api/admin/stats/capacity') {
    await delay(MOCK_DELAY_MS);
    return getAdminStatsCapacityMock(params.get('period')) as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/admin/stats/patients') {
    await delay(MOCK_DELAY_MS);
    return getAdminStatsPatientsMock(params.get('period')) as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/admin/stats/return-rate') {
    await delay(MOCK_DELAY_MS);
    return getAdminStatsReturnRateMock(params.get('period')) as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/admin/stats/visits-by-month') {
    await delay(MOCK_DELAY_MS);
    return getAdminVisitsByMonthMock(params.get('year')) as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/admin/stats/visits-by-specialty') {
    await delay(MOCK_DELAY_MS);
    return getAdminVisitsBySpecialtyMock(params.get('period')) as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/admin/stats/upcoming') {
    await delay(MOCK_DELAY_MS);
    return getAdminUpcomingStatsMock(params.get('period')) as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/admin/stats/patients-by-week') {
    await delay(MOCK_DELAY_MS);
    return getAdminPatientsByWeekMock(params.get('weeks')) as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/admin/stats/age-groups') {
    await delay(MOCK_DELAY_MS);
    return getAdminAgeGroupsMock() as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/admin/appointments') {
    await delay(MOCK_DELAY_MS);
    return getAdminAppointmentsMock(query) as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/admin/patients') {
    await delay(MOCK_DELAY_MS);
    return getAdminPatientsMock(query) as T;
  }
  const lockUserMatch = pathname.match(/^\/api\/admin\/users\/(\d+)\/lock$/);
  if (normalizedMethod === 'PATCH' && lockUserMatch) {
    await delay(MOCK_DELAY_MS);
    return toggleUserLockMock(Number(lockUserMatch[1]), body) as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/admin/specialties') {
    await delay(MOCK_DELAY_MS);
    return getAdminSpecialtiesMock(query) as T;
  }
  const patchSpecialtyMatch = pathname.match(/^\/api\/admin\/specialties\/(\d+)$/);
  if (normalizedMethod === 'PATCH' && patchSpecialtyMatch) {
    await delay(MOCK_DELAY_MS);
    return updateAdminSpecialtyMock(Number(patchSpecialtyMatch[1]), body) as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/admin/packages') {
    await delay(MOCK_DELAY_MS);
    return getAdminPackagesMock(query) as T;
  }
  const patchPackageMatch = pathname.match(/^\/api\/admin\/packages\/([a-z0-9-]+)$/);
  if (normalizedMethod === 'PATCH' && patchPackageMatch) {
    await delay(MOCK_DELAY_MS);
    return updateAdminPackageMock(patchPackageMatch[1], body) as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/admin/doctors') {
    await delay(MOCK_DELAY_MS);
    return getAdminDoctorsMock(query) as T;
  }
  if (normalizedMethod === 'POST' && pathname === '/api/admin/doctors') {
    await delay(MOCK_DELAY_MS);
    return createAdminDoctorMock(body) as T;
  }
  const doctorAcceptMatch = pathname.match(/^\/api\/admin\/doctors\/(\d+)\/accepting$/);
  if (normalizedMethod === 'PATCH' && doctorAcceptMatch) {
    await delay(MOCK_DELAY_MS);
    return toggleDoctorAcceptingMock(Number(doctorAcceptMatch[1]), body) as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/admin/payments') {
    await delay(MOCK_DELAY_MS);
    return getAdminPaymentsMock(query) as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/admin/audit-logs/actors') {
    await delay(MOCK_DELAY_MS);
    return getAdminAuditActorsMock() as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/admin/audit-logs') {
    await delay(MOCK_DELAY_MS);
    return getAdminAuditLogsMock(query) as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/admin/articles') {
    await delay(MOCK_DELAY_MS);
    return getAdminArticlesMock(query) as T;
  }
  if (normalizedMethod === 'POST' && pathname === '/api/admin/articles') {
    await delay(MOCK_DELAY_MS);
    return saveAdminArticleMock(null, body) as T;
  }
  const patchArticleMatch = pathname.match(/^\/api\/admin\/articles\/(\d+)$/);
  if (normalizedMethod === 'PATCH' && patchArticleMatch) {
    await delay(MOCK_DELAY_MS);
    return saveAdminArticleMock(Number(patchArticleMatch[1]), body) as T;
  }

  throw createMockApiError(404, 'NOT_FOUND', 'API chưa có trong bản UI preview.');
}

export async function resolveUiPreviewResponse<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T | undefined> {
  const { pathname } = splitPathAndQuery(path);
  if (pathname.startsWith('/api/admin/') && mockCurrentUser?.role !== 'ADMIN')
    throw createMockApiError(403, 'FORBIDDEN');
  if (pathname.startsWith('/api/doctor/') && mockCurrentUser?.role !== 'DOCTOR')
    throw createMockApiError(403, 'FORBIDDEN');
  if (
    (pathname.startsWith('/api/me/') || pathname.startsWith('/api/appointments')) &&
    mockCurrentUser?.role !== 'PATIENT'
  )
    throw createMockApiError(403, 'FORBIDDEN');
  if (
    mockCurrentUser &&
    checkActiveSessionLockedMock(mockCurrentUser) &&
    !pathname.startsWith('/api/auth/')
  ) {
    saveMockUser(null);
    throw createMockApiError(403, 'ACCOUNT_LOCKED');
  }
  if (pathname.endsWith('/send-test') || pathname.endsWith('/send-reminder'))
    throw createMockApiError(403, 'FORBIDDEN', 'Bản preview không gửi email thật.');
  return resolveMockResponse<T>(method, path, body);
}
