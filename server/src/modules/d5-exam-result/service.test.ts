import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MAX_IMAGES_PER_VISIT, MAX_IMAGE_SIZE_BYTES } from '../../config/rules.js';
import { addDays, toDbDate } from '../../lib/time.js';
import {
  appointmentIdParamsSchema,
  imageIdParamsSchema,
  saveExamResultBodySchema,
} from './schema.js';
import {
  deleteDoctorExamImage,
  getDoctorExamResult,
  isValidJpegFile,
  saveDoctorExamResult,
  stripFileExtension,
  uploadDoctorExamImages,
} from './service.js';

const { prisma, createNotificationMock, sendEmailMock, mkdirMock, writeFileMock, unlinkMock } =
  vi.hoisted(() => ({
    prisma: {
      appointment: {
        findUnique: vi.fn(),
        update: vi.fn(),
      },
      examResult: {
        findUnique: vi.fn(),
        upsert: vi.fn(),
      },
      prescriptionItem: {
        deleteMany: vi.fn(),
        createMany: vi.fn(),
      },
      examImage: {
        findMany: vi.fn(),
        findFirst: vi.fn(),
        count: vi.fn(),
        create: vi.fn(),
        delete: vi.fn(),
      },
      $transaction: vi.fn(),
      $executeRaw: vi.fn(),
    },
    createNotificationMock: vi.fn(),
    sendEmailMock: vi.fn(),
    mkdirMock: vi.fn(),
    writeFileMock: vi.fn(),
    unlinkMock: vi.fn(),
  }));

vi.mock('../../lib/prisma.js', () => ({ prisma }));
vi.mock('../../lib/notify.js', () => ({
  NOTIFICATION_TEMPLATES: {
    RESULT_READY: {
      targetType: 'RESULT',
      title: 'Đã có kết quả khám',
      body: 'Bác sĩ đã lưu kết quả khám cho lượt khám của bạn.',
    },
    FOLLOW_UP: {
      targetType: 'RESULT',
      title: 'Lịch tái khám',
      body: 'Bác sĩ đã hẹn ngày tái khám cho bạn. Vui lòng xem chi tiết trong kết quả khám.',
    },
  },
  createNotification: createNotificationMock,
}));
vi.mock('../../lib/email.js', () => ({
  EMAIL_TEMPLATES: {
    FOLLOW_UP_NOTICE: {
      subject: 'SERELLE · Thông báo lịch tái khám',
      html: '<p>Tái khám</p>',
    },
  },
  sendEmail: sendEmailMock,
}));
vi.mock('node:fs/promises', () => ({
  mkdir: mkdirMock,
  writeFile: writeFileMock,
  unlink: unlinkMock,
}));

function makeJpegBuffer(size = 16): Buffer {
  const buf = Buffer.alloc(size, 0x00);
  buf[0] = 0xff;
  buf[1] = 0xd8;
  buf[2] = 0xff;
  return buf;
}

const baseAppointment = {
  id: 10,
  patientId: 3,
  doctorId: 5,
  date: toDbDate('2026-12-17'),
  timeSlot: '07:00',
  status: 'PAID',
  visitStatus: 'IN_PROGRESS',
  patient: {
    user: { email: 'benhnhan@serelle.test' },
  },
  doctor: {
    specialty: { id: 1, name: 'Thần kinh' },
  },
};

beforeEach(() => {
  vi.resetAllMocks();
  mkdirMock.mockResolvedValue(undefined);
  writeFileMock.mockResolvedValue(undefined);
  unlinkMock.mockResolvedValue(undefined);
  createNotificationMock.mockResolvedValue({ id: 1 });
  sendEmailMock.mockResolvedValue({ sent: true, skipped: false });
  prisma.$transaction.mockImplementation(async (arg: unknown) => {
    if (typeof arg === 'function') {
      return (arg as (tx: typeof prisma) => Promise<unknown>)(prisma);
    }
    return Promise.all(arg as Promise<unknown>[]);
  });
});

