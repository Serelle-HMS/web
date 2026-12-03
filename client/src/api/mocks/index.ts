import { getAppointmentMock } from './appointment.mock';
import { getSpecialtiesMock } from './specialties.mock';

// Mặc định TẮT. Chỉ bật khi tạo client/.env.local có VITE_USE_MOCKS=true.
export const USE_MOCKS = import.meta.env.VITE_USE_MOCKS === 'true';

const MOCK_DELAY_MS = 120;

function delay(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

function stripQuery(path: string): string {
  const index = path.indexOf('?');
  return index === -1 ? path : path.slice(0, index);
}

/**
 * Trả dữ liệu giả đúng kiểu trong client/src/api/types.ts khi VITE_USE_MOCKS=true.
 * Nếu API chưa có file mock tương ứng, trả undefined để apiClient gọi thẳng máy chủ thật.
 */
export async function resolveMockResponse<T>(method: string, path: string): Promise<T | undefined> {
  const normalizedMethod = method.toUpperCase();
  const pathname = stripQuery(path);

  if (normalizedMethod === 'GET' && pathname === '/api/specialties') {
    await delay(MOCK_DELAY_MS);
    return getSpecialtiesMock() as T;
  }

  const appointmentMatch = pathname.match(/^\/api\/appointments\/(\d+)$/);
  if (normalizedMethod === 'GET' && appointmentMatch) {
    await delay(MOCK_DELAY_MS);
    return getAppointmentMock(Number(appointmentMatch[1])) as T;
  }

  return undefined;
}
