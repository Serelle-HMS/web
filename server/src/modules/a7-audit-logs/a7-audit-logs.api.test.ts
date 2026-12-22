import type { AuditAction } from '@prisma/client';
import { beforeEach, describe, expect, it } from 'vitest';
import { api, apiAs, expectApiError } from '../../test/api.js';
import {
  createDoctor,
  createPatient,
  createSpecialty,
  createUserWithoutProfile,
} from '../../test/factories.js';
import { freezeTime } from '../../test/time.js';
import { prisma } from '../../lib/prisma.js';

const LIST = '/api/admin/audit-logs';
const ACTORS = '/api/admin/audit-logs/actors';
// Thứ Tư: "Hôm nay" là 23/12, "7 ngày qua" là 17–23/12.
const NOW = '2026-12-23T10:00:00+07:00';

const createAdmin = async () => (await createUserWithoutProfile({ role: 'ADMIN' })).user;

function log(
  actorUserId: number,
  action: AuditAction,
  at: string,
  targetLabel = `${action} ${at}`,
) {
  return prisma.auditLog.create({
    data: { actorUserId, action, targetLabel, createdAt: new Date(at) },
  });
}

const targets = (body: { items: { targetLabel: string }[] }) =>
  body.items.map((item) => item.targetLabel);

async function setup() {
  const admin = await createAdmin();
  const specialty = await createSpecialty({ name: 'Tiêu hóa' });
  const { user: doctorUser } = await createDoctor({
    specialty,
    fullName: 'Nguyễn Văn An',
    title: 'ThS. BS.',
  });
  const { user: patientUser } = await createPatient({
    patientCode: 'BN777701',
    fullName: 'Nguyễn Thị Hoa',
    allergyStatus: 'HAS',
    allergyNote: 'Penicillin',
  });
  return { admin, doctorUser, patientUser };
}

beforeEach(() => freezeTime(NOW));

describe('a7-audit-logs · quyền truy cập (mục 5.37)', () => {
  it('khách nhận UNAUTHENTICATED', async () => {
    for (const path of [LIST, ACTORS]) {
      expectApiError(await api().get(path), 401, 'UNAUTHENTICATED');
    }
  });

  it('bệnh nhân và bác sĩ nhận FORBIDDEN', async () => {
    const { doctorUser, patientUser } = await setup();

    for (const account of [doctorUser, patientUser]) {
      for (const path of [LIST, ACTORS]) {
        expectApiError(await apiAs(account).get(path), 403, 'FORBIDDEN');
      }
    }
  });
});

