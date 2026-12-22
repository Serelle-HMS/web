import { todayVN } from './time.js';

/** Mục 5.41: mã phiếu `LK-<năm tạo phiếu theo giờ Việt Nam>-<id đủ 6 chữ số>`. */
export function appointmentCode(appointment: { id: number; createdAt: Date }): string {
  const year = todayVN(appointment.createdAt).slice(0, 4);
  return `LK-${year}-${String(appointment.id).padStart(6, '0')}`;
}
