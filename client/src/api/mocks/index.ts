import { getAdminStatsMock } from './admin-stats.mock';
import { getAppointmentMock } from './appointment.mock';
import { getSpecialtiesMock, getSpecialtyDoctorsMock } from './specialties.mock';
import {
  createAppointmentMock,
  getCreatedAppointmentMock,
  getDoctorAppointmentDetailMock,
  getDoctorDatesMock,
  getDoctorDayAppointmentsMock,
  getDoctorMeMock,
  getDoctorPatientsMock,
  getDoctorScheduleMock,
  getDoctorSlotsMock,
  getPaymentInfoMock,
  getProfileMock,
  getProvincesMock,
  isMockApiError,
  MOCK_SPRINT1_FLAGS,
  payAppointmentMock,
  updateProfileMock,
} from './sprint1.mock';
import { getAdminAuditLogsMock, MOCK_AUDIT_ACTORS } from './admin-audit-logs.mock';

export { isMockApiError, MOCK_SPRINT1_FLAGS };

// Mặc định TẮT. Chỉ bật khi tạo client/.env.local có VITE_USE_MOCKS=true.
export const USE_MOCKS = import.meta.env.VITE_USE_MOCKS === 'true';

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
    return { profile: updateProfileMock(body) } as T;
  }
  if (normalizedMethod === 'GET' && pathname === '/api/locations/provinces') {
    await delay(MOCK_DELAY_MS);
    return getProvincesMock() as T;
  }

  // P5a & P5b · Chuyên khoa, bác sĩ, ngày, khung giờ
  if (normalizedMethod === 'GET' && pathname === '/api/specialties') {
    await delay(MOCK_DELAY_MS);
    return getSpecialtiesMock() as T;
  }
  const specialtyDoctorsMatch = pathname.match(/^\/api\/specialties\/(\d+)\/doctors$/);
  if (normalizedMethod === 'GET' && specialtyDoctorsMatch) {
    await delay(MOCK_DELAY_MS);
    return getSpecialtyDoctorsMock(Number(specialtyDoctorsMatch[1])) as T;
  }
  const doctorDatesMatch = pathname.match(/^\/api\/doctors\/(\d+)\/dates$/);
  if (normalizedMethod === 'GET' && doctorDatesMatch) {
    await delay(MOCK_DELAY_MS);
    return getDoctorDatesMock() as T;
  }
  const doctorSlotsMatch = pathname.match(/^\/api\/doctors\/(\d+)\/slots$/);
  if (normalizedMethod === 'GET' && doctorSlotsMatch) {
    await delay(MOCK_DELAY_MS);
    return getDoctorSlotsMock() as T;
  }

  // P6/P7, P8, P9 · Đặt lịch & Thanh toán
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
    const id = Number(appointmentMatch[1]);
    return (getCreatedAppointmentMock(id) ?? getAppointmentMock(id)) as T;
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
