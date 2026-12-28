import { describe, expect, it } from 'vitest';
import { CLINIC_INFO } from '../../config/clinic.js';
import { ALMOST_FULL_THRESHOLD, SLOT_CAPACITY } from '../../config/rules.js';
import { prisma } from '../../lib/prisma.js';
import { api, apiAs, expectApiError } from '../../test/api.js';
import {
  createAppointment,
  createDoctor,
  createPatient,
  createSpecialty,
  createUserWithoutProfile,
} from '../../test/factories.js';
import { freezeTime } from '../../test/time.js';

describe('p5-booking — chuyên khoa, bác sĩ, khung giờ và đặt phiếu khám', () => {
  describe('GET /api/specialties và GET /api/specialties/:id/doctors (công khai)', () => {
    it('GET /api/specialties trả 200 công khai đúng cấu trúc kèm bác sĩ theo thứ tự id', async () => {
      const s1 = await createSpecialty({
        name: 'Tiêu hóa',
        shortDescription: 'Khám dạ dày, gan mật.',
        price: 150_000,
        scope: ['Đau thượng vị', 'Gan mật'],
        note: 'Nhịn ăn 6 giờ.',
      });
      const s2 = await createSpecialty({
        name: 'Thần kinh',
        shortDescription: 'Khám đau đầu, tiền đình.',
        price: 300_000,
        scope: ['Đau đầu'],
        note: 'Ghi chú thuốc đang dùng.',
      });
      const { doctor: d1 } = await createDoctor({
        specialty: s1,
        fullName: 'Nguyễn Văn An',
        title: 'BS.',
        room: 'Phòng 101',
      });
      const { doctor: d2 } = await createDoctor({
        specialty: s1,
        fullName: 'Trần Thị Bình',
        title: 'BS.',
        room: 'Phòng 102',
      });

      const res = await api().get('/api/specialties');

      expect(res.status).toBe(200);
      expect(res.body).toEqual([
        {
          id: s1.id,
          name: 'Tiêu hóa',
          shortDescription: 'Khám dạ dày, gan mật.',
          price: 150_000,
          scope: ['Đau thượng vị', 'Gan mật'],
          note: 'Nhịn ăn 6 giờ.',
          doctors: [
            { id: d1.id, fullName: 'Nguyễn Văn An', title: 'BS.', room: 'Phòng 101' },
            { id: d2.id, fullName: 'Trần Thị Bình', title: 'BS.', room: 'Phòng 102' },
          ],
        },
        {
          id: s2.id,
          name: 'Thần kinh',
          shortDescription: 'Khám đau đầu, tiền đình.',
          price: 300_000,
          scope: ['Đau đầu'],
          note: 'Ghi chú thuốc đang dùng.',
          doctors: [],
        },
      ]);
    });

    it('GET /api/specialties/:id/doctors không có date trả 200 đủ bác sĩ công khai và chặn lỗi định dạng / 404', async () => {
      const specialty = await createSpecialty({ name: 'Da liễu', price: 150_000 });
      const { doctor } = await createDoctor({
        specialty,
        fullName: 'Hoàng Minh Đức',
        title: 'BS.',
        avatarUrl: '/images/doctors/bs-hoang-minh-duc.jpg',
        room: 'Phòng 105',
        floor: 'Tầng 1',
        experience: 'Hơn 10 năm kinh nghiệm.',
        scopeText: 'Điều trị viêm da cơ địa.',
        tags: ['Viêm da cơ địa', 'Mề đay'],
      });

      const okRes = await api().get(`/api/specialties/${specialty.id}/doctors`);
      expect(okRes.status).toBe(200);
      expect(okRes.body).toEqual([
        {
          id: doctor.id,
          fullName: 'Hoàng Minh Đức',
          title: 'BS.',
          avatarUrl: '/images/doctors/bs-hoang-minh-duc.jpg',
          room: 'Phòng 105',
          floor: 'Tầng 1',
          experience: 'Hơn 10 năm kinh nghiệm.',
          scopeText: 'Điều trị viêm da cơ địa.',
          tags: ['Viêm da cơ địa', 'Mề đay'],
          price: 150_000,
        },
      ]);

      const badIdRes = await api().get('/api/specialties/abc/doctors');
      expectApiError(badIdRes, 400, 'VALIDATION_ERROR', ['id']);

      const badDateRes = await api().get(
        `/api/specialties/${specialty.id}/doctors?date=2026-02-30`,
      );
      expectApiError(badDateRes, 400, 'VALIDATION_ERROR', ['date']);

      const emptyDateRes = await api().get(`/api/specialties/${specialty.id}/doctors?date=`);
      expectApiError(emptyDateRes, 400, 'VALIDATION_ERROR', ['date']);

      const notFoundRes = await api().get('/api/specialties/999999/doctors');
      expectApiError(notFoundRes, 404, 'NOT_FOUND');
    });

    it('GET /api/specialties/:id/doctors?date= loại bác sĩ kín cả 4 khung nhưng giữ bác sĩ còn khung ALMOST_FULL', async () => {
      freezeTime('2026-12-07T08:00:00+07:00');
      const specialty = await createSpecialty({ name: 'Tim mạch', price: 150_000 });
      const { doctor: fullDoctor } = await createDoctor({
        specialty,
        fullName: 'Nguyễn Hữu Tùng',
        room: 'Phòng 103',
      });
      const { doctor: almostFullDoctor } = await createDoctor({
        specialty,
        fullName: 'Lê Ngọc Anh',
        room: 'Phòng 104',
      });
      const { patient: filler } = await createPatient();

      const slots = ['07:00', '09:00', '13:00', '15:00'] as const;
      for (const timeSlot of slots) {
        for (let i = 0; i < SLOT_CAPACITY; i += 1) {
          await createAppointment({
            patient: filler,
            doctor: fullDoctor,
            date: '2026-12-08',
            timeSlot,
            status: i % 2 === 0 ? 'PAID' : 'PENDING_PAYMENT',
          });
        }
      }

      for (const timeSlot of ['07:00', '09:00', '13:00'] as const) {
        for (let i = 0; i < SLOT_CAPACITY; i += 1) {
          await createAppointment({
            patient: filler,
            doctor: almostFullDoctor,
            date: '2026-12-08',
            timeSlot,
            status: 'PAID',
          });
        }
      }
      for (let i = 0; i < SLOT_CAPACITY - 1; i += 1) {
        await createAppointment({
          patient: filler,
          doctor: almostFullDoctor,
          date: '2026-12-08',
          timeSlot: '15:00',
          status: 'PENDING_PAYMENT',
        });
      }

      const res = await api().get(`/api/specialties/${specialty.id}/doctors?date=2026-12-08`);
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0]).toMatchObject({
        id: almostFullDoctor.id,
        fullName: 'Lê Ngọc Anh',
        price: 150_000,
      });
    });

    it('GET /api/specialties/:id/doctors?date= hôm nay đã qua hết khung giờ trả về danh sách rỗng', async () => {
      freezeTime('2026-12-07T17:00:00+07:00');
      const specialty = await createSpecialty({ name: 'Nội tổng quát', price: 150_000 });
      await createDoctor({ specialty });

      const res = await api().get(`/api/specialties/${specialty.id}/doctors?date=2026-12-07`);
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('GET /api/specialties/:id/doctors?date= trả 400 DATE_NOT_ALLOWED cho cuối tuần, quá khứ và quá 30 ngày', async () => {
      freezeTime('2026-12-07T08:00:00+07:00');
      const specialty = await createSpecialty({ name: 'Tai mũi họng', price: 150_000 });
      await createDoctor({ specialty });

      for (const disallowedDate of ['2026-12-12', '2026-12-06', '2027-01-07']) {
        const res = await api().get(
          `/api/specialties/${specialty.id}/doctors?date=${disallowedDate}`,
        );
        expectApiError(res, 400, 'DATE_NOT_ALLOWED');
      }
    });

    it('GET /api/specialties/:id/doctors?date= không tính phiếu CANCELLED vào giữ chỗ', async () => {
      freezeTime('2026-12-07T08:00:00+07:00');
      const specialty = await createSpecialty({ name: 'Cơ xương khớp', price: 150_000 });
      const { doctor } = await createDoctor({
        specialty,
        fullName: 'Phạm Minh Tuấn',
        room: 'Phòng 106',
      });
      const { patient: filler } = await createPatient();

      for (const timeSlot of ['07:00', '09:00', '13:00'] as const) {
        for (let i = 0; i < SLOT_CAPACITY; i += 1) {
          await createAppointment({
            patient: filler,
            doctor,
            date: '2026-12-08',
            timeSlot,
            status: 'PAID',
          });
        }
      }
      for (let i = 0; i < SLOT_CAPACITY - 1; i += 1) {
        await createAppointment({
          patient: filler,
          doctor,
          date: '2026-12-08',
          timeSlot: '15:00',
          status: 'PAID',
        });
      }
      for (let i = 0; i < 2; i += 1) {
        await createAppointment({
          patient: filler,
          doctor,
          date: '2026-12-08',
          timeSlot: '15:00',
          status: 'CANCELLED',
        });
      }

      const res = await api().get(`/api/specialties/${specialty.id}/doctors?date=2026-12-08`);
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].id).toBe(doctor.id);
    });
  });

  describe('GET /api/doctors/:doctorId/slots', () => {
    it('chặn 401 khi chưa đăng nhập và kiểm tra lỗi ngày khám / bác sĩ không tồn tại', async () => {
      freezeTime('2026-12-07T10:00:00+07:00');
      const { user: patientUser } = await createPatient();
      const { doctor } = await createDoctor();

      const unauthRes = await api().get(`/api/doctors/${doctor.id}/slots?date=2026-12-08`);
      expectApiError(unauthRes, 401, 'UNAUTHENTICATED');

      const invalidDateRes = await apiAs(patientUser).get(
        `/api/doctors/${doctor.id}/slots?date=2026-02-30`,
      );
      expectApiError(invalidDateRes, 400, 'VALIDATION_ERROR', ['date']);

      const weekendRes = await apiAs(patientUser).get(
        `/api/doctors/${doctor.id}/slots?date=2026-12-12`,
      );
      expectApiError(weekendRes, 400, 'DATE_NOT_ALLOWED');

      const pastRes = await apiAs(patientUser).get(
        `/api/doctors/${doctor.id}/slots?date=2026-12-06`,
      );
      expectApiError(pastRes, 400, 'DATE_NOT_ALLOWED');

      const beyondWindowRes = await apiAs(patientUser).get(
        `/api/doctors/${doctor.id}/slots?date=2027-01-07`,
      );
      expectApiError(beyondWindowRes, 400, 'DATE_NOT_ALLOWED');

      const missingDoctorRes = await apiAs(patientUser).get(
        '/api/doctors/999999/slots?date=2026-12-08',
      );
      expectApiError(missingDoctorRes, 404, 'NOT_FOUND');
    });

    it('trả đủ 4 trạng thái PASSED, AVAILABLE, ALMOST_FULL, FULL và không đếm phiếu CANCELLED', async () => {
      freezeTime('2026-12-07T10:00:00+07:00');
      const { user: viewerUser } = await createPatient();
      const { patient: filler } = await createPatient();
      const { doctor } = await createDoctor();

      // Phiếu CANCELLED không giữ chỗ
      await createAppointment({
        patient: filler,
        doctor,
        date: '2026-12-07',
        timeSlot: '09:00',
        status: 'CANCELLED',
        paid: true,
      });

      // 13:00 còn đúng 2 chỗ (<= ALMOST_FULL_THRESHOLD)
      const almostFullCount = SLOT_CAPACITY - (ALMOST_FULL_THRESHOLD - 1);
      for (let i = 0; i < almostFullCount; i += 1) {
        await createAppointment({
          patient: filler,
          doctor,
          date: '2026-12-07',
          timeSlot: '13:00',
          status: i % 2 === 0 ? 'PAID' : 'PENDING_PAYMENT',
        });
      }

      // 15:00 đủ 15/15 chỗ
      for (let i = 0; i < SLOT_CAPACITY; i += 1) {
        await createAppointment({
          patient: filler,
          doctor,
          date: '2026-12-07',
          timeSlot: '15:00',
          status: i % 2 === 0 ? 'PAID' : 'PENDING_PAYMENT',
        });
      }

      const res = await apiAs(viewerUser).get(`/api/doctors/${doctor.id}/slots?date=2026-12-07`);

      expect(res.status).toBe(200);
      expect(res.body).toEqual([
        {
          timeSlot: '07:00',
          booked: 0,
          capacity: SLOT_CAPACITY,
          remaining: SLOT_CAPACITY,
          state: 'PASSED',
        },
        {
          timeSlot: '09:00',
          booked: 0,
          capacity: SLOT_CAPACITY,
          remaining: SLOT_CAPACITY,
          state: 'AVAILABLE',
        },
        {
          timeSlot: '13:00',
          booked: almostFullCount,
          capacity: SLOT_CAPACITY,
          remaining: ALMOST_FULL_THRESHOLD - 1,
          state: 'ALMOST_FULL',
        },
        {
          timeSlot: '15:00',
          booked: SLOT_CAPACITY,
          capacity: SLOT_CAPACITY,
          remaining: 0,
          state: 'FULL',
        },
      ]);
    });
  });

  describe('POST /api/appointments', () => {
    it('kiểm tra phân quyền 401/403 (DOCTOR, PROFILE_REQUIRED) và lỗi đầu vào/khung giờ', async () => {
      freezeTime('2026-12-07T10:00:00+07:00');
      const { user: doctorUser, doctor } = await createDoctor();
      const { user: noProfileUser } = await createUserWithoutProfile();
      const { user: patientUser } = await createPatient();

      const validPayload = {
        doctorId: doctor.id,
        date: '2026-12-08',
        timeSlot: '09:00',
        hasInsurance: true,
      };

      expectApiError(
        await api().post('/api/appointments').send(validPayload),
        401,
        'UNAUTHENTICATED',
      );
      expectApiError(
        await apiAs(doctorUser).post('/api/appointments').send(validPayload),
        403,
        'FORBIDDEN',
      );
      expectApiError(
        await apiAs(noProfileUser).post('/api/appointments').send(validPayload),
        403,
        'PROFILE_REQUIRED',
      );

      expectApiError(
        await apiAs(patientUser)
          .post('/api/appointments')
          .send({ ...validPayload, timeSlot: '08:00' }),
        400,
        'VALIDATION_ERROR',
        ['timeSlot'],
      );
      expectApiError(
        await apiAs(patientUser)
          .post('/api/appointments')
          .send({ ...validPayload, date: '2026-12-12' }),
        400,
        'DATE_NOT_ALLOWED',
      );
      expectApiError(
        await apiAs(patientUser)
          .post('/api/appointments')
          .send({ ...validPayload, date: '2026-12-07', timeSlot: '07:00' }),
        400,
        'SLOT_PASSED',
      );
      expectApiError(
        await apiAs(patientUser)
          .post('/api/appointments')
          .send({ ...validPayload, doctorId: 999999 }),
        404,
        'NOT_FOUND',
      );
    });

    it('lưu lý do thăm khám đã cắt khoảng trắng, để trống thì ghi null, quá 500 ký tự thì báo lỗi', async () => {
      freezeTime('2026-12-07T08:00:00+07:00');
      const { doctor } = await createDoctor();
      const { user: patientUser } = await createPatient();
      // Mỗi người chỉ được một phiếu chờ thanh toán nên lần đặt thứ hai dùng người khác.
      const { user: otherUser } = await createPatient();
      const book = (timeSlot: string, reason?: string, user = patientUser) =>
        apiAs(user)
          .post('/api/appointments')
          .send({ doctorId: doctor.id, date: '2026-12-08', timeSlot, hasInsurance: false, reason });

      expectApiError(await book('07:00', 'a'.repeat(501)), 400, 'VALIDATION_ERROR', ['reason']);

      const withReason = await book('07:00', '  Đau bụng hai ngày nay  ');
      expect(withReason.status).toBe(201);
      await expect(
        prisma.appointment.findUniqueOrThrow({ where: { id: withReason.body.id } }),
      ).resolves.toMatchObject({ reason: 'Đau bụng hai ngày nay' });

      const blank = await book('09:00', '   ', otherUser);
      expect(blank.status).toBe(201);
      await expect(
        prisma.appointment.findUniqueOrThrow({ where: { id: blank.body.id } }),
      ).resolves.toMatchObject({ reason: null });
    });

    it('tạo phiếu thành công 201 với giá từ Specialty và chặn TOO_MANY_PENDING / DUPLICATE_BOOKING / SLOT_FULL', async () => {
      freezeTime('2026-12-07T08:00:00+07:00');
      const specialty = await createSpecialty({ name: 'Thần kinh', price: 300_000 });
      const { doctor } = await createDoctor({
        specialty,
        fullName: 'Trịnh Minh Khôi',
        title: 'ThS. BS.',
        room: 'Phòng 205',
        floor: 'Tầng 2',
      });
      const { doctor: otherDoctor } = await createDoctor({ specialty });
      const { user: patientUser } = await createPatient({
        fullName: 'Nguyễn Thị Hoa',
        patientCode: 'BN000001',
        allergyStatus: 'HAS',
        allergyNote: 'Dị ứng hải sản',
      });
      const { patient: filler } = await createPatient();

      // 1. Tạo thành công 201
      const createRes = await apiAs(patientUser).post('/api/appointments').send({
        doctorId: doctor.id,
        date: '2026-12-08',
        timeSlot: '09:00',
        hasInsurance: true,
      });

      expect(createRes.status).toBe(201);
      expect(createRes.body).toEqual({
        id: expect.any(Number),
        status: 'PENDING_PAYMENT',
        visitStatus: null,
        ticketNumber: null,
        date: '2026-12-08',
        timeSlot: '09:00',
        specialty: { id: specialty.id, name: 'Thần kinh' },
        doctor: {
          id: doctor.id,
          fullName: 'Trịnh Minh Khôi',
          title: 'ThS. BS.',
          room: 'Phòng 205',
          floor: 'Tầng 2',
        },
        hasInsurance: true,
        price: 300_000,
        patient: {
          fullName: 'Nguyễn Thị Hoa',
          patientCode: 'BN000001',
          email: patientUser.email,
          allergyStatus: 'HAS',
          allergyNote: 'Dị ứng hải sản',
        },
        clinic: {
          name: CLINIC_INFO.name,
          address: CLINIC_INFO.address,
        },
        payment: null,
        invoiceNumber: null,
        hasResult: false,
        createdAt: expect.any(String),
      });

      // 2. Đã có 1 phiếu PENDING_PAYMENT -> TOO_MANY_PENDING dù đặt ngày khác
      const tooManyRes = await apiAs(patientUser).post('/api/appointments').send({
        doctorId: doctor.id,
        date: '2026-12-09',
        timeSlot: '13:00',
        hasInsurance: false,
      });
      expectApiError(tooManyRes, 409, 'TOO_MANY_PENDING');

      // 3. Bệnh nhân khác đã có phiếu PAID cùng ngày + khung giờ -> DUPLICATE_BOOKING (kể cả khác bác sĩ)
      const { user: secondUser, patient: secondPatient } = await createPatient();
      await createAppointment({
        patient: secondPatient,
        doctor,
        date: '2026-12-10',
        timeSlot: '07:00',
        status: 'PAID',
      });
      const dupRes = await apiAs(secondUser).post('/api/appointments').send({
        doctorId: otherDoctor.id,
        date: '2026-12-10',
        timeSlot: '07:00',
        hasInsurance: false,
      });
      expectApiError(dupRes, 409, 'DUPLICATE_BOOKING');

      // 4. 14 active + 1 CANCELLED vẫn đặt được; thêm người thành 15 active thì người tiếp theo bị SLOT_FULL
      for (let i = 0; i < SLOT_CAPACITY - 1; i += 1) {
        await createAppointment({
          patient: filler,
          doctor: otherDoctor,
          date: '2026-12-11',
          timeSlot: '15:00',
          status: i % 2 === 0 ? 'PAID' : 'PENDING_PAYMENT',
        });
      }
      await createAppointment({
        patient: filler,
        doctor: otherDoctor,
        date: '2026-12-11',
        timeSlot: '15:00',
        status: 'CANCELLED',
      });

      const { user: user15 } = await createPatient();
      const slot15Res = await apiAs(user15).post('/api/appointments').send({
        doctorId: otherDoctor.id,
        date: '2026-12-11',
        timeSlot: '15:00',
        hasInsurance: false,
      });
      expect(slot15Res.status).toBe(201);
      expect(slot15Res.body.hasInsurance).toBe(false);

      const { user: user16 } = await createPatient();
      const slotFullRes = await apiAs(user16).post('/api/appointments').send({
        doctorId: otherDoctor.id,
        date: '2026-12-11',
        timeSlot: '15:00',
        hasInsurance: true,
      });
      expectApiError(slotFullRes, 409, 'SLOT_FULL');
    });
  });

  describe('SE-41 — giá khám theo chuyên khoa và chốt giá lịch sử', () => {
    it('chốt giá 150000/300000 từ Specialty, bỏ qua price giả mạo từ client và giữ snapshot khi đổi giá', async () => {
      freezeTime('2026-12-07T08:00:00+07:00');
      const standardSpecialty = await createSpecialty({ name: 'Tai mũi họng', price: 150_000 });
      const neuroSpecialty = await createSpecialty({ name: 'Thần kinh', price: 300_000 });
      const { doctor: neuroDoctor } = await createDoctor({ specialty: neuroSpecialty });
      const { user: firstUser } = await createPatient();
      const { user: secondUser } = await createPatient();

      const specialtiesRes = await api().get('/api/specialties');
      expect(specialtiesRes.status).toBe(200);
      expect(specialtiesRes.body).toEqual([
        expect.objectContaining({ id: standardSpecialty.id, price: 150_000 }),
        expect.objectContaining({ id: neuroSpecialty.id, price: 300_000 }),
      ]);

      const doctorsRes = await api().get(`/api/specialties/${neuroSpecialty.id}/doctors`);
      expect(doctorsRes.status).toBe(200);
      expect(doctorsRes.body).toEqual([
        expect.objectContaining({ id: neuroDoctor.id, price: 300_000 }),
      ]);

      expectApiError(await api().get('/api/specialties/0/doctors'), 400, 'VALIDATION_ERROR', [
        'id',
      ]);
      expectApiError(await api().get('/api/specialties/999999/doctors'), 404, 'NOT_FOUND');

      // Client gửi kèm price: 1000 phải bị bỏ qua, server chốt đúng 300_000 từ Specialty
      const bookedRes = await apiAs(firstUser).post('/api/appointments').send({
        doctorId: neuroDoctor.id,
        date: '2026-12-08',
        timeSlot: '09:00',
        hasInsurance: false,
        price: 1_000,
      });
      expect(bookedRes.status).toBe(201);
      expect(bookedRes.body.price).toBe(300_000);

      // Cập nhật giá chuyên khoa về sau -> danh sách & phiếu mới dùng giá mới, phiếu cũ giữ nguyên 300_000
      await prisma.specialty.update({
        where: { id: neuroSpecialty.id },
        data: { price: 450_000 },
      });

      const updatedDoctorsRes = await api().get(`/api/specialties/${neuroSpecialty.id}/doctors`);
      expect(updatedDoctorsRes.status).toBe(200);
      expect(updatedDoctorsRes.body[0].price).toBe(450_000);

      const newBookingRes = await apiAs(secondUser).post('/api/appointments').send({
        doctorId: neuroDoctor.id,
        date: '2026-12-08',
        timeSlot: '13:00',
        hasInsurance: true,
      });
      expect(newBookingRes.status).toBe(201);
      expect(newBookingRes.body.price).toBe(450_000);

      const storedFirst = await prisma.appointment.findUniqueOrThrow({
        where: { id: bookedRes.body.id as number },
        select: { price: true },
      });
      expect(storedFirst.price).toBe(300_000);
    });
  });

  describe('SE-39 — xác nhận bảo hiểm y tế (hasInsurance)', () => {
    it('trả 400 VALIDATION_ERROR khi thiếu hoặc sai kiểu hasInsurance', async () => {
      freezeTime('2026-12-07T08:00:00+07:00');
      const { doctor } = await createDoctor();
      const { user } = await createPatient();

      const missingRes = await apiAs(user).post('/api/appointments').send({
        doctorId: doctor.id,
        date: '2026-12-08',
        timeSlot: '09:00',
      });
      expectApiError(missingRes, 400, 'VALIDATION_ERROR', ['hasInsurance']);

      for (const badValue of ['true', 'false', 1, null]) {
        const badTypeRes = await apiAs(user).post('/api/appointments').send({
          doctorId: doctor.id,
          date: '2026-12-08',
          timeSlot: '09:00',
          hasInsurance: badValue,
        });
        expectApiError(badTypeRes, 400, 'VALIDATION_ERROR', ['hasInsurance']);
      }
    });

    it('lưu đúng hasInsurance (true/false), không đổi giá, và trả lại ở P9 (SE-45) cùng D3 (SE-51)', async () => {
      freezeTime('2026-12-07T08:00:00+07:00');
      const specialty = await createSpecialty({ name: 'Tiêu hóa', price: 150_000 });
      const { user: doctorUser, doctor } = await createDoctor({ specialty });
      const { user: userWithIns } = await createPatient();
      const { user: userWithoutIns } = await createPatient();

      const withInsRes = await apiAs(userWithIns).post('/api/appointments').send({
        doctorId: doctor.id,
        date: '2026-12-08',
        timeSlot: '09:00',
        hasInsurance: true,
        insuranceNumber: 'DN4790123456789',
      });
      expect(withInsRes.status).toBe(201);
      expect(withInsRes.body.hasInsurance).toBe(true);
      expect(withInsRes.body.price).toBe(150_000);
      expect('insuranceNumber' in withInsRes.body).toBe(false);

      const withoutInsRes = await apiAs(userWithoutIns).post('/api/appointments').send({
        doctorId: doctor.id,
        date: '2026-12-08',
        timeSlot: '13:00',
        hasInsurance: false,
      });
      expect(withoutInsRes.status).toBe(201);
      expect(withoutInsRes.body.hasInsurance).toBe(false);
      expect(withoutInsRes.body.price).toBe(150_000);

      // Kiểm tra trả lại ở P9 (GET /api/appointments/:id)
      const ticketRes = await apiAs(userWithIns).get(`/api/appointments/${withInsRes.body.id}`);
      expect(ticketRes.status).toBe(200);
      expect(ticketRes.body.hasInsurance).toBe(true);

      // Chuyển sang PAID để kiểm tra trả lại ở D3 (GET /api/doctor/appointments & /:id)
      await prisma.appointment.update({
        where: { id: withInsRes.body.id as number },
        data: { status: 'PAID', visitStatus: 'WAITING', ticketNumber: 1 },
      });

      const doctorListRes = await apiAs(doctorUser).get('/api/doctor/appointments?date=2026-12-08');
      expect(doctorListRes.status).toBe(200);
      const slot0900 = doctorListRes.body.slots.find(
        (s: { timeSlot: string }) => s.timeSlot === '09:00',
      );
      expect(slot0900.appointments[0].hasInsurance).toBe(true);

      const doctorDetailRes = await apiAs(doctorUser).get(
        `/api/doctor/appointments/${withInsRes.body.id}`,
      );
      expect(doctorDetailRes.status).toBe(200);
      expect(doctorDetailRes.body.hasInsurance).toBe(true);
    });
  });
});
