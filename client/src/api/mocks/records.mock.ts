import { addDays, dayjs, nextWorkingDay, todayVN } from '../../lib/time';
import type {
  AmendmentCategory,
  AmendmentRequestItem,
  AmendmentRequestStatus,
  DoctorAmendmentsResponse,
  MedicalRecordVersion,
  MedicalRecordVersionsResponse,
  PrescriptionMedication,
  RecordVersionStatus,
} from '../types';
import { createMockApiError } from './sprint1.mock';

function formatRecordCode(appointmentId: number): string {
  return `HS-${String(appointmentId).padStart(4, '0')}`;
}

interface RecordContainer {
  appointmentId: number;
  recordCode: string;
  patientId: number;
  patientName: string;
  patientCode: string;
  specialtyId: number;
  specialtyName: string;
  visitDate: string;
  doctorTitle: string;
  doctorName: string;
  room: string;
  versions: MedicalRecordVersion[];
}

let nextVersionId = 500;
let nextRequestId = 20;

const recordStore = new Map<number, RecordContainer>([
  [
    9001,
    {
      appointmentId: 9001,
      recordCode: 'HS-2041',
      patientId: 1,
      patientName: 'Nguyễn Thị Hoa',
      patientCode: 'BN000001',
      specialtyId: 1,
      specialtyName: 'Tiêu hóa',
      visitDate: dayjs().subtract(5, 'day').format('YYYY-MM-DD'),
      doctorTitle: 'BS.',
      doctorName: 'Nguyễn Văn An',
      room: 'Phòng 101 · Tầng 1',
      versions: [
        {
          id: 101,
          versionNumber: 1,
          status: 'PUBLISHED',
          resultText:
            'Viêm dạ dày nhẹ (K29.5), test HP âm tính. Khuyên ăn uống điều độ, tránh thức ăn cay nóng.',
          labResults: [
            'Test hơi thở C13-Urea (H. pylori) | Âm tính | DOB | < 4.0 | NORMAL',
            'WBC (Bạch cầu) | 7.4 | G/L | 4.0 – 10.0 | NORMAL',
            'ALT (SGPT) | 46 | U/L | ≤ 40 | HIGH',
          ].join('\n'),
          followUpDate: nextWorkingDay(addDays(todayVN(), 14)),
          prescription: [
            {
              name: 'Esomeprazole 20mg',
              dosage: '1 viên/ngày · 14 ngày',
              instructions: 'Uống 1 viên buổi sáng trước ăn 30 phút',
            },
            {
              name: 'Gaviscon Dual Action (gói 10ml)',
              dosage: '2 gói/ngày · 14 ngày',
              instructions: 'Uống buổi trưa và buổi tối sau ăn 30 phút',
            },
          ],
          images: [],
          authorDoctorName: 'BS. Nguyễn Văn An',
          reason: 'Công bố hồ sơ khám ban đầu sau khi hoàn tất buổi khám',
          linkedRequestCode: null,
          createdAt: dayjs().subtract(5, 'day').hour(10).minute(20).toISOString(),
          publishedAt: dayjs().subtract(5, 'day').hour(10).minute(25).toISOString(),
        },
        {
          id: 102,
          versionNumber: 2,
          status: 'PUBLISHED',
          resultText:
            'Viêm sung huyết hang vị dạ dày mức độ nhẹ (K29.5), test HP âm tính. Tiếp tục duy trì chế độ ăn uống điều độ, hạn chế đồ cay nóng, cà phê và tránh nằm ngay sau bữa ăn.',
          labResults: [
            'Test hơi thở C13-Urea (H. pylori) | Âm tính | DOB | < 4.0 | NORMAL',
            'WBC (Bạch cầu) | 7.4 | G/L | 4.0 – 10.0 | NORMAL',
            'ALT (SGPT) | 46 | U/L | ≤ 40 | HIGH',
            'AST (SGOT) | 31 | U/L | ≤ 37 | NORMAL',
            'Siêu âm ổ bụng tổng quát: Gan nhiễm mỡ nhẹ độ I, đường mật không giãn.',
          ].join('\n'),
          followUpDate: nextWorkingDay(addDays(todayVN(), 14)),
          prescription: [
            {
              name: 'Esomeprazole 40mg (Nexium)',
              dosage: '1 viên/ngày · 14 ngày',
              instructions: 'Uống 1 viên buổi sáng trước ăn 30 phút',
            },
            {
              name: 'Gaviscon Dual Action (gói 10ml)',
              dosage: '2 gói/ngày · 14 ngày',
              instructions: 'Uống buổi trưa và buổi tối sau ăn 30 phút',
            },
            {
              name: 'Rebamipide 100mg',
              dosage: '2 viên/ngày · 14 ngày',
              instructions: 'Uống sáng 1 viên, tối 1 viên sau ăn',
            },
          ],
          images: [
            {
              id: 1,
              name: 'sieu-am-o-bung-tong-quat',
              url: '/images/specialty-detail/gan-tuy-mat-overview.webp',
            },
          ],
          authorDoctorName: 'BS. Nguyễn Văn An',
          reason:
            'Bổ sung kết quả siêu âm ổ bụng tổng quát, men gan AST và điều chỉnh hàm lượng Esomeprazole theo phản hồi người bệnh',
          linkedRequestCode: 'REQ-018',
          createdAt: dayjs().subtract(4, 'day').hour(9).minute(10).toISOString(),
          publishedAt: dayjs().subtract(4, 'day').hour(9).minute(15).toISOString(),
        },
      ],
    },
  ],
  [
    8842,
    {
      appointmentId: 8842,
      recordCode: 'HS-8842',
      patientId: 1,
      patientName: 'Nguyễn Thị Hoa',
      patientCode: 'BN000001',
      specialtyId: 2,
      specialtyName: 'Nội tiết',
      visitDate: dayjs().subtract(38, 'day').format('YYYY-MM-DD'),
      doctorTitle: 'ThS. BS',
      doctorName: 'Nguyễn Thị Kim Dung',
      room: 'Phòng 105 · Tầng 1',
      versions: [
        {
          id: 201,
          versionNumber: 1,
          status: 'PUBLISHED',
          resultText:
            'Rối loạn dung nạp đường huyết lúc đói (R73.0), mỡ máu LDL-C tăng nhẹ. Tư vấn điều chỉnh dinh dưỡng giảm tinh bột nhanh, tăng vận động 150 phút/tuần và kiểm tra lại sau 3 tháng.',
          labResults: [
            'Glucose máu đói | 6.3 | mmol/L | 3.9 – 5.9 | HIGH',
            'HbA1c | 5.8 | % | 4.0 – 6.0 | NORMAL',
            'LDL-Cholesterol | 3.7 | mmol/L | ≤ 3.4 | HIGH',
            'HDL-Cholesterol | 1.28 | mmol/L | > 1.03 | NORMAL',
          ].join('\n'),
          followUpDate: null,
          prescription: [
            {
              name: 'Omega-3 EPA/DHA 1000mg',
              dosage: '1 viên/ngày · 30 ngày',
              instructions: 'Uống buổi tối ngay sau bữa ăn',
            },
          ],
          images: [],
          authorDoctorName: 'ThS. BS Nguyễn Thị Kim Dung',
          reason: 'Công bố hồ sơ khám ban đầu',
          linkedRequestCode: null,
          createdAt: dayjs().subtract(38, 'day').hour(9).minute(40).toISOString(),
          publishedAt: dayjs().subtract(38, 'day').hour(9).minute(45).toISOString(),
        },
      ],
    },
  ],
  [
    11,
    {
      appointmentId: 11,
      recordCode: 'HS-0011',
      patientId: 2,
      patientName: 'Trần Minh Quân',
      patientCode: 'BN000002',
      specialtyId: 1,
      specialtyName: 'Tiêu hóa',
      visitDate: dayjs().format('YYYY-MM-DD'),
      doctorTitle: 'BS.',
      doctorName: 'Nguyễn Văn An',
      room: 'Phòng 101 · Tầng 1',
      versions: [
        {
          id: 301,
          versionNumber: 1,
          status: 'PUBLISHED',
          resultText:
            'Rối loạn tiêu hóa nhẹ đáp ứng tốt với điều trị. Tiếp tục ăn uống điều độ, chia nhỏ bữa và uống đủ 1.5–2 lít nước/ngày.',
          labResults: [
            'WBC (Bạch cầu) | 6.8 | G/L | 4.0 – 10.0 | NORMAL',
            'CRP định lượng | 2.1 | mg/L | < 5.0 | NORMAL',
            'Men gan ALT (SGPT) | 28 | U/L | ≤ 40 | NORMAL',
          ].join('\n'),
          followUpDate: null,
          prescription: [
            {
              name: 'Enterogermina 2 tỷ bào tử/5ml',
              dosage: '2 ống/ngày · 7 ngày',
              instructions: 'Uống sáng 1 ống, chiều 1 ống sau bữa ăn',
            },
            {
              name: 'Trimebutine maleate 100mg',
              dosage: '2 viên/ngày · 7 ngày',
              instructions: 'Uống trước ăn sáng và tối 20 phút',
            },
          ],
          images: [
            {
              id: 501,
              name: 'sieu-am-bung-bn000002',
              url: '/images/specialty-detail/gan-tuy-mat-overview.webp',
            },
          ],
          authorDoctorName: 'BS. Nguyễn Văn An',
          reason: 'Công bố hồ sơ khám ban đầu',
          linkedRequestCode: null,
          createdAt: dayjs().subtract(1, 'hour').toISOString(),
          publishedAt: dayjs().subtract(40, 'minute').toISOString(),
        },
      ],
    },
  ],
  [
    1,
    {
      appointmentId: 1,
      recordCode: 'HS-0001',
      patientId: 1,
      patientName: 'Nguyễn Thị Hoa',
      patientCode: 'BN000001',
      specialtyId: 1,
      specialtyName: 'Tiêu hóa',
      visitDate: dayjs().format('YYYY-MM-DD'),
      doctorTitle: 'BS.',
      doctorName: 'Nguyễn Văn An',
      room: 'Phòng 101 · Tầng 1',
      versions: [
        {
          id: 401,
          versionNumber: 1,
          status: 'DRAFT',
          resultText: '',
          labResults: [
            'Test hơi thở C13-Urea (H. pylori) | Âm tính | DOB | < 4.0 | NORMAL',
            'Men gan ALT (SGPT) | 46 | U/L | ≤ 40 | HIGH',
          ].join('\n'),
          followUpDate: nextWorkingDay(addDays(todayVN(), 14)),
          prescription: [
            {
              name: 'Esomeprazole 40mg (Nexium)',
              dosage: '1 viên/ngày · 14 ngày',
              instructions: 'Uống 1 viên buổi sáng trước ăn 30 phút',
            },
          ],
          images: [
            {
              id: 502,
              name: 'noi-soi-hang-vi-nhap',
              url: '/images/specialty-detail/tieu-hoa-overview.webp',
            },
          ],
          authorDoctorName: 'BS. Nguyễn Văn An',
          reason: 'Bản nháp đang soạn trong phiên khám hiện tại',
          linkedRequestCode: null,
          createdAt: dayjs().subtract(15, 'minute').toISOString(),
          publishedAt: null,
        },
      ],
    },
  ],
]);