describe('d5-exam-result schemas', () => {
  it('chuẩn hóa tham số id và imageId hợp lệ, từ chối giá trị sai', () => {
    expect(appointmentIdParamsSchema.parse({ id: '12' })).toEqual({ id: 12 });
    expect(imageIdParamsSchema.parse({ id: '12', imageId: '7' })).toEqual({ id: 12, imageId: 7 });
    expect(appointmentIdParamsSchema.safeParse({ id: '0' }).success).toBe(false);
    expect(imageIdParamsSchema.safeParse({ id: '12', imageId: 'abc' }).success).toBe(false);
  });

  it('kiểm tra resultText bắt buộc, prescription và followUpDate', () => {
    expect(saveExamResultBodySchema.safeParse({ resultText: '   ' }).success).toBe(false);
    expect(
      saveExamResultBodySchema.safeParse({
        resultText: 'Ổn định',
        prescription: [{ name: '', dosage: '1 viên' }],
      }).success,
    ).toBe(false);
    expect(
      saveExamResultBodySchema.safeParse({
        resultText: 'Ổn định',
        followUpDate: '2026-02-30',
      }).success,
    ).toBe(false);

    const parsed = saveExamResultBodySchema.parse({
      resultText: '  Huyết áp ổn định.  ',
      labResults: '   ',
      followUpDate: '',
      prescription: [{ name: 'Thuốc A', dosage: '1 viên/ngày' }],
    });
    expect(parsed).toEqual({
      resultText: 'Huyết áp ổn định.',
      labResults: null,
      followUpDate: null,
      prescription: [{ name: 'Thuốc A', dosage: '1 viên/ngày', instructions: '' }],
    });
  });
});

describe('isValidJpegFile & stripFileExtension', () => {
  it('bỏ phần mở rộng tên tệp và chỉ chấp nhận ảnh JPG hợp lệ', () => {
    expect(stripFileExtension('x-quang.phoi.jpg')).toBe('x-quang.phoi');

    const valid = makeJpegBuffer(128);
    expect(
      isValidJpegFile({
        originalname: 'phim.JPEG',
        mimetype: 'image/jpeg',
        size: 128,
        buffer: valid,
      }),
    ).toBe(true);

    expect(
      isValidJpegFile({
        originalname: 'anh.png',
        mimetype: 'image/png',
        size: 128,
        buffer: valid,
      }),
    ).toBe(false);

    expect(
      isValidJpegFile({
        originalname: 'gia-mao.jpg',
        mimetype: 'image/jpeg',
        size: 16,
        buffer: Buffer.from('NOT_A_JPEG_FILE!'),
      }),
    ).toBe(false);

    expect(
      isValidJpegFile({
        originalname: 'rong.jpg',
        mimetype: 'image/jpeg',
        size: 0,
        buffer: Buffer.alloc(0),
      }),
    ).toBe(false);

    expect(
      isValidJpegFile({
        originalname: 'qua-lon.jpg',
        mimetype: 'image/jpeg',
        size: MAX_IMAGE_SIZE_BYTES + 1,
        buffer: makeJpegBuffer(MAX_IMAGE_SIZE_BYTES + 1),
      }),
    ).toBe(false);
  });
});

describe('quyền truy cập và trạng thái phiếu ở D5', () => {
  it('trả 403 FORBIDDEN, 404 NOT_FOUND và 400 VALIDATION_ERROR đúng quy định', async () => {
    await expect(getDoctorExamResult(null, 10)).rejects.toMatchObject({
      code: 'FORBIDDEN',
      status: 403,
    });

    prisma.appointment.findUnique.mockResolvedValueOnce(null);
    await expect(getDoctorExamResult(5, 999)).rejects.toMatchObject({
      code: 'NOT_FOUND',
      status: 404,
    });

    prisma.appointment.findUnique.mockResolvedValueOnce({ ...baseAppointment, doctorId: 99 });
    await expect(getDoctorExamResult(5, 10)).rejects.toMatchObject({
      code: 'FORBIDDEN',
      status: 403,
    });

    prisma.appointment.findUnique.mockResolvedValueOnce({
      ...baseAppointment,
      status: 'PENDING_PAYMENT',
    });
    await expect(getDoctorExamResult(5, 10)).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      status: 400,
    });

    prisma.appointment.findUnique.mockResolvedValueOnce({
      ...baseAppointment,
      status: 'CANCELLED',
    });
    await expect(getDoctorExamResult(5, 10)).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      status: 400,
    });
  });
});

