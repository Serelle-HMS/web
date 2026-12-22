import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { toDbDate } from '../../lib/time.js';
import { appointmentIdParamsSchema, imageIdParamsSchema } from './schema.js';
import {
  EXAM_UPLOADS_DIR,
  getAuthorizedExamImageFile,
  getPatientExamResultDetail,
  listPatientExamResults,
  stripFileExtension,
} from './service.js';

const { prisma, isDoctorsPatientMock, readFileMock } = vi.hoisted(() => ({
  prisma: {
    appointment: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
    },
    examImage: {
      findUnique: vi.fn(),
    },
  },
  isDoctorsPatientMock: vi.fn(),
  readFileMock: vi.fn(),
}));

vi.mock('../../lib/prisma.js', () => ({ prisma }));
vi.mock('../../lib/access.js', () => ({
  isDoctorsPatient: isDoctorsPatientMock,
}));
vi.mock('node:fs/promises', () => ({
  readFile: readFileMock,
}));

beforeEach(() => {
  vi.resetAllMocks();
});

describe('p13-exam-results schemas & helpers', () => {
  it('kiểm tra appointmentId và imageId hợp lệ, từ chối giá trị sai', () => {
    expect(appointmentIdParamsSchema.parse({ appointmentId: '25' })).toEqual({
      appointmentId: 25,
    });
    expect(imageIdParamsSchema.parse({ imageId: '8' })).toEqual({ imageId: 8 });

    expect(appointmentIdParamsSchema.safeParse({ appointmentId: '0' }).success).toBe(false);
    expect(appointmentIdParamsSchema.safeParse({ appointmentId: '-1' }).success).toBe(false);
    expect(appointmentIdParamsSchema.safeParse({ appointmentId: 'abc' }).success).toBe(false);
    expect(imageIdParamsSchema.safeParse({ imageId: '0' }).success).toBe(false);
    expect(imageIdParamsSchema.safeParse({ imageId: 'xyz' }).success).toBe(false);
  });

  it('stripFileExtension bỏ phần mở rộng tên tệp', () => {
    expect(stripFileExtension('x-quang.phoi.jpeg')).toBe('x-quang.phoi');
    expect(stripFileExtension('khong-duoi')).toBe('khong-duoi');
  });
});

describe('listPatientExamResults', () => {
  it('trả mảng rỗng nếu bệnh nhân chưa có hồ sơ', async () => {
    expect(await listPatientExamResults(null)).toEqual([]);
    expect(prisma.appointment.findMany).not.toHaveBeenCalled();
  });

  it('chỉ lấy lượt có ExamResult và map đúng summary, doctorName, số ảnh, số thuốc', async () => {
    prisma.appointment.findMany.mockResolvedValue([
      {
        id: 14,
        date: toDbDate('2026-12-12'),
        doctor: {
          title: 'ThS. BS.',
          fullName: 'Trịnh Minh Khôi',
          specialty: { id: 2, name: 'Thần kinh' },
        },
        examResult: {
          resultText: 'Đau đầu căng thẳng mức độ nhẹ\nNghỉ ngơi đầy đủ.',
          _count: { prescriptionItems: 3 },
        },
        _count: { examImages: 2 },
      },
    ]);

    const items = await listPatientExamResults(7);
    expect(prisma.appointment.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { patientId: 7, examResult: { isNot: null } },
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
      }),
    );
    expect(items).toEqual([
      {
        appointmentId: 14,
        date: '2026-12-12',
        specialty: { id: 2, name: 'Thần kinh' },
        doctorName: 'ThS. BS. Trịnh Minh Khôi',
        summary: 'Đau đầu căng thẳng mức độ nhẹ',
        imageCount: 2,
        medicationCount: 3,
      },
    ]);
  });
});