let amendmentRequests: AmendmentRequestItem[] = [
  {
    id: 19,
    requestCode: 'REQ-019',
    appointmentId: 11,
    recordCode: 'HS-0011',
    targetVersionNumber: 1,
    patientId: 2,
    patientName: 'Trần Minh Quân',
    patientCode: 'BN000002',
    doctorName: 'BS. Nguyễn Văn An',
    specialtyName: 'Tiêu hóa',
    visitDate: dayjs().format('YYYY-MM-DD'),
    category: 'PRESCRIPTION',
    requestedContent:
      'Trên đơn thuốc ghi Enterogermina 2 ống/ngày trong 7 ngày nhưng khi tư vấn bác sĩ dặn 10 ngày và cần bổ sung hướng dẫn hạn chế sữa tươi trong 3 ngày đầu.',
    reason: 'Đối chiếu đúng số ngày uống để mua đủ thuốc và đặt lịch nhắc.',
    status: 'PENDING',
    createdAt: dayjs().subtract(25, 'minute').toISOString(),
    reviewedAt: null,
    reviewedBy: null,
    reviewerNote: null,
    publishedVersionNumber: null,
  },
  {
    id: 18,
    requestCode: 'REQ-018',
    appointmentId: 9001,
    recordCode: 'HS-2041',
    targetVersionNumber: 1,
    patientId: 1,
    patientName: 'Nguyễn Thị Hoa',
    patientCode: 'BN000001',
    doctorName: 'BS. Nguyễn Văn An',
    specialtyName: 'Tiêu hóa',
    visitDate: dayjs().subtract(5, 'day').format('YYYY-MM-DD'),
    category: 'LAB',
    requestedContent:
      'Phiếu siêu âm ổ bụng tổng quát và men gan AST đã thực hiện sáng hôm khám nhưng chưa thấy cập nhật lên phiên bản v1.',
    reason: 'Cần hồ sơ đầy đủ bản in để lưu theo dõi định kỳ.',
    status: 'APPROVED',
    createdAt: dayjs().subtract(4, 'day').hour(8).minute(45).toISOString(),
    reviewedAt: dayjs().subtract(4, 'day').hour(9).minute(5).toISOString(),
    reviewedBy: 'BS. Nguyễn Văn An',
    reviewerNote: 'Đã đối chiếu phiếu siêu âm lưu trữ và bổ sung đầy đủ vào phiên bản v2.',
    publishedVersionNumber: 2,
  },
  {
    id: 17,
    requestCode: 'REQ-017',
    appointmentId: 8842,
    recordCode: 'HS-8842',
    targetVersionNumber: 1,
    patientId: 1,
    patientName: 'Nguyễn Thị Hoa',
    patientCode: 'BN000001',
    doctorName: 'ThS. BS Nguyễn Thị Kim Dung',
    specialtyName: 'Nội tiết',
    visitDate: dayjs().subtract(38, 'day').format('YYYY-MM-DD'),
    category: 'DIAGNOSIS',
    requestedContent: 'Đề nghị ghi thêm chỉ định tập chạy bộ 60 phút mỗi ngày vào kết luận.',
    reason: 'Muốn dùng giấy kết luận nộp câu lạc bộ thể thao.',
    status: 'REJECTED',
    createdAt: dayjs().subtract(35, 'day').hour(14).minute(10).toISOString(),
    reviewedAt: dayjs().subtract(34, 'day').hour(10).minute(0).toISOString(),
    reviewedBy: 'ThS. BS Nguyễn Thị Kim Dung',
    reviewerNote:
      'Khuyến cáo chuẩn đã tư vấn là vận động 150 phút/tuần phù hợp thể trạng, không kê cường độ chạy bộ 60 phút/ngày trong kết luận y khoa.',
    publishedVersionNumber: null,
  },
];

