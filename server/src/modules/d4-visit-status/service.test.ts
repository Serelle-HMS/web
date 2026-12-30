import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { updateVisitStatusBodySchema, visitStatusParamsSchema } from './schema.js';
import { setVisitStatus, updateDoctorAppointmentVisitStatus } from './service.js';

const { prisma } = vi.hoisted(() => ({
  prisma: {
    $transaction: vi.fn(),
    $executeRaw: vi.fn(),
    appointment: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
  },
}));

vi.mock('../../lib/prisma.js', () => ({ prisma }));

describe('d4-visit-status — unit tests', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    prisma.$transaction.mockImplementation((work) => work(prisma));
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-07T10:00:00+07:00'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('schema chấp nhận đúng 5 trạng thái lượt khám và từ chối giá trị sai', () => {
    expect(visitStatusParamsSchema.safeParse({ id: '5' }).success).toBe(true);
    expect(visitStatusParamsSchema.safeParse({ id: '0' }).success).toBe(false);

    for (const status of ['WAITING', 'ARRIVED', 'IN_PROGRESS', 'COMPLETED', 'NO_SHOW']) {
      expect(updateVisitStatusBodySchema.safeParse({ visitStatus: status }).success).toBe(true);
    }
    expect(updateVisitStatusBodySchema.safeParse({ visitStatus: 'DONE' }).success).toBe(false);
    expect(updateVisitStatusBodySchema.safeParse({}).success).toBe(false);
  });

  it('setVisitStatus cập nhật đúng trạng thái và hỗ trợ tx', async () => {
    const tx = {
      appointment: {
        update: vi.fn().mockResolvedValue({ id: 12, visitStatus: 'COMPLETED' }),
      },
    };

    await expect(setVisitStatus(12, 'COMPLETED', tx as never)).resolves.toEqual({
      id: 12,
      visitStatus: 'COMPLETED',
    });
  });

  it('từ chối khi không phải bác sĩ của phiếu, phiếu chưa thanh toán, hoặc không phải ngày hôm nay', async () => {
    await expect(updateDoctorAppointmentVisitStatus(null, 1, 'ARRIVED')).rejects.toMatchObject({
      code: 'FORBIDDEN',
      status: 403,
    });

    prisma.appointment.findUnique.mockResolvedValueOnce(null);
    await expect(updateDoctorAppointmentVisitStatus(1, 999, 'ARRIVED')).rejects.toMatchObject({
      code: 'NOT_FOUND',
      status: 404,
    });

    prisma.appointment.findUnique.mockResolvedValueOnce({
      id: 1,
      doctorId: 2,
      status: 'PAID',
      date: new Date('2026-12-07T00:00:00.000Z'),
    });
    await expect(updateDoctorAppointmentVisitStatus(1, 1, 'ARRIVED')).rejects.toMatchObject({
      code: 'FORBIDDEN',
      status: 403,
    });

    prisma.appointment.findUnique.mockResolvedValueOnce({
      id: 1,
      doctorId: 1,
      status: 'PENDING_PAYMENT',
      date: new Date('2026-12-07T00:00:00.000Z'),
    });
    await expect(updateDoctorAppointmentVisitStatus(1, 1, 'ARRIVED')).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      status: 400,
    });

    prisma.appointment.findUnique.mockResolvedValueOnce({
      id: 1,
      doctorId: 1,
      status: 'PAID',
      date: new Date('2026-12-08T00:00:00.000Z'),
    });
    await expect(updateDoctorAppointmentVisitStatus(1, 1, 'ARRIVED')).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      status: 400,
    });
  });
});
