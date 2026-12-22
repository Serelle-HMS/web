import { describe, expect, it, vi } from 'vitest';
import { createDoctor, createPatient } from '../test/factories.js';
import { freezeTime } from '../test/time.js';
import { auditTarget, writeAudit } from './audit.js';
import { prisma } from './prisma.js';

const rows = () => prisma.auditLog.findMany({ orderBy: { id: 'asc' } });
const RECORD = 'Hồ sơ bệnh nhân BN000001';

describe('server/src/lib/audit.ts · writeAudit', () => {
  it('ghi đúng một dòng gồm người làm, hành động, đối tượng và thời điểm', async () => {
    freezeTime('2026-12-07T08:30:00+07:00');
    const { user } = await createPatient();

    await writeAudit(user.id, 'LOGIN', 'Tài khoản a@serelle.test');

    expect(await rows()).toEqual([
      {
        id: expect.any(Number),
        actorUserId: user.id,
        action: 'LOGIN',
        targetLabel: 'Tài khoản a@serelle.test',
        createdAt: new Date('2026-12-07T08:30:00+07:00'),
      },
    ]);
  });

  it('mở hồ sơ bệnh nhân: tối đa một dòng trong 10 phút cho mỗi bác sĩ và bệnh nhân', async () => {
    const { user } = await createDoctor();
    freezeTime('2026-12-07T08:00:00+07:00');
    await writeAudit(user.id, 'OPEN_PATIENT_RECORD', RECORD);

    freezeTime('2026-12-07T08:09:59+07:00');
    await writeAudit(user.id, 'OPEN_PATIENT_RECORD', RECORD);
    expect(await rows()).toHaveLength(1);

    freezeTime('2026-12-07T08:10:01+07:00');
    await writeAudit(user.id, 'OPEN_PATIENT_RECORD', RECORD);
    expect(await rows()).toHaveLength(2);
  });

  it('bác sĩ khác hoặc bệnh nhân khác thì ghi dòng riêng', async () => {
    const { user: first } = await createDoctor();
    const { user: second } = await createDoctor();

    await writeAudit(first.id, 'OPEN_PATIENT_RECORD', RECORD);
    await writeAudit(second.id, 'OPEN_PATIENT_RECORD', RECORD);
    await writeAudit(first.id, 'OPEN_PATIENT_RECORD', 'Hồ sơ bệnh nhân BN000002');

    expect(await rows()).toHaveLength(3);
  });

  it('hai lần mở hồ sơ cùng lúc chỉ ghi một dòng', async () => {
    const { user } = await createDoctor();

    await Promise.all([
      writeAudit(user.id, 'OPEN_PATIENT_RECORD', RECORD),
      writeAudit(user.id, 'OPEN_PATIENT_RECORD', RECORD),
      writeAudit(user.id, 'OPEN_PATIENT_RECORD', RECORD),
    ]);

    expect(await rows()).toHaveLength(1);
  });

  it('lỗi khi ghi không ném ra ngoài', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(writeAudit(999_999, 'LOGIN', 'Tài khoản x')).resolves.toBeUndefined();

    expect(error).toHaveBeenCalled();
    error.mockRestore();
  });
});

describe('server/src/lib/audit.ts · auditTarget', () => {
  it('lượt khám ghi bằng mã phiếu theo năm tạo (giờ Việt Nam) và mã người bệnh', () => {
    const createdAt = new Date('2026-12-31T18:00:00Z'); // 01/01/2027 01:00 giờ Việt Nam

    expect(auditTarget.visit({ id: 42, createdAt }, 'BN000001')).toBe(
      'Lượt khám LK-2027-000042 · BN000001',
    );
  });

  it('tài khoản và hồ sơ bệnh nhân đúng mẫu mục 5.45', () => {
    expect(auditTarget.account('a@serelle.test')).toBe('Tài khoản a@serelle.test');
    expect(auditTarget.patientRecord('BN000001')).toBe(RECORD);
  });
});