export function getLatestPublishedVersion(appointmentId: number): MedicalRecordVersion | null {
  const container = recordStore.get(appointmentId);
  if (!container) return null;
  const published = container.versions.filter((v) => v.status === 'PUBLISHED');
  if (published.length === 0) return null;
  return published.reduce((max, cur) => (cur.versionNumber > max.versionNumber ? cur : max));
}

export function getRecordVersionsForPatientMock(appointmentId: number): MedicalRecordVersionsResponse {
  const container = recordStore.get(appointmentId);
  if (!container) throw createMockApiError(404, 'NOT_FOUND');
  const published = [...container.versions]
    .filter((v) => v.status === 'PUBLISHED')
    .sort((a, b) => b.versionNumber - a.versionNumber);

  return {
    appointmentId: container.appointmentId,
    recordCode: container.recordCode,
    patientName: container.patientName,
    patientCode: container.patientCode,
    specialtyName: container.specialtyName,
    visitDate: container.visitDate,
    currentPublishedVersion: published[0]?.versionNumber ?? 0,
    versions: published,
  };
}

export function getRecordVersionsForDoctorMock(appointmentId: number): MedicalRecordVersionsResponse {
  const container = recordStore.get(appointmentId);
  if (!container) {
    return {
      appointmentId,
      recordCode: formatRecordCode(appointmentId),
      patientName: 'Người bệnh',
      patientCode: 'BN000001',
      specialtyName: 'Tiêu hóa',
      visitDate: dayjs().format('YYYY-MM-DD'),
      currentPublishedVersion: 0,
      versions: [],
    };
  }
  const latestPub = getLatestPublishedVersion(appointmentId);
  return {
    appointmentId: container.appointmentId,
    recordCode: container.recordCode,
    patientName: container.patientName,
    patientCode: container.patientCode,
    specialtyName: container.specialtyName,
    visitDate: container.visitDate,
    currentPublishedVersion: latestPub?.versionNumber ?? 0,
    versions: [...container.versions].sort((a, b) => b.versionNumber - a.versionNumber),
  };
}

