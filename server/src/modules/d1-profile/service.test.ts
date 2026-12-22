import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SLOT_CAPACITY } from '../../config/rules.js';
import { getDoctorMe } from './service.js';

const { prisma } = vi.hoisted(() => ({
  prisma: {
    doctor: { findUnique: vi.fn() },
    appointment: { count: vi.fn() },
  },
}));

vi.mock('../../lib/prisma.js', () => ({ prisma }));

describe('d1-profile — getDoctorMe unit tests', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-07T09:00:00+07:00'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('ném 403 FORBIDDEN khi doctorId là null', async () => {
    await expect(getDoctorMe(null)).rejects.toMatchObject({
      code: 'FORBIDDEN',
      status: 403,
    });
    expect(prisma.doctor.findUnique).not.toHaveBeenCalled();
  });

  it('ném 404 NOT_FOUND khi không tìm thấy hồ sơ bác sĩ', async () => {
    prisma.doctor.findUnique.mockResolvedValue(null);
    prisma.appointment.count.mockResolvedValue(0);

    await expect(getDoctorMe(999)).rejects.toMatchObject({
      code: 'NOT_FOUND',
      status: 404,
    });
  });

  it('trả đúng cấu trúc DoctorMe kèm capacityPerSlot và todayCount chỉ đếm phiếu PAID hôm nay', async () => {
    prisma.doctor.findUnique.mockResolvedValue({
      id: 1,
      fullName: 'Nguyễn Văn An',
      title: 'BS.',
      avatarUrl: '/images/doctors/bs-nguyen-van-an.jpg',
      room: 'Phòng 101',
      floor: 'Tầng 1',
      user: { email: 'bs.tieuhoa1@serelle.test' },
      specialty: { id: 1, name: 'Tiêu hóa', price: 150_000 },
    });
    prisma.appointment.count.mockResolvedValue(4);

    const result = await getDoctorMe(1);

    expect(result).toEqual({
      id: 1,
      fullName: 'Nguyễn Văn An',
      title: 'BS.',
      email: 'bs.tieuhoa1@serelle.test',
      avatarUrl: '/images/doctors/bs-nguyen-van-an.jpg',
      specialty: { id: 1, name: 'Tiêu hóa', price: 150_000 },
      room: 'Phòng 101',
      floor: 'Tầng 1',
      capacityPerSlot: SLOT_CAPACITY,
      todayCount: 4,
    });

    expect(prisma.appointment.count).toHaveBeenCalledWith({
      where: {
        doctorId: 1,
        date: new Date('2026-12-07T00:00:00.000Z'),
        status: 'PAID',
      },
    });
  });
});
