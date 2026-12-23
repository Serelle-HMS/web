import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { DoctorPatientHistoryItem, DoctorPatientRecord } from '../api/types';
import { apiError } from '../test/mockApi';
import { renderWithProviders } from '../test/render';
import { DoctorPatientRecordPage } from './DoctorPatientRecordPage';

const apiKey = 'GET /api/doctor/patients/7';

function visit(
  appointmentId: number,
  date: string,
  extra: Partial<DoctorPatientHistoryItem> = {},
): DoctorPatientHistoryItem {
  const resultText = extra.resultText ?? 'Viêm dạ dày cấp.\nĂn uống điều độ.';
  return {
    appointmentId,
    date,
    specialty: { id: 1, name: 'Tiêu hóa' },
    doctorName: 'BS. Nguyễn Văn An',
    isMine: true,
    summary: resultText.split('\n')[0],
    resultText,
    labResults: null,
    followUpDate: null,
    imageCount: 0,
    ...extra,
  };
}

function record(extra: Partial<DoctorPatientRecord> = {}): DoctorPatientRecord {
  return {
    patient: {
      id: 7,
      fullName: 'Nguyễn Thị Hoa',
      patientCode: 'BN000001',
      gender: 'FEMALE',
      dateOfBirth: '1995-04-12',
      age: 31,
      phone: '0901234567',
      email: 'benhnhan@serelle.test',
      address: '48 Đường Hoa Lan, Phường Phú Nhuận, Thành phố Hồ Chí Minh',
      allergyStatus: 'HAS',
      allergyNote: 'Dị ứng penicillin',
    },
    latestPrescription: {
      appointmentId: 21,
      date: '2026-11-23',
      items: [
        {
          name: 'Omeprazol 20mg',
          dosage: '1 viên × 1 lần/ngày',
          instructions: 'Uống trước ăn sáng 30 phút',
        },
      ],
    },
    history: [
      visit(21, '2026-11-23', {
        labResults: 'Test HP hơi thở: âm tính.',
        followUpDate: '2026-12-07',
        imageCount: 1,
      }),
      visit(18, '2026-09-15', {
        specialty: { id: 2, name: 'Nội tiết' },
        doctorName: 'BS. Lê Hoàng Cường',
        isMine: false,
        resultText: 'Đường huyết ổn định.',
      }),
      visit(12, '2026-06-02', { resultText: 'Đau thượng vị.' }),
      visit(9, '2026-03-04', { resultText: 'Khám định kỳ lần đầu.' }),
    ],
    prescriptions: [
      {
        appointmentId: 21,
        date: '2026-11-23',
        doctorName: 'BS. Nguyễn Văn An',
        items: [{ name: 'Gaviscon', dosage: '1 gói', instructions: 'Uống sau ăn' }],
      },
    ],
    images: [
      {
        id: 88,
        name: 'noi-soi-da-day',
        url: '/api/files/exam-images/88',
        size: 524288,
        date: '2026-11-23',
        appointmentId: 21,
      },
    ],
    todayAppointment: {
      id: 30,
      ticketNumber: 1,
      date: '2026-12-02',
      timeSlot: '07:00',
      room: 'Phòng 101',
      specialty: { id: 1, name: 'Tiêu hóa' },
      hasInsurance: true,
      visitStatus: 'IN_PROGRESS',
    },
    ...extra,
  };
}

function renderPage(body: DoctorPatientRecord = record()) {
  return renderWithProviders(<DoctorPatientRecordPage />, {
    route: '/bac-si/benh-nhan/7',
    path: '/bac-si/benh-nhan/:patientId',
    api: { [apiKey]: { body } },
  });
}

async function card(name: string) {
  return within(await screen.findByRole('region', { name }));
}

