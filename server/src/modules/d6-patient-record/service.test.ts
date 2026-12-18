import { beforeEach, describe, expect, it, vi } from 'vitest';
import { toDbDate } from '../../lib/time.js';
import { patientIdParamsSchema } from './schema.js';
import {
  buildPatientAddress,
  calculateAgeVN,
  getDoctorPatientRecord,
  stripFileExtension,
} from './service.js';

const { prisma, isDoctorsPatientMock, todayVNMock } = vi.hoisted(() => ({
  prisma: {
    patient: {
      findUnique: vi.fn(),
    },
    appointment: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
    },
    examImage: {
      findMany: vi.fn(),
    },
  },
  isDoctorsPatientMock: vi.fn(),
  todayVNMock: vi.fn(),
}));

vi.mock('../../lib/prisma.js', () => ({ prisma }));
vi.mock('../../lib/access.js', () => ({
  isDoctorsPatient: isDoctorsPatientMock,
}));
vi.mock('../../lib/time.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/time.js')>();
  return {
    ...actual,
    todayVN: todayVNMock,
  };
});

beforeEach(() => {
  vi.resetAllMocks();
  todayVNMock.mockReturnValue('2026-12-15');
});

describe('d6-patient-record schemas & helpers', () => {
  it('kiểm tra patientId hợp lệ và từ chối giá trị sai', () => {
    expect(patientIdParamsSchema.parse({ patientId: '9' })).toEqual({ patientId: 9 });
    expect(patientIdParamsSchema.safeParse({ patientId: '0' }).success).toBe(false);
    expect(patientIdParamsSchema.safeParse({ patientId: '-3' }).success).toBe(false);
    expect(patientIdParamsSchema.safeParse({ patientId: 'abc' }).success).toBe(false);
  });

  it('ghép địa chỉ 3 cấp từ PROVINCES và tính tuổi chính xác theo ngày sinh', () => {
    expect(buildPatientAddress('Khu phố 6', 'Phường Linh Xuân', '79')).toBe(
      'Khu phố 6, Phường Linh Xuân, Thành phố Hồ Chí Minh',
    );
    expect(buildPatientAddress('Số 1', 'Phường A', '999')).toBe('Số 1, Phường A, 999');
    expect(stripFileExtension('ket-qua.jpg')).toBe('ket-qua');

    // Chưa tới sinh nhật (20/12 > 15/12) -> 30 tuổi; đã qua sinh nhật (10/12 < 15/12) -> 31 tuổi
    expect(calculateAgeVN('1995-12-20', '2026-12-15')).toBe(30);
    expect(calculateAgeVN('1995-12-15', '2026-12-15')).toBe(31);
    expect(calculateAgeVN('1995-12-10', '2026-12-15')).toBe(31);
  });
});

