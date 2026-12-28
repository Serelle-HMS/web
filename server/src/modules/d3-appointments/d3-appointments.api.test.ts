import { describe, expect, it } from 'vitest';
import { SLOT_CAPACITY } from '../../config/rules.js';
import { prisma } from '../../lib/prisma.js';
import { api, apiAs, expectApiError } from '../../test/api.js';
import {
  createAppointment,
  createDoctor,
  createPatient,
  createSpecialty,
} from '../../test/factories.js';
import { freezeTime } from '../../test/time.js';

describe('d3-appointments — lịch hẹn trong ngày và chi tiết lượt khám bác sĩ', () => {
  describe('GET /api/doctor/appointments', () => {
    it('chặn 401 khi chưa đăng nhập, 403 với bệnh nhân và 400 VALIDATION_ERROR khi sai định dạng date', async () => {
      const { user: patientUser } = await createPatient();
      const { user: doctorUser } = await createDoctor();

      expectApiError(await api().get('/api/doctor/appointments'), 401, 'UNAUTHENTICATED');
      expectApiError(await apiAs(patientUser).get('/api/doctor/appointments'), 403, 'FORBIDDEN');
      expectApiError(
        await apiAs(doctorUser).get('/api/doctor/appointments?date=2026-02-30'),
        400,
        'VALIDATION_ERROR',
        ['date'],
      );
    });

    it('mặc định lấy todayVN(), chỉ trả phiếu PAID của chính bác sĩ, đủ counts 5 VisitStatus và xếp theo ticketNumber', async () => {
      freezeTime('2026-12-07T08:30:00+07:00');
      const { user: doctorUser, doctor } = await createDoctor();
      const { doctor: otherDoctor } = await createDoctor();
      const { patient: p1 } = await createPatient({
        fullName: 'Bệnh nhân Một',
        dateOfBirth: '1990-03-15',
        gender: 'MALE',
        allergyStatus: 'HAS',
        allergyNote: 'Dị ứng hải sản',
      });
      const { patient: p2 } = await createPatient({
        fullName: 'Bệnh nhân Hai',
        dateOfBirth: '1988-07-09',
        gender: 'FEMALE',
        allergyStatus: 'NONE',
      });
      const { patient: p3 } = await createPatient();
      const { patient: p4 } = await createPatient();
      const { patient: p5 } = await createPatient();

      // Tạo ticketNumber = 2 trước rồi ticketNumber = 1 sau trong khung 07:00 để kiểm tra sắp xếp tăng dần
      const a0700Second = await createAppointment({
        patient: p2,
        doctor,
        date: '2026-12-07',
        timeSlot: '07:00',
        status: 'PAID',
        visitStatus: 'ARRIVED',
        hasInsurance: false,
        ticketNumber: 2,
      });
      const a0700First = await createAppointment({
        patient: p1,
        doctor,
        date: '2026-12-07',
        timeSlot: '07:00',
        status: 'PAID',
        visitStatus: 'WAITING',
        hasInsurance: true,
        ticketNumber: 1,
      });
      const a0900 = await createAppointment({
        patient: p3,
        doctor,
        date: '2026-12-07',
        timeSlot: '09:00',
        status: 'PAID',
        visitStatus: 'IN_PROGRESS',
      });
      const a1300 = await createAppointment({
        patient: p4,
        doctor,
        date: '2026-12-07',
        timeSlot: '13:00',
        status: 'PAID',
        visitStatus: 'COMPLETED',
      });
      const a1500 = await createAppointment({
        patient: p5,
        doctor,
        date: '2026-12-07',
        timeSlot: '15:00',
        status: 'PAID',
        visitStatus: 'NO_SHOW',
      });

      // Các phiếu không được tính vào danh sách D3: PENDING_PAYMENT, CANCELLED, bác sĩ khác, ngày khác
      await createAppointment({
        patient: p1,
        doctor,
        date: '2026-12-07',
        timeSlot: '09:00',
        status: 'PENDING_PAYMENT',
      });
      await createAppointment({
        patient: p2,
        doctor,
        date: '2026-12-07',
        timeSlot: '09:00',
        status: 'CANCELLED',
        paid: true,
      });
      await createAppointment({
        patient: p1,
        doctor: otherDoctor,
        date: '2026-12-07',
        timeSlot: '07:00',
        status: 'PAID',
        visitStatus: 'WAITING',
      });
      const nextDayAppt = await createAppointment({
        patient: p1,
        doctor,
        date: '2026-12-08',
        timeSlot: '07:00',
        status: 'PAID',
        visitStatus: 'WAITING',
      });

      const todayRes = await apiAs(doctorUser).get('/api/doctor/appointments');
      expect(todayRes.status).toBe(200);
      expect(todayRes.body.date).toBe('2026-12-07');
      expect(todayRes.body.counts).toEqual({
        WAITING: 1,
        ARRIVED: 1,
        IN_PROGRESS: 1,
        COMPLETED: 1,
        NO_SHOW: 1,
      });
      expect(todayRes.body.slots).toHaveLength(4);
      expect(todayRes.body.slots[0]).toEqual({
        timeSlot: '07:00',
        booked: 2,
        capacity: SLOT_CAPACITY,
        appointments: [
          {
            id: a0700First.id,
            ticketNumber: 1,
            patient: {
              id: p1.id,
              fullName: 'Bệnh nhân Một',
              patientCode: p1.patientCode,
              gender: 'MALE',
              birthYear: 1990,
              allergyStatus: 'HAS',
              allergyNote: 'Dị ứng hải sản',
            },
            hasInsurance: true,
            visitStatus: 'WAITING',
          },
          {
            id: a0700Second.id,
            ticketNumber: 2,
            patient: {
              id: p2.id,
              fullName: 'Bệnh nhân Hai',
              patientCode: p2.patientCode,
              gender: 'FEMALE',
              birthYear: 1988,
              allergyStatus: 'NONE',
              allergyNote: null,
            },
            hasInsurance: false,
            visitStatus: 'ARRIVED',
          },
        ],
      });
      expect(todayRes.body.slots[1].appointments.map((a: { id: number }) => a.id)).toEqual([
        a0900.id,
      ]);
      expect(todayRes.body.slots[2].appointments.map((a: { id: number }) => a.id)).toEqual([
        a1300.id,
      ]);
      expect(todayRes.body.slots[3].appointments.map((a: { id: number }) => a.id)).toEqual([
        a1500.id,
      ]);

      // Kiểm tra truyền ?date= tường minh
      const nextDayRes = await apiAs(doctorUser).get('/api/doctor/appointments?date=2026-12-08');
      expect(nextDayRes.status).toBe(200);
      expect(nextDayRes.body.date).toBe('2026-12-08');
      expect(nextDayRes.body.counts).toEqual({
        WAITING: 1,
        ARRIVED: 0,
        IN_PROGRESS: 0,
        COMPLETED: 0,
        NO_SHOW: 0,
      });
      expect(nextDayRes.body.slots[0].appointments.map((a: { id: number }) => a.id)).toEqual([
        nextDayAppt.id,
      ]);
    });
  });

  describe('GET /api/doctor/appointments/:id', () => {
    it('kiểm tra phân quyền 401/403 (bệnh nhân, bác sĩ khác) và mã lỗi 400/404 (chưa thanh toán, đã hủy, không tồn tại)', async () => {
      const { user: patientUser, patient } = await createPatient();
      const { user: doctor1User, doctor: doctor1 } = await createDoctor();
      const { user: doctor2User } = await createDoctor();

      const paidAppt = await createAppointment({
        patient,
        doctor: doctor1,
        date: '2026-12-07',
        timeSlot: '09:00',
        status: 'PAID',
      });
      const pendingAppt = await createAppointment({
        patient,
        doctor: doctor1,
        date: '2026-12-08',
        timeSlot: '09:00',
        status: 'PENDING_PAYMENT',
      });
      const cancelledAppt = await createAppointment({
        patient,
        doctor: doctor1,
        date: '2026-12-09',
        timeSlot: '09:00',
        status: 'CANCELLED',
        paid: true,
      });

      expectApiError(
        await api().get(`/api/doctor/appointments/${paidAppt.id}`),
        401,
        'UNAUTHENTICATED',
      );
      expectApiError(
        await apiAs(patientUser).get(`/api/doctor/appointments/${paidAppt.id}`),
        403,
        'FORBIDDEN',
      );
      expectApiError(
        await apiAs(doctor2User).get(`/api/doctor/appointments/${paidAppt.id}`),
        403,
        'FORBIDDEN',
      );
      expectApiError(
        await apiAs(doctor1User).get('/api/doctor/appointments/abc'),
        400,
        'VALIDATION_ERROR',
        ['id'],
      );
      expectApiError(
        await apiAs(doctor1User).get('/api/doctor/appointments/999999'),
        404,
        'NOT_FOUND',
      );
      expectApiError(
        await apiAs(doctor1User).get(`/api/doctor/appointments/${pendingAppt.id}`),
        404,
        'NOT_FOUND',
      );
      expectApiError(
        await apiAs(doctor1User).get(`/api/doctor/appointments/${cancelledAppt.id}`),
        404,
        'NOT_FOUND',
      );
    });

    it('trả lý do thăm khám người bệnh đã ghi lúc đặt lịch', async () => {
      const { user: doctorUser, doctor } = await createDoctor();
      const { patient } = await createPatient();
      const appt = await createAppointment({
        patient,
        doctor,
        date: '2026-12-07',
        status: 'PAID',
      });
      await prisma.appointment.update({
        where: { id: appt.id },
        data: { reason: 'Đau đầu kéo dài' },
      });

      const res = await apiAs(doctorUser).get(`/api/doctor/appointments/${appt.id}`);

      expect(res.status).toBe(200);
      expect(res.body.reason).toBe('Đau đầu kéo dài');
    });

    it('trả previousVisit: null khi chưa từng có kết quả khám', async () => {
      const { user: doctorUser, doctor } = await createDoctor();
      const { patient } = await createPatient({
        fullName: 'Phạm Minh Tuấn',
        dateOfBirth: '1995-05-20',
        gender: 'MALE',
        phone: '0909111222',
      });
      const appt = await createAppointment({
        patient,
        doctor,
        date: '2026-12-07',
        timeSlot: '13:00',
        status: 'PAID',
        visitStatus: 'ARRIVED',
        hasInsurance: true,
        ticketNumber: 3,
      });

      const res = await apiAs(doctorUser).get(`/api/doctor/appointments/${appt.id}`);

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        id: appt.id,
        ticketNumber: 3,
        date: '2026-12-07',
        timeSlot: '13:00',
        visitStatus: 'ARRIVED',
        hasInsurance: true,
        reason: null,
        patient: {
          id: patient.id,
          fullName: 'Phạm Minh Tuấn',
          patientCode: patient.patientCode,
          gender: 'MALE',
          dateOfBirth: '1995-05-20',
          phone: '0909111222',
          allergyStatus: patient.allergyStatus,
          allergyNote: null,
        },
        previousVisit: null,
      });
    });

    it('trả previousVisit là lượt có kết quả gần nhất từ bất kỳ bác sĩ nào (trừ lượt đang mở) kèm summary 80 ký tự và ảnh', async () => {
      const specialtyOther = await createSpecialty({ name: 'Nội tiết' });
      const { doctor: currentDoctor, user: currentDoctorUser } = await createDoctor();
      const { doctor: otherDoctor } = await createDoctor({
        specialty: specialtyOther,
        title: 'ThS. BS.',
        fullName: 'Lê Hoàng Cường',
      });
      const { patient } = await createPatient();

      // Lượt cũ hơn nữa (không được chọn vì có lượt 2026-12-01 mới hơn)
      const olderVisit = await createAppointment({
        patient,
        doctor: currentDoctor,
        date: '2026-11-15',
        timeSlot: '07:00',
        status: 'PAID',
        visitStatus: 'COMPLETED',
      });
      await prisma.examResult.create({
        data: {
          appointmentId: olderVisit.id,
          resultText: 'Kết quả cũ hơn',
        },
      });

      // Lượt có kết quả gần nhất của bác sĩ khác -> phải được chọn
      const prevVisit = await createAppointment({
        patient,
        doctor: otherDoctor,
        date: '2026-12-01',
        timeSlot: '09:00',
        status: 'PAID',
        visitStatus: 'COMPLETED',
      });
      const longFirstLine =
        'Theo dõi đái tháo đường tuýp 2 ổn định và tiếp tục điều chỉnh chế độ dinh dưỡng hàng ngày';
      await prisma.examResult.create({
        data: {
          appointmentId: prevVisit.id,
          resultText: `\n   ${longFirstLine}\nDòng thứ hai không đưa vào summary`,
        },
      });
      const img1 = await prisma.examImage.create({
        data: {
          appointmentId: prevVisit.id,
          fileName: 'sieu-am-tuyen-giap.jpg',
          filePath: 'seed-sieu-am-tuyen-giap.jpg',
          size: 123_456,
        },
      });
      const img2 = await prisma.examImage.create({
        data: {
          appointmentId: prevVisit.id,
          fileName: 'xet.nghiem.mau.jpeg',
          filePath: 'seed-xet-nghiem-mau.jpeg',
          size: 98_765,
        },
      });

      // Lượt đang mở (dù có examResult cũng không được tự chọn làm previousVisit)
      const currentAppt = await createAppointment({
        patient,
        doctor: currentDoctor,
        date: '2026-12-07',
        timeSlot: '15:00',
        status: 'PAID',
        visitStatus: 'IN_PROGRESS',
      });
      await prisma.examResult.create({
        data: {
          appointmentId: currentAppt.id,
          resultText: 'Kết quả đang nhập ở lượt hiện tại',
        },
      });

      const res = await apiAs(currentDoctorUser).get(`/api/doctor/appointments/${currentAppt.id}`);

      expect(res.status).toBe(200);
      const expectedSummary = `${Array.from(longFirstLine).slice(0, 80).join('').trimEnd()}…`;
      expect(res.body.previousVisit).toEqual({
        appointmentId: prevVisit.id,
        date: '2026-12-01',
        specialty: { id: specialtyOther.id, name: 'Nội tiết' },
        doctorName: 'ThS. BS. Lê Hoàng Cường',
        summary: expectedSummary,
        images: [
          {
            id: img1.id,
            name: 'sieu-am-tuyen-giap',
            url: `/api/files/exam-images/${img1.id}`,
          },
          {
            id: img2.id,
            name: 'xet.nghiem.mau',
            url: `/api/files/exam-images/${img2.id}`,
          },
        ],
      });
    });
  });
});
