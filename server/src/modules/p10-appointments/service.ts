import {
  appointmentInclude,
  toAppointmentDto,
  type Appointment,
} from '../../lib/dto/appointment.js';
import { prisma } from '../../lib/prisma.js';
import { isSlotEnded, todayVN } from '../../lib/time.js';

export type AppointmentListFilter = 'ALL' | Appointment['status'];

export interface AppointmentList {
  counts: Record<AppointmentListFilter, number>;
  today: Appointment[];
  upcoming: Appointment[];
  past: Appointment[];
}

// Ngày (YYYY-MM-DD) và khung giờ (HH:mm) đều so được theo thứ tự chữ.
function byDateAndSlot(a: Appointment, b: Appointment): number {
  return a.date.localeCompare(b.date) || a.timeSlot.localeCompare(b.timeSlot) || a.id - b.id;
}

function groupByTime(appointments: Appointment[], now: Date = new Date()) {
  const today = todayVN(now);
  const groups: Pick<AppointmentList, 'today' | 'upcoming' | 'past'> = {
    today: [],
    upcoming: [],
    past: [],
  };

  for (const item of [...appointments].sort(byDateAndSlot)) {
    // Mục 5.24: phiếu chờ thanh toán đã quá giờ không còn thanh toán được, xếp vào Đã qua.
    const expired =
      item.status === 'EXPIRED' ||
      (item.status === 'PENDING_PAYMENT' && isSlotEnded(item.date, item.timeSlot, now));

    if (expired || item.date < today) groups.past.push(item);
    else if (item.date > today) groups.upcoming.push(item);
    else groups.today.push(item);
  }

  // Đã qua: ngày mới lên trước.
  groups.past.reverse();
  return groups;
}

export async function listPatientAppointments(
  patientId: number | null,
  filter: AppointmentListFilter,
): Promise<AppointmentList> {
  // Chưa có hồ sơ thì chưa đặt được phiếu nào: trả danh sách rỗng (P10 · Trống).
  const rows =
    patientId === null
      ? []
      : await prisma.appointment.findMany({
          where: { patientId },
          include: appointmentInclude,
        });
  const appointments = rows.map(toAppointmentDto);

  // Số trên 4 tab lọc đếm trên mọi phiếu, không phụ thuộc bộ lọc đang chọn.
  const counts: AppointmentList['counts'] = {
    ALL: appointments.length,
    PENDING_PAYMENT: 0,
    PAID: 0,
    CANCELLED: 0,
    EXPIRED: 0,
  };
  for (const item of appointments) counts[item.status] += 1;

  const shown =
    filter === 'ALL' ? appointments : appointments.filter((item) => item.status === filter);

  return { counts, ...groupByTime(shown) };
}