describe('D6 · Hồ sơ bệnh nhân', () => {
  it('hiện đầu trang, cảnh báo dị ứng và thông tin liên hệ', async () => {
    renderPage();

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Nguyễn Thị Hoa');
    expect(screen.getByText('BN000001, nữ, 31 tuổi, có thẻ BHYT')).toBeInTheDocument();
    expect(screen.getByText('NH')).toBeInTheDocument();
    expect(
      screen.getByText('Dị ứng penicillin — bệnh nhân tự khai trong hồ sơ'),
    ).toBeInTheDocument();

    const contact = await card('Thông tin liên hệ');
    expect(contact.getByText('12/04/1995')).toBeInTheDocument();
    expect(contact.getByText('0901 234 567')).toBeInTheDocument();
    expect(contact.getByText('benhnhan@serelle.test')).toBeInTheDocument();
    expect(
      contact.getByText('48 Đường Hoa Lan, Phường Phú Nhuận, Thành phố Hồ Chí Minh'),
    ).toBeInTheDocument();
  });

  it('hiện lượt khám hôm nay và mở D5 của đúng lượt', async () => {
    const { user } = renderPage();

    const today = await card('Lượt khám hôm nay');
    expect(today.getByText('Đang khám')).toBeInTheDocument();
    expect(today.getByText('Thứ Tư, 02/12/2026, 07:00 – 09:00')).toBeInTheDocument();
    expect(today.getByText('STT 01, phòng 101, khoa Tiêu hóa')).toBeInTheDocument();

    await user.click(today.getByRole('link', { name: 'Nhập kết quả khám' }));
    expect(screen.getByTestId('location')).toHaveTextContent('/bac-si/nhap-ket-qua/30');
  });

  it('không có lượt hôm nay thì không nối BHYT và không có thẻ lượt khám', async () => {
    renderPage(record({ todayAppointment: null }));

    expect(await screen.findByText('BN000001, nữ, 31 tuổi')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Lượt khám hôm nay' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Nhập kết quả khám' })).not.toBeInTheDocument();
  });

  it('không nối BHYT khi lượt hôm nay không có thẻ', async () => {
    const base = record();
    renderPage(record({ todayAppointment: { ...base.todayAppointment!, hasInsurance: false } }));

    expect(await screen.findByText('BN000001, nữ, 31 tuổi')).toBeInTheDocument();
    expect(screen.queryByText(/có thẻ BHYT/)).not.toBeInTheDocument();
  });

  it('tổng quan hiện đơn thuốc gần nhất và ba lượt khám gần đây', async () => {
    renderPage();

    const prescription = await card('Đơn thuốc gần nhất (23/11/2026)');
    expect(prescription.getByText('Omeprazol 20mg')).toBeInTheDocument();
    expect(
      prescription.getByText('1 viên × 1 lần/ngày, uống trước ăn sáng 30 phút'),
    ).toBeInTheDocument();

    const history = await card('Lịch sử khám');
    expect(history.getAllByRole('listitem')).toHaveLength(3);
    expect(history.getByText('23/11/2026, khoa Tiêu hóa, BS. Nguyễn Văn An')).toBeInTheDocument();
    expect(history.getByText('Viêm dạ dày cấp.')).toBeInTheDocument();
    expect(history.queryByText(/Test HP hơi thở/)).not.toBeInTheDocument();
    expect(history.getByText('Bác sĩ khác, chỉ xem')).toBeInTheDocument();
    expect(history.getAllByText('Lượt của tôi')).toHaveLength(2);
  });

  it('tab Lịch sử khám hiện mọi lượt kèm cận lâm sàng và ngày tái khám', async () => {
    const { user } = renderPage();

    await user.click(await screen.findByRole('tab', { name: 'Lịch sử khám' }));

    expect(screen.getByRole('tab', { name: 'Lịch sử khám' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    const panel = within(screen.getByRole('tabpanel'));
    expect(panel.getAllByRole('listitem')).toHaveLength(4);
    expect(panel.getByText(/Ăn uống điều độ\./)).toHaveTextContent('Viêm dạ dày cấp.');
    expect(panel.getByText('Cận lâm sàng: Test HP hơi thở: âm tính.')).toBeInTheDocument();
    expect(panel.getByText('Ngày tái khám: 07/12/2026')).toBeInTheDocument();
    expect(panel.getByText('1 ảnh kết quả')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Thông tin liên hệ' })).not.toBeInTheDocument();
  });

  it('đổi tab được bằng phím mũi tên', async () => {
    const { user } = renderPage();

    await user.click(await screen.findByRole('tab', { name: 'Tổng quan' }));
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Lịch sử khám' })).toHaveFocus();
    expect(screen.getByRole('tab', { name: 'Lịch sử khám' })).toHaveAttribute(
      'aria-selected',
      'true',
    );

    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(screen.getByRole('tab', { name: 'Ảnh kết quả' })).toHaveFocus();
  });

  it('tab Đơn thuốc nhóm theo lượt khám', async () => {
    const { user } = renderPage();

    await user.click(await screen.findByRole('tab', { name: 'Đơn thuốc' }));

    const group = await card('23/11/2026, BS. Nguyễn Văn An');
    expect(group.getByText('Gaviscon')).toBeInTheDocument();
    expect(group.getByText('1 gói, uống sau ăn')).toBeInTheDocument();
  });

  it('tab Ảnh kết quả mở được ảnh, xem thông tin và tải về', async () => {
    const { user } = renderPage();

    await user.click(await screen.findByRole('tab', { name: 'Ảnh kết quả' }));
    await user.click(screen.getByRole('button', { name: 'Xem ảnh noi-soi-da-day' }));

    const dialog = within(screen.getByRole('dialog', { name: 'noi-soi-da-day' }));
    expect(
      dialog.getByText('BN000001, Nguyễn Thị Hoa, 23/11/2026, BS. Nguyễn Văn An, 512 KB'),
    ).toBeInTheDocument();
    expect(dialog.getByRole('img', { name: 'noi-soi-da-day' })).toHaveAttribute(
      'src',
      '/api/files/exam-images/88',
    );
    expect(dialog.getByRole('link', { name: 'Tải ảnh' })).toHaveAttribute(
      'href',
      '/api/files/exam-images/88',
    );

    await user.click(dialog.getByRole('button', { name: 'Đóng' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('bệnh nhân chưa có dữ liệu khám thì mỗi tab có câu trống', async () => {
    const { user } = renderPage(
      record({
        latestPrescription: null,
        history: [],
        prescriptions: [],
        images: [],
        todayAppointment: null,
      }),
    );

    expect(await screen.findByText('Chưa có đơn thuốc nào.')).toBeInTheDocument();
    expect(screen.getByText('Chưa có lượt khám nào có kết quả.')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Lịch sử khám' }));
    expect(screen.getByRole('heading', { name: 'Chưa có lịch sử khám' })).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Đơn thuốc' }));
    expect(screen.getByRole('heading', { name: 'Chưa có đơn thuốc' })).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Ảnh kết quả' }));
    expect(screen.getByRole('heading', { name: 'Chưa có ảnh kết quả' })).toBeInTheDocument();
  });

  it('báo đang tải trong lúc chờ', () => {
    renderPage();
    expect(screen.getByText('Đang tải hồ sơ bệnh nhân...')).toBeInTheDocument();
  });

  it.each([
    [403, 'FORBIDDEN', 'Bạn không có quyền xem hồ sơ bệnh nhân này.'],
    [404, 'NOT_FOUND', 'Không tìm thấy bệnh nhân.'],
  ] as const)('lỗi %i hiện thông báo và đường về danh sách', async (status, code, message) => {
    renderWithProviders(<DoctorPatientRecordPage />, {
      route: '/bac-si/benh-nhan/7',
      path: '/bac-si/benh-nhan/:patientId',
      api: { [apiKey]: apiError(status, code, message) },
    });

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Về danh sách bệnh nhân' })).toHaveAttribute(
      'href',
      '/bac-si/benh-nhan',
    );
    expect(screen.queryByRole('button', { name: 'Thử lại' })).not.toBeInTheDocument();
  });

  it('lỗi máy chủ cho thử lại', async () => {
    let calls = 0;
    const { user } = renderWithProviders(<DoctorPatientRecordPage />, {
      route: '/bac-si/benh-nhan/7',
      path: '/bac-si/benh-nhan/:patientId',
      api: {
        [apiKey]: () => {
          calls += 1;
          return calls === 1 ? apiError(500, 'INTERNAL_ERROR') : { body: record() };
        },
      },
    });

    await user.click(await screen.findByRole('button', { name: 'Thử lại' }));
    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Nguyễn Thị Hoa'),
    );
  });
});
