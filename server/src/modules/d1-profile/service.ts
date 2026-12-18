import { SLOT_CAPACITY } from '../../config/rules.js';
import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { toDbDate, todayVN } from '../../lib/time.js';

export interface DoctorMeDto {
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

export async function getDoctorMe(doctorId: number | null): Promise<DoctorMeDto> {
  if (doctorId === null) {
    throw new AppError('FORBIDDEN');
  }

  const todayDbDate = toDbDate(todayVN());

  const [doctor, todayCount] = await Promise.all([
    prisma.doctor.findUnique({
      where: { id: doctorId },
      select: {
        id: true,
        fullName: true,
        title: true,
        avatarUrl: true,
        room: true,
        floor: true,
        user: {
          select: {
            email: true,
          },
        },
        specialty: {
          select: {
            id: true,
            name: true,
            price: true,
          },
        },
      },
    }),
    // Mục 5.3: phía bác sĩ chỉ đếm phiếu đã thanh toán (PAID) trong ngày hôm nay theo giờ VN.
    prisma.appointment.count({
      where: {
        doctorId,
        date: todayDbDate,
        status: 'PAID',
      },
    }),
  ]);

  if (!doctor) {
    throw new AppError('NOT_FOUND');
  }

  return {
    id: doctor.id,
    fullName: doctor.fullName,
    title: doctor.title,
    email: doctor.user.email,
    avatarUrl: doctor.avatarUrl,
    specialty: {
      id: doctor.specialty.id,
      name: doctor.specialty.name,
      price: doctor.specialty.price,
    },
    room: doctor.room,
    floor: doctor.floor,
    capacityPerSlot: SLOT_CAPACITY,
    todayCount,
  };
}