describe('saveDoctorExamResult', () => {
  it('từ chối ngày tái khám không sau ngày khám, rơi cuối tuần hoặc quá 180 ngày', async () => {
    prisma.appointment.findUnique.mockResolvedValue(baseAppointment);

    await expect(
      saveDoctorExamResult(5, 10, {
        resultText: 'Khám ổn',
        labResults: null,
        prescription: [],
        followUpDate: '2026-12-17',
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      status: 400,
      fields: { followUpDate: expect.any(String) },
    });

    await expect(
      saveDoctorExamResult(5, 10, {
        resultText: 'Khám ổn',
        labResults: null,
        prescription: [],
        followUpDate: '2026-12-19',
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      status: 400,
      fields: { followUpDate: expect.any(String) },
    });

    await expect(
      saveDoctorExamResult(5, 10, {
        resultText: 'Khám ổn',
        labResults: null,
        prescription: [],
        followUpDate: addDays('2026-12-17', 181),
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      status: 400,
      fields: { followUpDate: expect.any(String) },
    });
  });

  it('lưu lần đầu tạo RESULT_READY + FOLLOW_UP + gửi email chỉ nêu ngày và chuyên khoa; sửa lại không nhân đôi', async () => {
    const pastAppointment = { ...baseAppointment, date: toDbDate('2026-12-17') };
    prisma.appointment.findUnique.mockResolvedValue(pastAppointment);
    prisma.examResult.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce({
      appointmentId: 10,
      resultText: 'CHẨN ĐOÁN BÍ MẬT',
      labResults: null,
      followUpDate: toDbDate('2027-06-15'),
      prescriptionItems: [],
      createdAt: new Date('2026-12-15T05:00:00.000Z'),
      updatedAt: new Date('2026-12-15T05:00:00.000Z'),
    });
    prisma.examResult.upsert.mockResolvedValue({ id: 50 });
    prisma.examImage.findMany.mockResolvedValue([]);

    // Đúng ngày thứ 180 (Thứ 3, 2027-06-15) phải hợp lệ
    await saveDoctorExamResult(5, 10, {
      resultText: 'CHẨN ĐOÁN BÍ MẬT',
      labResults: null,
      prescription: [{ name: 'Thuốc X', dosage: '1 viên', instructions: '' }],
      followUpDate: '2027-06-15',
    });

    expect(prisma.appointment.update).toHaveBeenCalledWith({
      where: { id: 10 },
      data: { visitStatus: 'COMPLETED' },
    });
    expect(createNotificationMock).toHaveBeenCalledTimes(2);
    expect(createNotificationMock).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ type: 'RESULT_READY', targetId: 10 }),
      prisma,
    );
    expect(createNotificationMock).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ type: 'FOLLOW_UP', targetId: 10 }),
      prisma,
    );
    expect(sendEmailMock).toHaveBeenCalledTimes(1);
    const emailArg = sendEmailMock.mock.calls[0][0];
    expect(emailArg.kind).toBe('FOLLOW_UP_NOTICE');
    expect(emailArg.html).toContain('15/06/2027');
    expect(emailArg.html).toContain('Thần kinh');
    expect(emailArg.html).not.toContain('CHẨN ĐOÁN BÍ MẬT');

    // Lần lưu thứ 2 giữ nguyên ngày tái khám -> không tạo RESULT_READY hoặc FOLLOW_UP mới
    vi.clearAllMocks();
    prisma.$transaction.mockImplementation(async (arg: unknown) =>
      typeof arg === 'function'
        ? (arg as (tx: typeof prisma) => Promise<unknown>)(prisma)
        : Promise.all(arg as Promise<unknown>[]),
    );
    prisma.appointment.findUnique.mockResolvedValue(pastAppointment);
    prisma.examResult.findUnique
      .mockResolvedValueOnce({ id: 50, followUpDate: toDbDate('2027-06-15') })
      .mockResolvedValueOnce({
        appointmentId: 10,
        resultText: 'Cập nhật nội dung',
        labResults: null,
        followUpDate: toDbDate('2027-06-15'),
        prescriptionItems: [],
        createdAt: new Date('2026-12-15T05:00:00.000Z'),
        updatedAt: new Date('2026-12-15T05:10:00.000Z'),
      });
    prisma.examResult.upsert.mockResolvedValue({ id: 50 });
    prisma.examImage.findMany.mockResolvedValue([]);

    await saveDoctorExamResult(5, 10, {
      resultText: 'Cập nhật nội dung',
      labResults: null,
      prescription: [],
      followUpDate: '2027-06-15',
    });
    expect(createNotificationMock).not.toHaveBeenCalled();
    expect(sendEmailMock).not.toHaveBeenCalled();

    // Lần lưu thứ 3 đổi sang ngày tái khám mới -> tạo FOLLOW_UP + gửi email mới
    vi.clearAllMocks();
    prisma.$transaction.mockImplementation(async (arg: unknown) =>
      typeof arg === 'function'
        ? (arg as (tx: typeof prisma) => Promise<unknown>)(prisma)
        : Promise.all(arg as Promise<unknown>[]),
    );
    prisma.appointment.findUnique.mockResolvedValue(pastAppointment);
    prisma.examResult.findUnique
      .mockResolvedValueOnce({ id: 50, followUpDate: toDbDate('2027-06-15') })
      .mockResolvedValueOnce({
        appointmentId: 10,
        resultText: 'Cập nhật nội dung',
        labResults: null,
        followUpDate: toDbDate('2027-01-12'),
        prescriptionItems: [],
        createdAt: new Date('2026-12-15T05:00:00.000Z'),
        updatedAt: new Date('2026-12-15T05:20:00.000Z'),
      });
    prisma.examResult.upsert.mockResolvedValue({ id: 50 });
    prisma.examImage.findMany.mockResolvedValue([]);

    await saveDoctorExamResult(5, 10, {
      resultText: 'Cập nhật nội dung',
      labResults: null,
      prescription: [],
      followUpDate: '2027-01-12',
    });
    expect(createNotificationMock).toHaveBeenCalledTimes(1);
    expect(createNotificationMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'FOLLOW_UP' }),
      prisma,
    );
    expect(sendEmailMock).toHaveBeenCalledTimes(1);
  });
});