describe('getPatientExamResultDetail', () => {
  const sampleAppointment = {
    id: 14,
    patientId: 7,
    date: toDbDate('2026-12-12'),
    timeSlot: '09:00',
    doctor: {
      id: 4,
      fullName: 'Trịnh Minh Khôi',
      title: 'ThS. BS.',
      room: 'P.205',
      specialty: { id: 2, name: 'Thần kinh' },
    },
    examResult: {
      resultText: 'Ổn định.',
      labResults: 'Công thức máu bình thường',
      followUpDate: toDbDate('2026-12-22'),
      prescriptionItems: [
        { id: 101, name: 'Paracetamol', dosage: '1 viên', instructions: 'Khi đau' },
      ],
    },
    examImages: [{ id: 55, fileName: 'ct-nao.jpg', size: 2048 }],
  };

  it('ném NOT_FOUND khi không có lịch hẹn hoặc chưa có kết quả khám; FORBIDDEN nếu sai bệnh nhân', async () => {
    prisma.appointment.findUnique.mockResolvedValueOnce(null);
    await expect(getPatientExamResultDetail(7, 999)).rejects.toMatchObject({
      code: 'NOT_FOUND',
      status: 404,
    });

    prisma.appointment.findUnique.mockResolvedValueOnce(sampleAppointment);
    await expect(getPatientExamResultDetail(null, 14)).rejects.toMatchObject({
      code: 'FORBIDDEN',
      status: 403,
    });

    prisma.appointment.findUnique.mockResolvedValueOnce(sampleAppointment);
    await expect(getPatientExamResultDetail(99, 14)).rejects.toMatchObject({
      code: 'FORBIDDEN',
      status: 403,
    });

    prisma.appointment.findUnique.mockResolvedValueOnce({
      ...sampleAppointment,
      examResult: null,
    });
    await expect(getPatientExamResultDetail(7, 14)).rejects.toMatchObject({
      code: 'NOT_FOUND',
      status: 404,
    });
  });

  it('trả về đầy đủ DTO chi tiết kết quả khám, ảnh và đơn thuốc', async () => {
    prisma.appointment.findUnique.mockResolvedValueOnce(sampleAppointment);

    const detail = await getPatientExamResultDetail(7, 14);
    expect(detail).toEqual({
      appointmentId: 14,
      date: '2026-12-12',
      timeSlot: '09:00',
      specialty: { id: 2, name: 'Thần kinh' },
      doctor: {
        id: 4,
        fullName: 'Trịnh Minh Khôi',
        title: 'ThS. BS.',
        room: 'P.205',
      },
      resultText: 'Ổn định.',
      labResults: 'Công thức máu bình thường',
      images: [
        {
          id: 55,
          name: 'ct-nao',
          fileName: 'ct-nao.jpg',
          size: 2048,
          url: '/api/files/exam-images/55',
        },
      ],
      prescription: [{ id: 101, name: 'Paracetamol', dosage: '1 viên', instructions: 'Khi đau' }],
      followUpDate: '2026-12-22',
    });
  });
});

describe('getAuthorizedExamImageFile', () => {
  const imageRow = {
    id: 55,
    fileName: 'ct-nao.jpg',
    filePath: '14-ct-nao.jpg',
    appointment: { patientId: 7 },
  };

  it('trả NOT_FOUND khi thiếu bản ghi, thiếu tệp ENOENT hoặc đường dẫn thoát khỏi uploads', async () => {
    prisma.examImage.findUnique.mockResolvedValueOnce(null);
    await expect(
      getAuthorizedExamImageFile({ role: 'PATIENT', patientId: 7, doctorId: null }, 999),
    ).rejects.toMatchObject({ code: 'NOT_FOUND', status: 404 });

    prisma.examImage.findUnique.mockResolvedValueOnce({
      ...imageRow,
      filePath: '../secret.jpg',
    });
    await expect(
      getAuthorizedExamImageFile({ role: 'PATIENT', patientId: 7, doctorId: null }, 55),
    ).rejects.toMatchObject({ code: 'NOT_FOUND', status: 404 });

    prisma.examImage.findUnique.mockResolvedValueOnce(imageRow);
    const enoent = Object.assign(new Error('ENOENT'), { code: 'ENOENT' });
    readFileMock.mockRejectedValueOnce(enoent);
    await expect(
      getAuthorizedExamImageFile({ role: 'PATIENT', patientId: 7, doctorId: null }, 55),
    ).rejects.toMatchObject({ code: 'NOT_FOUND', status: 404 });
  });

  it('trả FORBIDDEN khi bệnh nhân khác, chưa có hồ sơ hoặc bác sĩ không có quyền 5.34', async () => {
    prisma.examImage.findUnique.mockResolvedValue(imageRow);

    await expect(
      getAuthorizedExamImageFile({ role: 'PATIENT', patientId: null, doctorId: null }, 55),
    ).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 });

    await expect(
      getAuthorizedExamImageFile({ role: 'PATIENT', patientId: 8, doctorId: null }, 55),
    ).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 });

    isDoctorsPatientMock.mockResolvedValueOnce(false);
    await expect(
      getAuthorizedExamImageFile({ role: 'DOCTOR', patientId: null, doctorId: 12 }, 55),
    ).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 });
  });

  it('cho phép bệnh nhân chủ lượt khám và bác sĩ hợp lệ theo isDoctorsPatient', async () => {
    const jpgBytes = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
    prisma.examImage.findUnique.mockResolvedValue(imageRow);
    readFileMock.mockResolvedValue(jpgBytes);

    const byPatient = await getAuthorizedExamImageFile(
      { role: 'PATIENT', patientId: 7, doctorId: null },
      55,
    );
    expect(byPatient).toEqual({
      buffer: jpgBytes,
      fileName: 'ct-nao.jpg',
      contentType: 'image/jpeg',
    });
    expect(readFileMock).toHaveBeenCalledWith(resolve(EXAM_UPLOADS_DIR, '14-ct-nao.jpg'));

    isDoctorsPatientMock.mockResolvedValueOnce(true);
    const byDoctor = await getAuthorizedExamImageFile(
      { role: 'DOCTOR', patientId: null, doctorId: 20 },
      55,
    );
    expect(isDoctorsPatientMock).toHaveBeenCalledWith(20, 7);
    expect(byDoctor.buffer.equals(jpgBytes)).toBe(true);
  });
});
