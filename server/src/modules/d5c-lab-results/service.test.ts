import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PAGE_SIZE } from '../../config/rules.js';
import { toDbDate } from '../../lib/time.js';
import { doctorLabResultsQuerySchema } from './schema.js';
import { listDoctorLabResults, stripFileExtension } from './service.js';

const { prisma, todayVNMock } = vi.hoisted(() => ({
  prisma: {
    appointment: {
      count: vi.fn(),
      findMany: vi.fn(),
    },
  },
  todayVNMock: vi.fn(),
}));

vi.mock('../../lib/prisma.js', () => ({ prisma }));
vi.mock('../../lib/time.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/time.js')>();
  return {
    ...actual,
    todayVN: todayVNMock,
  };
});

beforeEach(() => {
  vi.resetAllMocks();
  todayVNMock.mockReturnValue('2026-12-20');
});

describe('d5c-lab-results schemas & helpers', () => {
  it('áp dụng mặc định khi thiếu tham số hoặc truyền chuỗi rỗng', () => {
    expect(doctorLabResultsQuerySchema.parse({})).toEqual({ filter: 'ALL', page: 1 });
    expect(doctorLabResultsQuerySchema.parse({ filter: '', page: '' })).toEqual({
      filter: 'ALL',
      page: 1,
    });
  });

  it('parse đúng các bộ lọc hợp lệ và từ chối giá trị sai', () => {
    expect(doctorLabResultsQuerySchema.parse({ filter: 'HAS_IMAGES', page: '3' })).toEqual({
      filter: 'HAS_IMAGES',
      page: 3,
    });
    expect(doctorLabResultsQuerySchema.parse({ filter: 'FOLLOW_UP', page: '1' })).toEqual({
      filter: 'FOLLOW_UP',
      page: 1,
    });
    expect(doctorLabResultsQuerySchema.safeParse({ filter: 'OTHER' }).success).toBe(false);
    expect(doctorLabResultsQuerySchema.safeParse({ page: '0' }).success).toBe(false);
    expect(doctorLabResultsQuerySchema.safeParse({ page: '-2' }).success).toBe(false);
    expect(doctorLabResultsQuerySchema.safeParse({ page: 'abc' }).success).toBe(false);
  });

  it('bỏ phần mở rộng tên tệp ảnh đúng theo mục 5.9', () => {
    expect(stripFileExtension('x-quang.jpg')).toBe('x-quang');
    expect(stripFileExtension('ct.scan.jpeg')).toBe('ct.scan');
    expect(stripFileExtension('khong-duoi')).toBe('khong-duoi');
  });
});

describe('listDoctorLabResults', () => {
  it('trả 403 FORBIDDEN khi doctorId là null', async () => {
    await expect(listDoctorLabResults(null, { filter: 'ALL', page: 1 })).rejects.toMatchObject({
      code: 'FORBIDDEN',
      status: 403,
    });
  });

  it('map đúng lượt chỉ có chữ cận lâm sàng và lượt chỉ có ảnh (chưa có ExamResult)', async () => {
    prisma.appointment.count
      .mockResolvedValueOnce(12)
      .mockResolvedValueOnce(5)
      .mockResolvedValueOnce(4);
    prisma.appointment.findMany.mockResolvedValueOnce([
      {
        id: 20,
        date: toDbDate('2026-12-20'),
        patient: { id: 3, fullName: 'Nguyễn Minh An', patientCode: 'BN000003' },
        examResult: null,
        examImages: [{ id: 91, fileName: 'sieu-am.jpg', size: 2048 }],
      },
      {
        id: 19,
        date: toDbDate('2026-12-18'),
        patient: { id: 4, fullName: 'Phạm Thu Hà', patientCode: 'BN000004' },
        examResult: { labResults: 'CRP 3.2 mg/L', followUpDate: toDbDate('2026-12-25') },
        examImages: [],
      },
    ]);

    const result = await listDoctorLabResults(8, { filter: 'HAS_IMAGES', page: 1 });

    expect(result).toEqual({
      counts: { all: 12, hasImages: 5, followUp: 4 },
      items: [
        {
          appointmentId: 20,
          date: '2026-12-20',
          patient: { id: 3, fullName: 'Nguyễn Minh An', patientCode: 'BN000003' },
          labResults: null,
          images: [{ id: 91, name: 'sieu-am', url: '/api/files/exam-images/91', size: 2048 }],
          followUpDate: null,
        },
        {
          appointmentId: 19,
          date: '2026-12-18',
          patient: { id: 4, fullName: 'Phạm Thu Hà', patientCode: 'BN000004' },
          labResults: 'CRP 3.2 mg/L',
          images: [],
          followUpDate: '2026-12-25',
        },
      ],
      page: 1,
      pageSize: PAGE_SIZE,
      total: 5,
    });
  });

  it('dùng todayVN() -> toDbDate() cho ngưỡng FOLLOW_UP (mục 5.35) và truyền skip/take đúng', async () => {
    prisma.appointment.count
      .mockResolvedValueOnce(6)
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(3);
    prisma.appointment.findMany.mockResolvedValueOnce([]);

    const result = await listDoctorLabResults(11, { filter: 'FOLLOW_UP', page: 2 });

    expect(todayVNMock).toHaveBeenCalledTimes(1);
    const followUpCountWhere = prisma.appointment.count.mock.calls[2][0].where;
    expect(followUpCountWhere.AND[1]).toEqual({
      examResult: { is: { followUpDate: { gte: toDbDate('2026-12-20') } } },
    });
    expect(prisma.appointment.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: PAGE_SIZE,
        take: PAGE_SIZE,
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
      }),
    );
    expect(result.total).toBe(3);
  });
});