describe('uploadDoctorExamImages & deleteDoctorExamImage', () => {
  it('kiểm tra giới hạn số ảnh và trả URL đúng quy định Q14', async () => {
    prisma.appointment.findUnique.mockResolvedValue(baseAppointment);
    prisma.examImage.count.mockResolvedValue(MAX_IMAGES_PER_VISIT);

    await expect(
      uploadDoctorExamImages(5, 10, [
        {
          originalname: 'anh1.jpg',
          mimetype: 'image/jpeg',
          size: 32,
          buffer: makeJpegBuffer(32),
        },
      ]),
    ).rejects.toMatchObject({ code: 'FILE_INVALID', status: 400 });

    prisma.examImage.count.mockResolvedValue(1);
    prisma.examImage.create.mockResolvedValue({
      id: 88,
      fileName: 'chup-ct.jpg',
      size: 32,
    });

    const uploaded = await uploadDoctorExamImages(5, 10, [
      {
        originalname: 'folder/chup-ct.jpg',
        mimetype: 'image/jpeg',
        size: 32,
        buffer: makeJpegBuffer(32),
      },
    ]);

    expect(uploaded).toEqual([
      {
        id: 88,
        name: 'chup-ct',
        fileName: 'chup-ct.jpg',
        size: 32,
        url: '/api/files/exam-images/88',
      },
    ]);
    expect(writeFileMock).toHaveBeenCalledTimes(1);

    prisma.examImage.findFirst.mockResolvedValueOnce(null);
    await expect(deleteDoctorExamImage(5, 10, 999)).rejects.toMatchObject({
      code: 'NOT_FOUND',
      status: 404,
    });
  });
});
