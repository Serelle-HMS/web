import { describe, expect, it } from 'vitest';
import { api, apiAs, expectApiError } from '../../test/api.js';
import { createDoctor, createPatient, createUserWithoutProfile } from '../../test/factories.js';
import { freezeTime } from '../../test/time.js';

const validPayload = {
  fullName: 'Nguyễn Thị Lan',
  dateOfBirth: '1998-04-15',
  gender: 'FEMALE' as const,
  phone: '0912345678',
  provinceCode: '79',
  ward: 'Phường Linh Xuân',
  street: '123 Đường số 6',
  allergyStatus: 'HAS' as const,
  allergyNote: 'Dị ứng Penicillin',
};

describe('p2-profile — hồ sơ bệnh nhân và danh sách 34 tỉnh/thành', () => {
  it('GET /api/locations/provinces công khai trả đủ 34 tỉnh/thành mới', async () => {
    const res = await api().get('/api/locations/provinces');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(34);
    expect(res.body).toContainEqual({ code: '01', name: 'Thành phố Hà Nội' });
    expect(res.body).toContainEqual({ code: '79', name: 'Thành phố Hồ Chí Minh' });
  });

  describe('GET /api/me/profile', () => {
    it('chặn 401 khi chưa đăng nhập và 403 khi tài khoản là DOCTOR', async () => {
      const { user: doctorUser } = await createDoctor();

      expectApiError(await api().get('/api/me/profile'), 401, 'UNAUTHENTICATED');
      expectApiError(await apiAs(doctorUser).get('/api/me/profile'), 403, 'FORBIDDEN');
    });

    it('trả 200 { profile: null } khi bệnh nhân chưa tạo hồ sơ', async () => {
      const { user } = await createUserWithoutProfile();

      const res = await apiAs(user).get('/api/me/profile');

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ profile: null });
    });

    it('trả 200 { profile } đủ 12 trường kèm provinceName cho bệnh nhân đã có hồ sơ', async () => {
      const { user, patient } = await createPatient({
        fullName: 'Trần Văn Bình',
        dateOfBirth: '1992-11-20',
        gender: 'MALE',
        phone: '0987654321',
        provinceCode: '79',
        ward: 'Phường Tăng Nhơn Phú',
        street: '45 Lê Văn Việt',
        allergyStatus: 'NONE',
        allergyNote: null,
      });

      const res = await apiAs(user).get('/api/me/profile');

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        profile: {
          patientCode: patient.patientCode,
          email: user.email,
          fullName: 'Trần Văn Bình',
          dateOfBirth: '1992-11-20',
          gender: 'MALE',
          phone: '0987654321',
          provinceCode: '79',
          provinceName: 'Thành phố Hồ Chí Minh',
          ward: 'Phường Tăng Nhơn Phú',
          street: '45 Lê Văn Việt',
          allergyStatus: 'NONE',
          allergyNote: null,
        },
      });
    });
  });

  describe('PUT /api/me/profile', () => {
    it('chặn 401 khi chưa đăng nhập và 403 khi tài khoản là DOCTOR', async () => {
      const { user: doctorUser } = await createDoctor();

      expectApiError(await api().put('/api/me/profile').send(validPayload), 401, 'UNAUTHENTICATED');
      expectApiError(
        await apiAs(doctorUser).put('/api/me/profile').send(validPayload),
        403,
        'FORBIDDEN',
      );
    });

    it('trả 400 VALIDATION_ERROR kèm fields khi sai SĐT, ngày sinh tương lai, mã tỉnh hoặc thiếu dị ứng', async () => {
      freezeTime('2026-12-07T08:00:00+07:00');
      const { user } = await createUserWithoutProfile();

      expectApiError(
        await apiAs(user)
          .put('/api/me/profile')
          .send({ ...validPayload, phone: '09123' }),
        400,
        'VALIDATION_ERROR',
        ['phone'],
      );
      expectApiError(
        await apiAs(user)
          .put('/api/me/profile')
          .send({ ...validPayload, dateOfBirth: '2026-12-08' }),
        400,
        'VALIDATION_ERROR',
        ['dateOfBirth'],
      );
      expectApiError(
        await apiAs(user)
          .put('/api/me/profile')
          .send({ ...validPayload, provinceCode: '99' }),
        400,
        'VALIDATION_ERROR',
        ['provinceCode'],
      );
      expectApiError(
        await apiAs(user)
          .put('/api/me/profile')
          .send({ ...validPayload, allergyStatus: 'HAS', allergyNote: '   ' }),
        400,
        'VALIDATION_ERROR',
        ['allergyNote'],
      );
    });

    it('tạo mới hồ sơ sinh mã BNxxxxxx, đồng bộ /api/auth/me và cập nhật giữ nguyên patientCode', async () => {
      freezeTime('2026-12-07T08:00:00+07:00');
      const { user } = await createUserWithoutProfile();

      const createRes = await apiAs(user).put('/api/me/profile').send(validPayload);
      expect(createRes.status).toBe(200);
      const createdCode = createRes.body.profile.patientCode as string;
      expect(createdCode).toMatch(/^BN\d{6}$/);
      expect(createRes.body).toEqual({
        profile: {
          patientCode: createdCode,
          email: user.email,
          fullName: 'Nguyễn Thị Lan',
          dateOfBirth: '1998-04-15',
          gender: 'FEMALE',
          phone: '0912345678',
          provinceCode: '79',
          provinceName: 'Thành phố Hồ Chí Minh',
          ward: 'Phường Linh Xuân',
          street: '123 Đường số 6',
          allergyStatus: 'HAS',
          allergyNote: 'Dị ứng Penicillin',
        },
      });

      const meRes = await apiAs(user).get('/api/auth/me');
      expect(meRes.status).toBe(200);
      expect(meRes.body.user.hasProfile).toBe(true);
      expect(meRes.body.user.fullName).toBe('Nguyễn Thị Lan');

      // Cập nhật sang không dị ứng: giữ nguyên patientCode và xóa allergyNote về null
      const updateRes = await apiAs(user)
        .put('/api/me/profile')
        .send({
          ...validPayload,
          fullName: 'Nguyễn Thị Lan Anh',
          provinceCode: '01',
          ward: 'Phường Hoàn Kiếm',
          street: '12 Hàng Đào',
          allergyStatus: 'NONE',
          allergyNote: 'Không còn dùng',
        });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body).toEqual({
        profile: {
          patientCode: createdCode,
          email: user.email,
          fullName: 'Nguyễn Thị Lan Anh',
          dateOfBirth: '1998-04-15',
          gender: 'FEMALE',
          phone: '0912345678',
          provinceCode: '01',
          provinceName: 'Thành phố Hà Nội',
          ward: 'Phường Hoàn Kiếm',
          street: '12 Hàng Đào',
          allergyStatus: 'NONE',
          allergyNote: null,
        },
      });
    });
  });
});
