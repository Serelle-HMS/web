import { describe, expect, it } from 'vitest';
import { CLINIC_INFO } from '../../config/clinic.js';
import { api, apiAs, expectApiError } from '../../test/api.js';
import {
  createAppointment,
  createDoctor,
  createPatient,
  createSpecialty,
} from '../../test/factories.js';

describe('p17-invoice — xem trước hóa đơn và tải PDF', () => {
  it('trả 200 dữ liệu hóa đơn và file PDF đúng tên file HD-2026-xxxxxx.pdf cho phiếu PAID của chính mình', async () => {
    const specialty = await createSpecialty({ name: 'Thần kinh', price: 300_000 });
    const { doctor } = await createDoctor({
      specialty,
      fullName: 'Trịnh Minh Khôi',
      title: 'ThS. BS.',
      room: 'Phòng 205',
    });
    const { user, patient } = await createPatient({
      fullName: 'Nguyễn Thị Hoa',
      patientCode: 'BN000001',
    });
    const paidAt = new Date('2026-12-08T02:00:00.000Z');
    const appointment = await createAppointment({
      patient,
      doctor,
      date: '2026-12-09',
      timeSlot: '09:00',
      status: 'PAID',
      price: 300_000,
      paymentMethod: 'QR',
      invoiceNumber: 'HD-2026-000131',
      paidAt,
    });

    const jsonRes = await apiAs(user).get(`/api/appointments/${appointment.id}/invoice`);
    expect(jsonRes.status).toBe(200);
    expect(jsonRes.body).toEqual({
      invoiceNumber: 'HD-2026-000131',
      issuedDate: '2026-12-08',
      seller: {
        name: CLINIC_INFO.name,
        address: CLINIC_INFO.address,
        email: CLINIC_INFO.email,
      },
      buyer: {
        fullName: 'Nguyễn Thị Hoa',
        patientCode: 'BN000001',
        email: user.email,
      },
      paymentMethod: 'QR',
      items: [
        {
          description:
            'Khám chuyên khoa Thần kinh — STT #1 · Phòng 205 · ThS. BS. Trịnh Minh Khôi · 09/12/2026 (09:00 – 11:00)',
          amount: 300_000,
        },
      ],
      total: 300_000,
    });

    const pdfRes = await apiAs(user).get(`/api/appointments/${appointment.id}/invoice.pdf`);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');
    expect(pdfRes.headers['content-disposition']).toContain('HD-2026-000131.pdf');
    expect(Buffer.isBuffer(pdfRes.body)).toBe(true);
    expect((pdfRes.body as Buffer).subarray(0, 5).toString('ascii')).toBe('%PDF-');
  });

  it('kiểm tra phân quyền 401/403 và trả 404 cho phiếu chờ thanh toán hoặc đã hoàn tiền', async () => {
    const { user: doctorUser, doctor } = await createDoctor();
    const { user: ownerUser, patient: owner } = await createPatient();
    const { user: otherUser } = await createPatient();

    const paid = await createAppointment({
      patient: owner,
      doctor,
      date: '2026-12-08',
      status: 'PAID',
    });
    const pending = await createAppointment({
      patient: owner,
      doctor,
      date: '2026-12-09',
      status: 'PENDING_PAYMENT',
    });
    const refunded = await createAppointment({
      patient: owner,
      doctor,
      date: '2026-12-10',
      status: 'CANCELLED',
      paid: true,
    });

    expectApiError(await api().get(`/api/appointments/${paid.id}/invoice`), 401, 'UNAUTHENTICATED');
    expectApiError(
      await api().get(`/api/appointments/${paid.id}/invoice.pdf`),
      401,
      'UNAUTHENTICATED',
    );
    expectApiError(
      await apiAs(doctorUser).get(`/api/appointments/${paid.id}/invoice`),
      403,
      'FORBIDDEN',
    );
    expectApiError(
      await apiAs(otherUser).get(`/api/appointments/${paid.id}/invoice`),
      403,
      'FORBIDDEN',
    );
    expectApiError(
      await apiAs(otherUser).get(`/api/appointments/${paid.id}/invoice.pdf`),
      403,
      'FORBIDDEN',
    );
    expectApiError(
      await apiAs(ownerUser).get('/api/appointments/abc/invoice'),
      400,
      'VALIDATION_ERROR',
      ['id'],
    );
    expectApiError(
      await apiAs(ownerUser).get('/api/appointments/999999/invoice'),
      404,
      'NOT_FOUND',
    );
    expectApiError(
      await apiAs(ownerUser).get(`/api/appointments/${pending.id}/invoice`),
      404,
      'NOT_FOUND',
    );
    expectApiError(
      await apiAs(ownerUser).get(`/api/appointments/${refunded.id}/invoice`),
      404,
      'NOT_FOUND',
    );
    expectApiError(
      await apiAs(ownerUser).get(`/api/appointments/${refunded.id}/invoice.pdf`),
      404,
      'NOT_FOUND',
    );
  });
});