describe('a7-audit-logs · GET /api/admin/audit-logs', () => {
  it('trả đúng các trường, mới nhất ở trên, chú thích theo vai trò, không kèm gì thêm', async () => {
    const { admin, doctorUser, patientUser } = await setup();
    const { user: noProfile } = await createUserWithoutProfile({ email: 'moi@serelle.test' });
    const first = await log(patientUser.id, 'LOGIN', '2026-12-20T14:05:00+07:00', 'Tài khoản a');
    const second = await log(
      doctorUser.id,
      'OPEN_PATIENT_RECORD',
      '2026-12-21T08:21:00+07:00',
      'Hồ sơ bệnh nhân BN777701',
    );
    const third = await log(admin.id, 'LOCK_ACCOUNT', '2026-12-21T08:42:00+07:00', 'Tài khoản b');
    const fourth = await log(noProfile.id, 'LOGIN', '2026-12-22T09:00:00+07:00', 'Tài khoản c');

    const res = await apiAs(admin).get(LIST);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      page: 1,
      pageSize: 10,
      total: 4,
      items: [
        {
          id: fourth.id,
          createdAt: '2026-12-22T02:00:00.000Z',
          actor: {
            userId: noProfile.id,
            name: 'moi@serelle.test',
            role: 'PATIENT',
            subtitle: 'Bệnh nhân',
          },
          action: 'LOGIN',
          targetLabel: 'Tài khoản c',
        },
        {
          id: third.id,
          createdAt: '2026-12-21T01:42:00.000Z',
          actor: {
            userId: admin.id,
            name: 'Quản trị viên',
            role: 'ADMIN',
            subtitle: 'Quản trị hệ thống',
          },
          action: 'LOCK_ACCOUNT',
          targetLabel: 'Tài khoản b',
        },
        {
          id: second.id,
          createdAt: '2026-12-21T01:21:00.000Z',
          actor: {
            userId: doctorUser.id,
            name: 'ThS. BS. Nguyễn Văn An',
            role: 'DOCTOR',
            subtitle: 'Bác sĩ · Tiêu hóa',
          },
          action: 'OPEN_PATIENT_RECORD',
          targetLabel: 'Hồ sơ bệnh nhân BN777701',
        },
        {
          id: first.id,
          createdAt: '2026-12-20T07:05:00.000Z',
          actor: {
            userId: patientUser.id,
            name: 'Nguyễn Thị Hoa',
            role: 'PATIENT',
            subtitle: 'Bệnh nhân · BN777701',
          },
          action: 'LOGIN',
          targetLabel: 'Tài khoản a',
        },
      ],
    });
    expect(res.text).not.toContain('Penicillin');
  });

  it('lọc theo nhóm hành động (mục 5.45)', async () => {
    const admin = await createAdmin();
    const groups: Record<string, AuditAction[]> = {
      ACCOUNT: ['LOGIN', 'LOCK_ACCOUNT', 'UNLOCK_ACCOUNT', 'CREATE_DOCTOR'],
      CATALOG: ['UPDATE_CATALOG'],
      RECORD: ['CREATE_RECORD', 'UPDATE_RECORD', 'COMPLETE_RECORD', 'OPEN_PATIENT_RECORD'],
    };
    for (const action of Object.values(groups).flat()) {
      await log(admin.id, action, '2026-12-22T09:00:00+07:00');
    }

    for (const [group, actions] of Object.entries(groups)) {
      const res = await apiAs(admin).get(`${LIST}?group=${group}`);
      expect(res.body.total, group).toBe(actions.length);
      expect(res.body.items.map((item: { action: string }) => item.action).sort()).toEqual(
        [...actions].sort(),
      );
    }
    expect((await apiAs(admin).get(`${LIST}?group=ALL`)).body.total).toBe(9);
    expect((await apiAs(admin).get(LIST)).body.total).toBe(9);
  });

  it('kỳ tính theo ngày Việt Nam: mặc định 7 ngày qua, Hôm nay, Tùy chọn', async () => {
    const admin = await createAdmin();
    await log(admin.id, 'LOGIN', '2026-12-16T23:59:59+07:00', 'ngày 16');
    await log(admin.id, 'LOGIN', '2026-12-17T00:00:00+07:00', 'đầu ngày 17');
    await log(admin.id, 'LOGIN', '2026-12-22T23:59:59+07:00', 'cuối ngày 22');
    await log(admin.id, 'LOGIN', '2026-12-23T00:00:00+07:00', 'đầu ngày 23');

    const list = async (query: string) => targets((await apiAs(admin).get(`${LIST}${query}`)).body);

    expect(await list('')).toEqual(['đầu ngày 23', 'cuối ngày 22', 'đầu ngày 17']);
    expect(await list('?period=LAST_7_DAYS')).toEqual(await list(''));
    expect(await list('?period=TODAY')).toEqual(['đầu ngày 23']);
    expect(await list('?period=CUSTOM&from=2026-12-16&to=2026-12-17')).toEqual([
      'đầu ngày 17',
      'ngày 16',
    ]);
    expect(await list('?period=CUSTOM&from=2026-12-22&to=2026-12-22')).toEqual(['cuối ngày 22']);
  });

  it('kết hợp đúng ba bộ lọc nhóm, kỳ và người thực hiện', async () => {
    const { admin, doctorUser } = await setup();
    await log(doctorUser.id, 'CREATE_RECORD', '2026-12-21T09:00:00+07:00', 'khớp');
    await log(doctorUser.id, 'LOGIN', '2026-12-21T09:00:00+07:00', 'sai nhóm');
    await log(doctorUser.id, 'UPDATE_RECORD', '2026-12-18T09:00:00+07:00', 'sai kỳ');
    await log(admin.id, 'COMPLETE_RECORD', '2026-12-21T09:00:00+07:00', 'sai người');

    const res = await apiAs(admin).get(
      `${LIST}?group=RECORD&period=CUSTOM&from=2026-12-20&to=2026-12-22&actorUserId=${doctorUser.id}`,
    );

    expect(res.body.total).toBe(1);
    expect(targets(res.body)).toEqual(['khớp']);
  });

  it('10 dòng mỗi trang, cùng thời điểm thì dòng ghi sau đứng trên', async () => {
    const admin = await createAdmin();
    for (let n = 1; n <= 12; n += 1) {
      await log(admin.id, 'LOGIN', '2026-12-22T09:00:00+07:00', `dòng ${n}`);
    }

    const first = await apiAs(admin).get(LIST);
    const second = await apiAs(admin).get(`${LIST}?page=2`);
    const beyond = await apiAs(admin).get(`${LIST}?page=3`);

    expect(first.body).toMatchObject({ page: 1, pageSize: 10, total: 12 });
    expect(targets(first.body)).toEqual([12, 11, 10, 9, 8, 7, 6, 5, 4, 3].map((n) => `dòng ${n}`));
    expect(second.body).toMatchObject({ page: 2, pageSize: 10, total: 12 });
    expect(targets(second.body)).toEqual(['dòng 2', 'dòng 1']);
    expect(beyond.body).toMatchObject({ page: 3, total: 12, items: [] });
  });

  it('không có dòng nào thì trả danh sách rỗng', async () => {
    const admin = await createAdmin();

    const res = await apiAs(admin).get(`${LIST}?actorUserId=999999`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ items: [], page: 1, pageSize: 10, total: 0 });
  });

  it.each([
    ['group=KHAC', 'group'],
    ['period=WEEK', 'period'],
    ['actorUserId=abc', 'actorUserId'],
    ['actorUserId=99999999999', 'actorUserId'],
    ['page=0', 'page'],
    ['period=CUSTOM&to=2026-12-20', 'from'],
    ['period=CUSTOM&from=2026-12-20', 'to'],
    ['period=CUSTOM&from=2026-02-30&to=2026-12-20', 'from'],
    ['period=CUSTOM&from=2026-12-20&to=2026-12-19', 'to'],
    ['period=CUSTOM&from=2025-01-01&to=2026-12-20', 'to'],
  ])('%s → VALIDATION_ERROR ở trường %s', async (query, field) => {
    const admin = await createAdmin();

    const res = await apiAs(admin).get(`${LIST}?${query}`);

    expectApiError(res, 400, 'VALIDATION_ERROR', [field]);
  });
});

describe('a7-audit-logs · GET /api/admin/audit-logs/actors', () => {
  it('gồm quản trị viên và mọi bác sĩ (kể cả đã khóa), không có bệnh nhân', async () => {
    const { admin, doctorUser } = await setup();
    const { user: locked } = await createDoctor({ fullName: 'Đỗ Thị Cúc', title: 'BS.' });
    await prisma.user.update({ where: { id: locked.id }, data: { isActive: false } });
    const { user: another } = await createDoctor({ fullName: 'Bùi Văn Bách', title: 'BS. CKI.' });

    const res = await apiAs(admin).get(ACTORS);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([
      { userId: admin.id, name: 'Quản trị viên', role: 'ADMIN' },
      { userId: another.id, name: 'BS. CKI. Bùi Văn Bách', role: 'DOCTOR' },
      { userId: locked.id, name: 'BS. Đỗ Thị Cúc', role: 'DOCTOR' },
      { userId: doctorUser.id, name: 'ThS. BS. Nguyễn Văn An', role: 'DOCTOR' },
    ]);
  });
});
