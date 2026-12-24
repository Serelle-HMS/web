import { UI_PREVIEW } from '../uiPreview';
import { getAdminStatsMock } from './admin-stats.mock';
import { getAdminAuditLogsMock, MOCK_AUDIT_ACTORS } from './admin-audit-logs.mock';
import type {
  AppointmentStatusFilter,
  ExamResultDetail,
  ExamResultListItem,
  MedicationReminder,
  MedicationRemindersResponse,
  NotificationItem,
} from '../types';
import {
  findPreviewProvider,
  getClinicWeekdays,
  getPreviewDoctors,
  getPreviewSpecialties,
} from './booking-providers.mock';
import { dayjs } from '../../lib/time';
import {
  cancelDemoAppointment,
  createAppointmentMock,
  findDemoAppointment,
  getDemoInvoice,
  listDemoAppointments,
  getDoctorAppointmentDetailMock,
  getDoctorDatesMock,
  getDoctorDayAppointmentsMock,
  getDoctorMeMock,
  getDoctorPatientsMock,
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
} from './sprint1.mock';

export { isMockApiError, MOCK_SPRINT1_FLAGS };

// Mặc định TẮT. Chỉ bật khi tạo client/.env.local có VITE_USE_MOCKS=true.
export const USE_MOCKS = UI_PREVIEW || import.meta.env.VITE_USE_MOCKS === 'true';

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

const mockExamResults: ExamResultDetail[] = [
  {
    appointmentId: 9001,
    date: dayjs().subtract(5, 'day').format('YYYY-MM-DD'),
    timeSlot: '09:00',
    specialty: { id: 1, name: 'Tiêu hóa' },
    doctor: { id: 1, fullName: 'Trần Minh Khoa', title: 'BS. CK1', room: 'Phòng 201 · Tầng 2' },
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
        name: 'Ảnh minh họa giao diện (không phải ảnh bệnh án)',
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
    doctor: {
      id: 6,
      fullName: 'Nguyễn Thị Kim Dung',
      title: 'ThS. BS',
      room: 'Phòng 105 · Tầng 1',
    },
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
    body: 'BS. CK1 Trần Minh Khoa đã hoàn tất kết luận lâm sàng, bảng chỉ số xét nghiệm và đơn thuốc ngoại trú.',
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
    body: 'Phiếu khám khoa Tiêu hóa đã được thanh toán thành công và có bản xem trước hóa đơn.',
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

  // A1 · Số liệu màn Tổng quan
  if (normalizedMethod === 'GET' && pathname.startsWith('/api/admin/stats/')) {
    await delay(MOCK_DELAY_MS);
    return getAdminStatsMock(pathname.slice('/api/admin/stats/'.length), params) as T | undefined;
  }

  // P2 · Hồ sơ & Địa chỉ
  if (normalizedMethod === 'GET' && pathname === '/api/me/profile') {
    await delay(MOCK_DELAY_MS);
    return { profile: getProfileMock() } as T;
  }
  if (normalizedMethod === 'PUT' && pathname === '/api/me/profile') {
    await delay(MOCK_DELAY_MS);
    return updateProfileMock(body) as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/locations/provinces') {
    await delay(MOCK_DELAY_MS);
    return getProvincesMock() as T;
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
    if (!findPreviewProvider(Number(doctorSlotsMatch[1])))
      throw createMockApiError(404, 'NOT_FOUND');
    await delay(MOCK_DELAY_MS);
    return getDoctorSlotsMock() as T;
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
    const list: ExamResultListItem[] = mockExamResults.map((item) => ({
      appointmentId: item.appointmentId,
      date: item.date,
      specialty: item.specialty,
      doctorName: `${item.doctor.title} ${item.doctor.fullName}`,
      summary: item.resultText.slice(0, 80),
      imageCount: item.images.length,
      medicationCount: item.prescription.length,
    }));
    return list as T;
  }
  const examDetailMatch = pathname.match(/^\/api\/me\/exam-results\/(\d+)$/);
  if (normalizedMethod === 'GET' && examDetailMatch) {
    await delay(MOCK_DELAY_MS);
    const found = mockExamResults.find((item) => item.appointmentId === Number(examDetailMatch[1]));
    if (!found) throw createMockApiError(404, 'NOT_FOUND');
    return found as T;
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
      prescriptionItemIds: number[];
    };
    const exam = mockExamResults.find((item) => item.appointmentId === payload.appointmentId);
    const selected =
      exam?.prescription.filter((item) => payload.prescriptionItemIds.includes(item.id)) ?? [];
    if (!selected.length) throw createMockApiError(400, 'VALIDATION_ERROR');
    const created: MedicationReminder = {
      id: nextReminderId++,
      time: payload.time,
      enabled: true,
      appointmentId: payload.appointmentId,
      medications: selected.map(({ name, dosage, instructions }) => ({
        name,
        dosage,
        instructions,
      })),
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
    return null as T;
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

  // D1, D2, D3, D6a · Cổng bác sĩ Sprint 1
  if (normalizedMethod === 'GET' && pathname === '/api/doctor/me') {
    await delay(MOCK_DELAY_MS);
    return getDoctorMeMock() as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/doctor/schedule') {
    await delay(MOCK_DELAY_MS);
    return getDoctorScheduleMock(params.get('weekStart')) as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/doctor/appointments') {
    await delay(MOCK_DELAY_MS);
    return getDoctorDayAppointmentsMock(params.get('date')) as T;
  }
  const doctorApptDetailMatch = pathname.match(/^\/api\/doctor\/appointments\/(\d+)$/);
  if (normalizedMethod === 'GET' && doctorApptDetailMatch) {
    await delay(MOCK_DELAY_MS);
    return getDoctorAppointmentDetailMock(Number(doctorApptDetailMatch[1])) as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/doctor/patients') {
    await delay(MOCK_DELAY_MS);
    return getDoctorPatientsMock(query) as T;
  }

  // A7 · Nhật ký hoạt động
  if (normalizedMethod === 'GET' && pathname === '/api/admin/audit-logs') {
    await delay(MOCK_DELAY_MS);
    return getAdminAuditLogsMock(params) as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/admin/audit-logs/actors') {
    await delay(MOCK_DELAY_MS);
    return MOCK_AUDIT_ACTORS as T;
  }

  return undefined;
}
