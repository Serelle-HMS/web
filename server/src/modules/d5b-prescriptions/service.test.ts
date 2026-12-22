import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PAGE_SIZE, SUMMARY_MAX_LENGTH } from '../../config/rules.js';
import { toDbDate } from '../../lib/time.js';
import { doctorPrescriptionsQuerySchema } from './schema.js';
import { listDoctorPrescriptions } from './service.js';

const { prisma } = vi.hoisted(() => ({
  prisma: {
    appointment: {
      count: vi.fn(),
      findMany: vi.fn(),
    },
  },
}));

vi.mock('../../lib/prisma.js', () => ({ prisma }));

beforeEach(() => {
  vi.resetAllMocks();
});

describe('d5b-prescriptions schema', () => {
  it('áp dụng mặc định khi thiếu tham số hoặc truyền chuỗi rỗng', () => {
    expect(doctorPrescriptionsQuerySchema.parse({})).toEqual({
      q: undefined,
      filter: 'ALL',
      page: 1,
    });
    expect(doctorPrescriptionsQuerySchema.parse({ q: '   ', filter: '', page: '' })).toEqual({
      q: undefined,
      filter: 'ALL',
      page: 1,
    });
  });

  it('parse đúng giá trị hợp lệ và trim từ khóa q', () => {
    expect(
      doctorPrescriptionsQuerySchema.parse({
        q: '  Paracetamol  ',
        filter: 'ALLERGY',
        page: '2',
      }),
    ).toEqual({
      q: 'Paracetamol',
      filter: 'ALLERGY',
      page: 2,
    });
  });

  it('từ chối filter, page và mảng query không hợp lệ', () => {
    expect(doctorPrescriptionsQuerySchema.safeParse({ filter: 'OTHER' }).success).toBe(false);
    expect(doctorPrescriptionsQuerySchema.safeParse({ page: '0' }).success).toBe(false);
    expect(doctorPrescriptionsQuerySchema.safeParse({ page: '-1' }).success).toBe(false);
    expect(doctorPrescriptionsQuerySchema.safeParse({ page: 'abc' }).success).toBe(false);
    expect(doctorPrescriptionsQuerySchema.safeParse({ q: ['a', 'b'] }).success).toBe(false);
  });
});

describe('listDoctorPrescriptions', () => {
  it('trả 403 FORBIDDEN khi doctorId là null', async () => {
    await expect(
      listDoctorPrescriptions(null, { q: undefined, filter: 'ALL', page: 1 }),
    ).rejects.toMatchObject({
      code: 'FORBIDDEN',
      status: 403,
    });
  });

  it('map đúng DTO, counts, summary theo 5.1, phân trang 5.19 và không rò rỉ nhắc thuốc P15', async () => {
    const longLine = 'A'.repeat(SUMMARY_MAX_LENGTH + 15);
    prisma.appointment.count
      .mockResolvedValueOnce(12)
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(12);
    prisma.appointment.findMany.mockResolvedValueOnce([
      {
        id: 42,
        date: toDbDate('2026-12-18'),
        patient: {
          id: 7,
          fullName: 'Nguyễn Thị Hoa',
          patientCode: 'BN000007',
          allergyStatus: 'HAS',
          allergyNote: 'Dị ứng Penicillin',
        },
        examResult: {
          resultText: `${longLine}\nChi tiết thêm.`,
          prescriptionItems: [
            { name: 'Paracetamol 500mg', dosage: '1 viên/lần', instructions: 'Sau ăn' },
            { name: 'Vitamin C', dosage: '1 viên/sáng', instructions: '' },
          ],
        },
        medicationReminders: [{ time: '08:00' }],
      },
    ]);

    const result = await listDoctorPrescriptions(5, {
      q: undefined,
      filter: 'ALL',
      page: 2,
    });

    expect(prisma.appointment.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: PAGE_SIZE,
        take: PAGE_SIZE,
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
      }),
    );

    expect(result).toEqual({
      counts: {
        all: 12,
        allergy: 3,
      },
      items: [
        {
          appointmentId: 42,
          date: '2026-12-18',
          patient: {
            id: 7,
            fullName: 'Nguyễn Thị Hoa',
            patientCode: 'BN000007',
            allergyStatus: 'HAS',
            allergyNote: 'Dị ứng Penicillin',
          },
          summary: `${'A'.repeat(SUMMARY_MAX_LENGTH)}…`,
          medications: [
            { name: 'Paracetamol 500mg', dosage: '1 viên/lần', instructions: 'Sau ăn' },
            { name: 'Vitamin C', dosage: '1 viên/sáng', instructions: '' },
          ],
        },
      ],
      page: 2,
      pageSize: PAGE_SIZE,
      total: 12,
    });
    expect('medicationReminders' in result.items[0]).toBe(false);
  });

  it('kết hợp điều kiện q và filter ALLERGY bằng AND để không đè OR cơ sở', async () => {
    prisma.appointment.count
      .mockResolvedValueOnce(5)
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(1);
    prisma.appointment.findMany.mockResolvedValueOnce([]);

    await listDoctorPrescriptions(9, {
      q: 'BN000001',
      filter: 'ALLERGY',
      page: 1,
    });

    const findManyArg = prisma.appointment.findMany.mock.calls[0][0];
    expect(findManyArg.where).toEqual({
      AND: [
        {
          doctorId: 9,
          OR: [{ status: 'PAID' }, { payment: { isNot: null } }],
          examResult: {
            is: {
              prescriptionItems: { some: {} },
            },
          },
        },
        { patient: { allergyStatus: 'HAS' } },
        {
          OR: [
            {
              examResult: {
                is: {
                  prescriptionItems: {
                    some: { name: { contains: 'BN000001', mode: 'insensitive' } },
                  },
                },
              },
            },
            { patient: { fullName: { contains: 'BN000001', mode: 'insensitive' } } },
            { patient: { patientCode: { contains: 'BN000001', mode: 'insensitive' } } },
          ],
        },
      ],
    });
  });
});