export function upsertRecordVersionFromDoctorMock(input: {
  appointmentId: number;
  patientId: number;
  patientName: string;
  patientCode: string;
  specialtyId: number;
  specialtyName: string;
  visitDate: string;
  doctorTitle: string;
  doctorName: string;
  room: string;
  status: RecordVersionStatus;
  resultText: string;
  labResults: string | null;
  followUpDate: string | null;
  prescription: PrescriptionMedication[];
  images: { id: number; name: string; url: string }[];
  reason: string;
  linkedRequestCode: string | null;
}): MedicalRecordVersion {
  let container = recordStore.get(input.appointmentId);
  if (!container) {
    container = {
      appointmentId: input.appointmentId,
      recordCode: formatRecordCode(input.appointmentId),
      patientId: input.patientId,
      patientName: input.patientName,
      patientCode: input.patientCode,
      specialtyId: input.specialtyId,
      specialtyName: input.specialtyName,
      visitDate: input.visitDate,
      doctorTitle: input.doctorTitle,
      doctorName: input.doctorName,
      room: input.room,
      versions: [],
    };
    recordStore.set(input.appointmentId, container);
  }

  const now = new Date().toISOString();
  const existingDraft = container.versions.find((v) => v.status === 'DRAFT');

  if (existingDraft && input.status === 'DRAFT') {
    existingDraft.resultText = input.resultText;
    existingDraft.labResults = input.labResults;
    existingDraft.followUpDate = input.followUpDate;
    existingDraft.prescription = input.prescription;
    existingDraft.images = input.images;
    existingDraft.reason = input.reason || existingDraft.reason;
    existingDraft.linkedRequestCode = input.linkedRequestCode ?? existingDraft.linkedRequestCode;
    return existingDraft;
  }

  if (existingDraft && input.status === 'PUBLISHED') {
    const publishedNums = container.versions
      .filter((v) => v.status === 'PUBLISHED')
      .map((v) => v.versionNumber);
    const nextNum = publishedNums.length ? Math.max(...publishedNums) + 1 : 1;
    existingDraft.versionNumber = nextNum;
    existingDraft.status = 'PUBLISHED';
    existingDraft.authorDoctorName = `${input.doctorTitle} ${input.doctorName}`;
    existingDraft.resultText = input.resultText;
    existingDraft.labResults = input.labResults;
    existingDraft.followUpDate = input.followUpDate;
    existingDraft.prescription = input.prescription;
    existingDraft.images = input.images;
    existingDraft.reason =
      input.reason.trim() ||
      (nextNum === 1 ? 'Công bố hồ sơ khám ban đầu' : 'Hiệu chỉnh & công bố phiên bản mới');
    existingDraft.linkedRequestCode = input.linkedRequestCode ?? existingDraft.linkedRequestCode;
    existingDraft.publishedAt = now;

    if (existingDraft.linkedRequestCode) {
      linkPublishedVersionToRequest(
        existingDraft.linkedRequestCode,
        nextNum,
        existingDraft.authorDoctorName,
      );
    }
    return existingDraft;
  }

  const maxNum = container.versions.reduce((max, v) => Math.max(max, v.versionNumber), 0);
  const nextNum = maxNum + 1;

  const created: MedicalRecordVersion = {
    id: nextVersionId++,
    versionNumber: nextNum,
    status: input.status,
    resultText: input.resultText,
    labResults: input.labResults,
    followUpDate: input.followUpDate,
    prescription: input.prescription,
    images: input.images,
    authorDoctorName: `${input.doctorTitle} ${input.doctorName}`,
    reason:
      input.reason.trim() ||
      (nextNum === 1
        ? 'Công bố hồ sơ khám ban đầu'
        : input.status === 'DRAFT'
          ? 'Bản nháp hiệu chỉnh đang soạn'
          : 'Hiệu chỉnh & công bố phiên bản mới'),
    linkedRequestCode: input.linkedRequestCode,
    createdAt: now,
    publishedAt: input.status === 'PUBLISHED' ? now : null,
  };

  // Bảo toàn toàn bộ phiên bản PUBLISHED trước đó (chỉ append mới)
  container.versions.push(created);

  if (created.status === 'PUBLISHED' && created.linkedRequestCode) {
    linkPublishedVersionToRequest(
      created.linkedRequestCode,
      created.versionNumber,
      created.authorDoctorName,
    );
  }
  return created;
}

