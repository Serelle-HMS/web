import { describe, expect, it } from 'vitest';
import type { HealthPackage } from '../../lib/health-packages';
import { addDays, isWeekday, todayVN } from '../../lib/time';
import type {
  AdminAppointmentsResponse,
  AdminAuditLogsResponse,
  AdminDoctorItem,
  AdminPackageItem,
  AdminPaymentsResponse,
  AdminSpecialtyItem,
  AdminStatsCapacity,
  Appointment,
  DoctorMe,
  LockUserResponse,
  User,
} from '../types';
import { resolveMockResponse } from './index';

function nextWeekdayDate(offsetStart = 1): string {
  const today = todayVN();
  for (let i = offsetStart; i < 20; i += 1) {
    const candidate = addDays(today, i);
    if (isWeekday(candidate)) return candidate;
  }
  return addDays(today, 1);
}

describe('Cross-flow mock integration (Patient <-> Doctor <-> Admin)', () => {
  it.each(['benhnhan@serelle.test', 'admin@serelle.test', 'bs.tieuhoa1@serelle.test'])(
    'từ chối mật khẩu sai của tài khoản demo %s',
    async (email) => {
      await expect(
        resolveMockResponse('POST', '/api/auth/login', { email, password: 'wrong-demo-password' }),
      ).rejects.toMatchObject({ status: 401, code: 'INVALID_CREDENTIALS' });
    },
  );

  it('đồng bộ đặt lịch, thanh toán, đổi giá không ảnh hưởng phiếu cũ và hoàn tiền không trừ hai lần', async () => {
    const capBefore = await resolveMockResponse<AdminStatsCapacity>(
      'GET',
      '/api/admin/stats/capacity?period=MONTH',
    );
    const payBefore = await resolveMockResponse<AdminPaymentsResponse>(
      'GET',
      '/api/admin/payments?period=MONTH',
    );
    expect(capBefore).toBeDefined();
    expect(payBefore).toBeDefined();

    // Xác minh công thức netRevenue không trừ refundedAmount hai lần
    const paidOnlySum = payBefore!.items
      .filter((i) => i.status === 'PAID')
      .reduce((s, r) => s + r.amount, 0);
    if (payBefore!.total <= payBefore!.pageSize) {
      expect(payBefore!.summary.netRevenue).toBe(paidOnlySum);
    }

    // Bệnh nhân đăng nhập & đặt lịch khoa Tiêu hóa (giá gốc 150.000đ)
    await resolveMockResponse<{ user: User }>('POST', '/api/auth/login', {
      email: 'benhnhan@serelle.test',
      password: 'serelle123',
    });

    const date = nextWeekdayDate(1);
    const created1 = await resolveMockResponse<Appointment>('POST', '/api/appointments', {
      doctorId: 1,
      date,
      timeSlot: '13:00',
      hasInsurance: true,
    });
    expect(created1!.price).toBe(150000);

    const paid1 = await resolveMockResponse<Appointment>(
      'POST',
      `/api/appointments/${created1!.id}/pay`,
      { method: 'QR' },
    );
    expect(paid1!.status).toBe('PAID');

    // Kiểm tra A2 và A6 phản ánh ngay phiếu vừa thanh toán và KHÔNG lộ tên bệnh nhân
    const apptsAfterPay1 = await resolveMockResponse<AdminAppointmentsResponse>(
      'GET',
      `/api/admin/appointments?period=ALL&q=${created1!.id}`,
    );
    expect(apptsAfterPay1!.items.some((a) => a.id === created1!.id)).toBe(true);
    expect('fullName' in apptsAfterPay1!.items[0]).toBe(false);

    const payAfter1 = await resolveMockResponse<AdminPaymentsResponse>(
      'GET',
      '/api/admin/payments?period=MONTH',
    );
    expect(payAfter1!.summary.netRevenue).toBe(payBefore!.summary.netRevenue + 150000);
    expect(payAfter1!.summary.paidCount).toBe(payBefore!.summary.paidCount + 1);

    const capAfter1 = await resolveMockResponse<AdminStatsCapacity>(
      'GET',
      '/api/admin/stats/capacity?period=MONTH',
    );
    expect(capAfter1!.booked).toBe(capBefore!.booked + 1);

    // Admin đổi giá chuyên khoa Tiêu hóa từ 150.000đ lên 220.000đ
    await resolveMockResponse<{ user: User }>('POST', '/api/auth/login', {
      email: 'admin@serelle.test',
      password: 'serelle123',
    });
    const updatedSpec = await resolveMockResponse<AdminSpecialtyItem>(
      'PATCH',
      '/api/admin/specialties/1',
      { price: 220000 },
    );
    expect(updatedSpec!.price).toBe(220000);

    // Phiếu cũ vẫn giữ giá 150.000đ và gắn cờ isOldPrice = true
    const oldPayQuery = await resolveMockResponse<AdminPaymentsResponse>(
      'GET',
      `/api/admin/payments?period=ALL&q=${created1!.id}`,
    );
    expect(oldPayQuery!.items[0].amount).toBe(150000);
    expect(oldPayQuery!.items[0].isOldPrice).toBe(true);

    // Đặt & thanh toán phiếu mới theo giá 220.000đ, rồi hủy hoàn tiền
    await resolveMockResponse<{ user: User }>('POST', '/api/auth/login', {
      email: 'benhnhan@serelle.test',
      password: 'serelle123',
    });
    const created2 = await resolveMockResponse<Appointment>('POST', '/api/appointments', {
      doctorId: 1,
      date: nextWeekdayDate(3),
      timeSlot: '15:00',
      hasInsurance: false,
    });
    expect(created2!.price).toBe(220000);
    await resolveMockResponse<Appointment>('POST', `/api/appointments/${created2!.id}/pay`, {
      method: 'EWALLET',
    });

    const payWithBoth = await resolveMockResponse<AdminPaymentsResponse>(
      'GET',
      '/api/admin/payments?period=MONTH',
    );
    expect(payWithBoth!.summary.netRevenue).toBe(payAfter1!.summary.netRevenue + 220000);

    await resolveMockResponse('POST', `/api/appointments/${created2!.id}/cancel`);
    const payAfterCancel = await resolveMockResponse<AdminPaymentsResponse>(
      'GET',
      '/api/admin/payments?period=MONTH',
    );
    expect(payAfterCancel!.summary.refundedCount).toBe(payWithBoth!.summary.refundedCount + 1);
    expect(payAfterCancel!.summary.refundedAmount).toBe(
      payWithBoth!.summary.refundedAmount + 220000,
    );
    // Hủy phiếu 220k -> tổng thu thực nhận giảm đúng 220k về mức trước khi đặt phiếu 2 (không trừ 440k)
    expect(payAfterCancel!.summary.netRevenue).toBe(payAfter1!.summary.netRevenue);
  });

  it('tạo bác sĩ mới, đăng nhập đúng tài khoản, khóa/mở khóa & bật/tắt nhận khám giữ nguyên phiếu đã đặt', async () => {
    await resolveMockResponse<{ user: User }>('POST', '/api/auth/login', {
      email: 'admin@serelle.test',
      password: 'serelle123',
    });

    const createdDoc = await resolveMockResponse<AdminDoctorItem>('POST', '/api/admin/doctors', {
      fullName: 'Trần Minh Khoa',
      title: 'ThS. BS.',
      email: 'bs.khoatran99@serelle.test',
      tempPassword: 'pass999',
      specialtyId: 2,
      room: 'Phòng 215',
      floor: 'Tầng 2',
    });
    expect(createdDoc!.isActive).toBe(true);
    expect(createdDoc!.isAcceptingBookings).toBe(true);

    // Đặt 1 phiếu với bác sĩ mới tạo
    await resolveMockResponse<{ user: User }>('POST', '/api/auth/login', {
      email: 'benhnhan@serelle.test',
      password: 'serelle123',
    });
    const bookedForNewDoc = await resolveMockResponse<Appointment>('POST', '/api/appointments', {
      doctorId: createdDoc!.doctorId,
      date: nextWeekdayDate(4),
      timeSlot: '13:00',
      hasInsurance: true,
    });
    await resolveMockResponse<Appointment>('POST', `/api/appointments/${bookedForNewDoc!.id}/pay`, {
      method: 'QR',
    });

    // Bác sĩ mới đăng nhập -> GET /api/doctor/me trả đúng bác sĩ mới (không cứng BS. Nguyễn Văn An)
    await resolveMockResponse<{ user: User }>('POST', '/api/auth/login', {
      email: 'bs.khoatran99@serelle.test',
      password: 'pass999',
    });
    const doctorMe = await resolveMockResponse<DoctorMe>('GET', '/api/doctor/me');
    expect(doctorMe!.id).toBe(createdDoc!.doctorId);
    expect(doctorMe!.fullName).toBe('Trần Minh Khoa');
    expect(doctorMe!.room).toBe('Phòng 215');

    // Khóa bác sĩ -> tự động tắt nhận khám, chặn slot mới & đăng nhập, nhưng giữ nguyên phiếu đã đặt
    await resolveMockResponse<{ user: User }>('POST', '/api/auth/login', {
      email: 'admin@serelle.test',
      password: 'serelle123',
    });
    const locked = await resolveMockResponse<LockUserResponse>(
      'PATCH',
      `/api/admin/users/${createdDoc!.userId}/lock`,
      { locked: true },
    );
    expect(locked!.isActive).toBe(false);
    expect(locked!.isAcceptingBookings).toBe(false);

    await expect(
      resolveMockResponse('POST', '/api/auth/login', {
        email: 'bs.khoatran99@serelle.test',
        password: 'pass999',
      }),
    ).rejects.toMatchObject({ code: 'ACCOUNT_LOCKED' });

    await expect(
      resolveMockResponse(
        'GET',
        `/api/doctors/${createdDoc!.doctorId}/slots?date=${nextWeekdayDate(4)}`,
      ),
    ).rejects.toMatchObject({ code: 'NOT_ACCEPTING' });

    // Mở khóa -> isAcceptingBookings giữ nguyên false cho đến khi bật thủ công
    const unlocked = await resolveMockResponse<LockUserResponse>(
      'PATCH',
      `/api/admin/users/${createdDoc!.userId}/lock`,
      { locked: false },
    );
    expect(unlocked!.isActive).toBe(true);
    expect(unlocked!.isAcceptingBookings).toBe(false);

    // Phiếu đã đặt vẫn tồn tại nguyên vẹn trong A2
    const existingAppt = await resolveMockResponse<AdminAppointmentsResponse>(
      'GET',
      `/api/admin/appointments?period=ALL&q=${bookedForNewDoc!.id}`,
    );
    expect(existingAppt!.items).toHaveLength(1);
    expect(existingAppt!.items[0].status).toBe('WAITING');
  });

  it('đồng bộ bảng giá gói khám và nhật ký phiên bản bệnh án chỉ lưu metadata', async () => {
    const pkgUpdated = await resolveMockResponse<AdminPackageItem>(
      'PATCH',
      '/api/admin/packages/suc-khoe-dinh-ky',
      { price: 1290000 },
    );
    expect(pkgUpdated!.price).toBe(1290000);

    const publicPackages = await resolveMockResponse<HealthPackage[]>(
      'GET',
      '/api/health-packages',
    );
    const foundPkg = publicPackages!.find((p) => p.slug === 'suc-khoe-dinh-ky');
    expect(foundPkg?.price).toBe(1290000);

    // Bác sĩ công bố bệnh án -> cập nhật trạng thái A2 & ghi log PUBLISH_VERSION (không lộ chẩn đoán)
    await resolveMockResponse<{ user: User }>('POST', '/api/auth/login', {
      email: 'bs.tieuhoa1@serelle.test',
      password: 'serelle123',
    });
    const secretDiagnosis = 'CHAN_DOAN_NHAY_CAM_TEST_123';
    await resolveMockResponse('PUT', '/api/doctor/appointments/1/exam-result', {
      status: 'PUBLISHED',
      resultText: secretDiagnosis,
      labResults: 'ALT | 35 | U/L | <= 40 | NORMAL',
      followUpDate: null,
      prescription: [],
      reason: 'Công bố kết quả test',
    });

    const apptsCheck = await resolveMockResponse<AdminAppointmentsResponse>(
      'GET',
      '/api/admin/appointments?period=ALL&q=000001',
    );
    const appt1 = apptsCheck!.items.find((a) => a.id === 1);
    expect(appt1?.status).toBe('COMPLETED');

    const patientAppt1 = await resolveMockResponse<Appointment>('GET', '/api/appointments/1');
    expect(patientAppt1?.visitStatus).toBe('COMPLETED');
    expect(patientAppt1?.hasResult).toBe(true);

    const logs = await resolveMockResponse<AdminAuditLogsResponse>(
      'GET',
      '/api/admin/audit-logs?period=ALL&group=RECORD',
    );
    const pubLog = logs!.items.find((l) => l.action === 'PUBLISH_VERSION');
    expect(pubLog).toBeDefined();
    expect(pubLog!.targetLabel).toContain('HS-0001');
    expect(pubLog!.targetLabel).not.toContain(secretDiagnosis);
  });
});
