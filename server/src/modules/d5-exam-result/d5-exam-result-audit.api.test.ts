import { beforeEach, describe, expect, it } from 'vitest';
import type { User, VisitStatus } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import { apiAs } from '../../test/api.js';
import { createAppointment, createDoctor, createPatient } from '../../test/factories.js';
import { freezeTime } from '../../test/time.js';

const BODY = { resultText: 'Viêm dạ dày nhẹ', labResults: 'HP dương tính', prescription: [] };

let doctorUser: User;
let url: string;
let target: string;

async function arrange(visitStatus: VisitStatus) {
  const { patient } = await createPatient({ patientCode: 'BN000777' });
  const created = await createDoctor();
  doctorUser = created.user;
  const appointment = await createAppointment({
    patient,
    doctor: created.doctor,
    date: '2026-12-07',
    status: 'PAID',
    visitStatus,
  });
  url = `/api/doctor/appointments/${appointment.id}/exam-result`;
  target = `Lượt khám LK-2026-${String(appointment.id).padStart(6, '0')} · BN000777`;
}

const save = (user: User = doctorUser) => apiAs(user).put(url).send(BODY);

const audit = async () =>
  (await prisma.auditLog.findMany({ orderBy: { id: 'asc' } })).map(
    ({ actorUserId, action, targetLabel }) => ({ actorUserId, action, targetLabel }),
  );

const row = (action: string) => ({ actorUserId: doctorUser.id, action, targetLabel: target });

beforeEach(() => freezeTime('2026-12-07T10:00:00+07:00'));

describe('d5-exam-result · nhật ký hồ sơ (mục 5.45)', () => {
  it('lưu lần đầu ghi Tạo hồ sơ và Hoàn tất, lần sau chỉ ghi Sửa hồ sơ', async () => {
    await arrange('IN_PROGRESS');

    expect((await save()).status).toBe(200);
    expect(await audit()).toEqual([row('CREATE_RECORD'), row('COMPLETE_RECORD')]);

    expect((await save()).status).toBe(200);
    expect(await audit()).toEqual([
      row('CREATE_RECORD'),
      row('COMPLETE_RECORD'),
      row('UPDATE_RECORD'),
    ]);
  });

  it('lượt khám đã Hoàn tất từ trước thì không ghi thêm Hoàn tất', async () => {
    await arrange('COMPLETED');

    await save();

    expect(await audit()).toEqual([row('CREATE_RECORD')]);
  });

  it('lưu bị từ chối thì không ghi nhật ký', async () => {
    await arrange('IN_PROGRESS');
    const { user: other } = await createDoctor();

    expect((await save(other)).status).toBe(403);
    expect(await audit()).toEqual([]);
  });

  it('nhật ký không chứa nội dung lâm sàng', async () => {
    await arrange('IN_PROGRESS');

    await save();

    const text = JSON.stringify(await audit());
    expect(text).not.toContain(BODY.resultText);
    expect(text).not.toContain(BODY.labResults);
  });
});