function linkPublishedVersionToRequest(
  requestCode: string,
  versionNumber: number,
  reviewerName = 'BS. Nguyễn Văn An',
) {
  amendmentRequests = amendmentRequests.map((req) => {
    if (req.requestCode !== requestCode) return req;
    return {
      ...req,
      status: 'APPROVED',
      reviewedAt: req.reviewedAt ?? new Date().toISOString(),
      reviewedBy: req.reviewedBy ?? reviewerName,
      reviewerNote:
        req.reviewerNote ||
        `Đã hiệu chỉnh và công bố phiên bản v${versionNumber} theo phản hồi của người bệnh.`,
      publishedVersionNumber: versionNumber,
    };
  });
}

export function listPatientAmendmentRequestsMock(appointmentId?: number): AmendmentRequestItem[] {
  const list = appointmentId
    ? amendmentRequests.filter((r) => r.appointmentId === appointmentId)
    : amendmentRequests;
  return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function createPatientAmendmentRequestMock(
  appointmentId: number,
  body: unknown,
): AmendmentRequestItem {
  const payload = (body ?? {}) as {
    category?: AmendmentCategory;
    requestedContent?: string;
    reason?: string;
  };
  if (!payload.requestedContent?.trim() || !payload.reason?.trim()) {
    throw createMockApiError(
      400,
      'VALIDATION_ERROR',
      'Vui lòng mô tả nội dung cần xem xét và lý do gửi yêu cầu.',
    );
  }
  const container = recordStore.get(appointmentId);
  if (!container) throw createMockApiError(404, 'NOT_FOUND');
  const latestPub = getLatestPublishedVersion(appointmentId);
  if (!latestPub) {
    throw createMockApiError(409, 'VALIDATION_ERROR', 'Hồ sơ chưa được công bố.');
  }

  const created: AmendmentRequestItem = {
    id: nextRequestId,
    requestCode: `REQ-${String(nextRequestId).padStart(3, '0')}`,
    appointmentId,
    recordCode: container.recordCode,
    targetVersionNumber: latestPub.versionNumber,
    patientId: container.patientId,
    patientName: container.patientName,
    patientCode: container.patientCode,
    doctorName: `${container.doctorTitle} ${container.doctorName}`,
    specialtyName: container.specialtyName,
    visitDate: container.visitDate,
    category: payload.category ?? 'OTHER',
    requestedContent: payload.requestedContent.trim(),
    reason: payload.reason.trim(),
    status: 'PENDING',
    createdAt: new Date().toISOString(),
    reviewedAt: null,
    reviewedBy: null,
    reviewerNote: null,
    publishedVersionNumber: null,
  };
  nextRequestId += 1;
  amendmentRequests = [created, ...amendmentRequests];
  return created;
}

export function listDoctorAmendmentsMock(queryString: string): DoctorAmendmentsResponse {
  const params = new URLSearchParams(queryString);
  const status = (params.get('status') ?? 'ALL') as 'ALL' | AmendmentRequestStatus;

  const counts = {
    all: amendmentRequests.length,
    pending: amendmentRequests.filter((r) => r.status === 'PENDING').length,
    approved: amendmentRequests.filter((r) => r.status === 'APPROVED').length,
    rejected: amendmentRequests.filter((r) => r.status === 'REJECTED').length,
  };

  const items =
    status === 'ALL'
      ? amendmentRequests
      : amendmentRequests.filter((r) => r.status === status);

  return {
    counts,
    items: [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  };
}

export function reviewDoctorAmendmentMock(
  id: number,
  body: unknown,
  reviewerName = 'BS. Nguyễn Văn An',
): AmendmentRequestItem {
  const payload = (body ?? {}) as {
    decision?: 'APPROVED' | 'REJECTED';
    reviewerNote?: string;
  };
  const existing = amendmentRequests.find((r) => r.id === id);
  if (!existing) throw createMockApiError(404, 'NOT_FOUND');
  if (existing.status !== 'PENDING') {
    throw createMockApiError(409, 'VALIDATION_ERROR', 'Yêu cầu này đã được xử lý trước đó.');
  }
  if (payload.decision !== 'APPROVED' && payload.decision !== 'REJECTED') {
    throw createMockApiError(400, 'VALIDATION_ERROR', 'Quyết định không hợp lệ.');
  }
  if (payload.decision === 'REJECTED' && !payload.reviewerNote?.trim()) {
    throw createMockApiError(400, 'VALIDATION_ERROR', 'Vui lòng nhập lý do từ chối.');
  }

  const updated: AmendmentRequestItem = {
    ...existing,
    status: payload.decision,
    reviewedAt: new Date().toISOString(),
    reviewedBy: reviewerName,
    reviewerNote:
      payload.reviewerNote?.trim() ||
      'Bác sĩ chấp nhận xem xét yêu cầu và sẽ tạo bản hiệu chỉnh mới.',
  };

  amendmentRequests = amendmentRequests.map((r) => (r.id === id ? updated : r));
  return updated;
}

export function getPatientLatestPublishedSnapshot(appointmentId: number) {
  return getLatestPublishedVersion(appointmentId);
}
