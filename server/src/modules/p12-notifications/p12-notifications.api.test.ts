import { describe, expect, it } from 'vitest';
import { NOTIFICATION_PAGE_LIMIT } from '../../config/rules.js';
import { createNotification } from '../../lib/notify.js';
import { api, apiAs, expectApiError } from '../../test/api.js';
import {
  createAppointment,
  createDoctor,
  createPatient,
  createUserWithoutProfile,
} from '../../test/factories.js';
import { freezeTime } from '../../test/time.js';

describe('p12-notifications — thông báo trong ứng dụng', () => {
  it('kiểm tra phân quyền 401 chưa đăng nhập và 403 khi bác sĩ gọi', async () => {
    const { user: doctorUser } = await createDoctor();

    expectApiError(await api().get('/api/me/notifications'), 401, 'UNAUTHENTICATED');
    expectApiError(await api().get('/api/me/notifications/unread-count'), 401, 'UNAUTHENTICATED');
    expectApiError(await api().post('/api/me/notifications/read-all'), 401, 'UNAUTHENTICATED');

    expectApiError(await apiAs(doctorUser).get('/api/me/notifications'), 403, 'FORBIDDEN');
    expectApiError(
      await apiAs(doctorUser).get('/api/me/notifications/unread-count'),
      403,
      'FORBIDDEN',
    );
    expectApiError(
      await apiAs(doctorUser).post('/api/me/notifications/read-all'),
      403,
      'FORBIDDEN',
    );
  });

  it('bệnh nhân chưa có hồ sơ vẫn nhận 200 rỗng / count 0 và 204 khi read-all', async () => {
    const { user } = await createUserWithoutProfile();

    const listRes = await apiAs(user).get('/api/me/notifications');
    expect(listRes.status).toBe(200);
    expect(listRes.body).toEqual({ unreadCount: 0, upcoming: null, items: [] });

    const countRes = await apiAs(user).get('/api/me/notifications/unread-count');
    expect(countRes.status).toBe(200);
    expect(countRes.body).toEqual({ count: 0 });

    const readRes = await apiAs(user).post('/api/me/notifications/read-all');
    expect(readRes.status).toBe(204);
  });

  it('trả đúng thông báo của chính mình (mới nhất trước), upcoming gần nhất chưa qua giờ, unread-count và read-all', async () => {
    // 2026-12-07 10:00 giờ VN -> khung 07:00 đã kết thúc, khung 09:00 đang diễn ra (chưa kết thúc)
    freezeTime('2026-12-07T10:00:00+07:00');
    const { doctor } = await createDoctor();
    const { user: p1User, patient: p1 } = await createPatient();
    const { patient: p2 } = await createPatient();

    // Phiếu đã qua khung giờ hôm nay (07:00) -> không chọn làm upcoming
    await createAppointment({
      patient: p1,
      doctor,
      date: '2026-12-07',
      timeSlot: '07:00',
      status: 'PAID',
    });
    // Phiếu PAID gần nhất còn hiệu lực (hôm nay 09:00) -> phải được chọn làm upcoming
    const nearestUpcoming = await createAppointment({
      patient: p1,
      doctor,
      date: '2026-12-07',
      timeSlot: '09:00',
      status: 'PAID',
    });
    // Phiếu PAID xa hơn
    await createAppointment({
      patient: p1,
      doctor,
      date: '2026-12-09',
      timeSlot: '13:00',
      status: 'PAID',
    });

    const n1 = await createNotification({
      patientId: p1.id,
      type: 'PAYMENT_SUCCESS',
      title: 'Thanh toán thành công',
      body: 'Phiếu đã thanh toán.',
      targetType: 'APPOINTMENT',
      targetId: nearestUpcoming.id,
    });
    const n2 = await createNotification({
      patientId: p1.id,
      type: 'RESULT_READY',
      title: 'Đã có kết quả khám',
      body: 'Bác sĩ đã lưu kết quả.',
      targetType: 'RESULT',
      targetId: nearestUpcoming.id,
    });
    // Thông báo của bệnh nhân khác -> không được lộ sang p1
    await createNotification({
      patientId: p2.id,
      type: 'FOLLOW_UP',
      title: 'Lịch tái khám',
      body: 'Thông báo của người khác.',
      targetType: 'RESULT',
      targetId: 999,
    });

    const unreadBefore = await apiAs(p1User).get('/api/me/notifications/unread-count');
    expect(unreadBefore.status).toBe(200);
    expect(unreadBefore.body).toEqual({ count: 2 });

    const listRes = await apiAs(p1User).get('/api/me/notifications');
    expect(listRes.status).toBe(200);
    expect(listRes.body.unreadCount).toBe(2);
    expect(listRes.body.upcoming).toMatchObject({
      id: nearestUpcoming.id,
      date: '2026-12-07',
      timeSlot: '09:00',
      status: 'PAID',
    });
    expect(listRes.body.items).toHaveLength(2);
    expect(listRes.body.items[0]).toMatchObject({
      id: n2.id,
      type: 'RESULT_READY',
      isRead: false,
      target: { type: 'RESULT', id: nearestUpcoming.id },
    });
    expect(listRes.body.items[1]).toMatchObject({
      id: n1.id,
      type: 'PAYMENT_SUCCESS',
      isRead: false,
      target: { type: 'APPOINTMENT', id: nearestUpcoming.id },
    });

    // Đánh dấu đã đọc tất cả -> unread-count về 0 và isRead = true
    const readRes = await apiAs(p1User).post('/api/me/notifications/read-all');
    expect(readRes.status).toBe(204);

    const unreadAfter = await apiAs(p1User).get('/api/me/notifications/unread-count');
    expect(unreadAfter.body).toEqual({ count: 0 });

    const listAfter = await apiAs(p1User).get('/api/me/notifications');
    expect(listAfter.body.unreadCount).toBe(0);
    expect(listAfter.body.items.every((item: { isRead: boolean }) => item.isRead)).toBe(true);
  });

  it('giới hạn tối đa 20 thông báo mới nhất (mục 5.15)', async () => {
    const { user, patient } = await createPatient();

    for (let i = 1; i <= NOTIFICATION_PAGE_LIMIT + 5; i += 1) {
      await createNotification({
        patientId: patient.id,
        type: 'MEDICATION_REMINDER',
        title: `Nhắc thuốc #${i}`,
        body: `Nội dung ${i}`,
        targetType: 'REMINDER',
        targetId: i,
      });
    }

    const res = await apiAs(user).get('/api/me/notifications');
    expect(res.status).toBe(200);
    expect(res.body.unreadCount).toBe(NOTIFICATION_PAGE_LIMIT + 5);
    expect(res.body.items).toHaveLength(NOTIFICATION_PAGE_LIMIT);
    expect(res.body.items[0].title).toBe(`Nhắc thuốc #${NOTIFICATION_PAGE_LIMIT + 5}`);
  });
});