describe('getDoctorPatientRecord', () => {
  const patientRow = {
    id: 7,
    fullName: 'Nguyễn Thị Hoa',
    patientCode: 'BN000007',
    gender: 'FEMALE' as const,
    dateOfBirth: toDbDate('1995-12-20'),
    phone: '0901234567',
    provinceCode: '79',
    ward: 'Phường Linh Xuân',
    street: 'Khu phố 6',
    allergyStatus: 'HAS' as const,
    allergyNote: 'Dị ứng Penicillin',
    user: { email: 'hoa@serelle.test' },
  };

  it('trả FORBIDDEN hoặc NOT_FOUND đúng điều kiện', async () => {
    await expect(getDoctorPatientRecord(null, 7)).rejects.toMatchObject({
      code: 'FORBIDDEN',
      status: 403,
    });

    prisma.patient.findUnique.mockResolvedValueOnce(null);
    await expect(getDoctorPatientRecord(5, 999)).rejects.toMatchObject({
      code: 'NOT_FOUND',
      status: 404,
    });

    prisma.patient.findUnique.mockResolvedValueOnce(patientRow);
    isDoctorsPatientMock.mockResolvedValueOnce(false);
    await expect(getDoctorPatientRecord(5, 7)).rejects.toMatchObject({
      code: 'FORBIDDEN',
      status: 403,
    });
  });

  it('map đầy đủ hồ sơ, lịch sử chéo bác sĩ (isMine), đơn thuốc, ảnh và lượt hôm nay', async () => {
    prisma.patient.findUnique.mockResolvedValueOnce(patientRow);
    isDoctorsPatientMock.mockResolvedValueOnce(true);

    prisma.appointment.findMany.mockResolvedValueOnce([
      {
        id: 21,
        doctorId: 5,
        date: toDbDate('2026-12-12'),
        doctor: {
          id: 5,
          title: 'BS.',
          fullName: 'Nguyễn Văn An',
          specialty: { id: 1, name: 'Nội tổng quát' },
        },
        examResult: {
          resultText: 'Viêm họng nhẹ\nCần theo dõi thêm.',
          labResults: 'BC bình thường',
          followUpDate: toDbDate('2026-12-22'),
          prescriptionItems: [{ name: 'Paracetamol', dosage: '1 viên', instructions: 'Sau ăn' }],
        },
        _count: { examImages: 1 },
      },
      {
        id: 18,
        doctorId: 9,
        date: toDbDate('2026-12-05'),
        doctor: {
          id: 9,
          title: 'ThS. BS.',
          fullName: 'Trịnh Minh Khôi',
          specialty: { id: 2, name: 'Thần kinh' },
        },
        examResult: {
          resultText: 'Đau đầu căng thẳng.',
          labResults: null,
          followUpDate: null,
          prescriptionItems: [],
        },
        _count: { examImages: 0 },
      },
    ]);

    prisma.examImage.findMany.mockResolvedValueOnce([
      {
        id: 88,
        fileName: 'xquang-hong.jpg',
        size: 1024,
        appointmentId: 21,
        appointment: { id: 21, date: toDbDate('2026-12-12') },
      },
    ]);

    prisma.appointment.findFirst.mockResolvedValueOnce({
      id: 30,
      ticketNumber: 4,
      date: toDbDate('2026-12-15'),
      timeSlot: '09:00',
      hasInsurance: true,
      visitStatus: 'ARRIVED',
      doctor: {
        room: 'P.101',
        specialty: { id: 1, name: 'Nội tổng quát' },
      },
    });

    const res = await getDoctorPatientRecord(5, 7);
    expect(res).toEqual({
      patient: {
        id: 7,
        fullName: 'Nguyễn Thị Hoa',
        patientCode: 'BN000007',
        gender: 'FEMALE',
        dateOfBirth: '1995-12-20',
        age: 30,
        phone: '0901234567',
        email: 'hoa@serelle.test',
        address: 'Khu phố 6, Phường Linh Xuân, Thành phố Hồ Chí Minh',
        allergyStatus: 'HAS',
        allergyNote: 'Dị ứng Penicillin',
      },
      latestPrescription: {
        appointmentId: 21,
        date: '2026-12-12',
        items: [{ name: 'Paracetamol', dosage: '1 viên', instructions: 'Sau ăn' }],
      },
      history: [
        {
          appointmentId: 21,
          date: '2026-12-12',
          specialty: { id: 1, name: 'Nội tổng quát' },
          doctorName: 'BS. Nguyễn Văn An',
          isMine: true,
          summary: 'Viêm họng nhẹ',
          resultText: 'Viêm họng nhẹ\nCần theo dõi thêm.',
          labResults: 'BC bình thường',
          followUpDate: '2026-12-22',
          imageCount: 1,
        },
        {
          appointmentId: 18,
          date: '2026-12-05',
          specialty: { id: 2, name: 'Thần kinh' },
          doctorName: 'ThS. BS. Trịnh Minh Khôi',
          isMine: false,
          summary: 'Đau đầu căng thẳng.',
          resultText: 'Đau đầu căng thẳng.',
          labResults: null,
          followUpDate: null,
          imageCount: 0,
        },
      ],
      prescriptions: [
        {
          appointmentId: 21,
          date: '2026-12-12',
          doctorName: 'BS. Nguyễn Văn An',
          items: [{ name: 'Paracetamol', dosage: '1 viên', instructions: 'Sau ăn' }],
        },
      ],
      images: [
        {
          id: 88,
          name: 'xquang-hong',
          url: '/api/files/exam-images/88',
          size: 1024,
          date: '2026-12-12',
          appointmentId: 21,
        },
      ],
      todayAppointment: {
        id: 30,
        ticketNumber: 4,
        date: '2026-12-15',
        timeSlot: '09:00',
        room: 'P.101',
        specialty: { id: 1, name: 'Nội tổng quát' },
        hasInsurance: true,
        visitStatus: 'ARRIVED',
      },
    });
  });

  it('trả null cho latestPrescription và todayAppointment khi không có dữ liệu', async () => {
    prisma.patient.findUnique.mockResolvedValueOnce(patientRow);
    isDoctorsPatientMock.mockResolvedValueOnce(true);
    prisma.appointment.findMany.mockResolvedValueOnce([]);
    prisma.examImage.findMany.mockResolvedValueOnce([]);
    prisma.appointment.findFirst.mockResolvedValueOnce(null);

    const res = await getDoctorPatientRecord(5, 7);
    expect(res.latestPrescription).toBeNull();
    expect(res.todayAppointment).toBeNull();
    expect(res.history).toEqual([]);
    expect(res.prescriptions).toEqual([]);
    expect(res.images).toEqual([]);
  });
});
