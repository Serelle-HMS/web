import { beforeEach, describe, expect, it } from 'vitest';
import { SLOT_CAPACITY } from '../../config/rules.js';
import {
  sendTomorrowAppointmentReminders,
  sendTomorrowFollowUpReminders,
} from '../../jobs/reminderJob.js';
import { appointmentCode } from '../../lib/codes.js';
import { prisma } from '../../lib/prisma.js';
import { fromDbDate, isWeekday } from '../../lib/time.js';
import { api } from '../../test/api.js';
import {
  createAppointment,
  createDoctor,
  createPatient,
  createSpecialty,
  createUserWithoutProfile,
} from '../../test/factories.js';
import { outbox } from '../../test/mail.js';
import { freezeTime } from '../../test/time.js';
import { DEMO_CONFIG, DEMO_EMAIL_DOMAIN, type DemoConfig } from './generate.js';
import { seedDemoData } from './write.js';

// Thứ Tư 23/12/2026, 10:00 giờ Việt Nam.
const NOW = '2026-12-23T10:00:00+07:00';
const CONFIG: DemoConfig = {
  ...DEMO_CONFIG,
  startDate: '2026-11-02',
  accountCount: 60,
  withoutProfileCount: 2,
  lockedCount: 1,
  weeklyAppointments: 40,
  auditDays: 14,
};

const demoUsers = { email: { endsWith: DEMO_EMAIL_DOMAIN } };

/** Dữ liệu mẫu nhỏ đang có: một quản trị viên, bốn bác sĩ và một phiếu đã thanh toán. */
async function sampleData() {
  await createUserWithoutProfile({ role: 'ADMIN' });
  const doctors = [];
  for (let i = 0; i < 2; i += 1) {
    const specialty = await createSpecialty();
    doctors.push((await createDoctor({ specialty })).doctor);
    doctors.push((await createDoctor({ specialty })).doctor);
  }
  const { patient } = await createPatient({ patientCode: 'BN000001' });
  const appointment = await createAppointment({
    patient,
    doctor: doctors[0]!,
    date: '2026-12-24',
    status: 'PAID',
    invoiceNumber: 'HD-2026-000001',
    createdAt: new Date('2026-12-20T03:00:00.000Z'),
  });
  return { doctors, patient, appointment };
}

const tableCounts = async () => ({
  users: await prisma.user.count(),
  patients: await prisma.patient.count(),
  appointments: await prisma.appointment.count(),
  payments: await prisma.payment.count(),
  auditLogs: await prisma.auditLog.count(),
  emailLogs: await prisma.emailLog.count(),
});

beforeEach(() => freezeTime(NOW));

describe('nạp dữ liệu demo lớn', () => {
  it('báo chạy npm run seed trước khi chưa có bác sĩ', async () => {
    await createUserWithoutProfile({ role: 'ADMIN' });

    await expect(seedDemoData(prisma, CONFIG)).rejects.toThrow('npm run seed');
    expect(await prisma.user.count()).toBe(1);
  });

  it('nạp đủ số bản ghi và giữ nguyên dữ liệu mẫu', async () => {
    const { appointment } = await sampleData();
    const before = await tableCounts();

    const result = await seedDemoData(prisma, CONFIG);

    expect(result.created).toBe(true);
    if (!result.created) return;
    expect(result.counts.accounts).toBe(60);
    expect(result.counts.patients).toBe(58);
    expect(result.counts.appointments).toBeGreaterThan(200);
    expect(await tableCounts()).toEqual({
      users: before.users + 60,
      patients: before.patients + 58,
      appointments: before.appointments + result.counts.appointments,
      payments: before.payments + result.counts.appointments,
      auditLogs: result.counts.auditLogs,
      emailLogs: result.counts.emailLogs,
    });
    expect(await prisma.appointment.findUnique({ where: { id: appointment.id } })).toMatchObject({
      status: 'PAID',
      ticketNumber: 1,
    });
    expect(await prisma.user.count({ where: { ...demoUsers, isActive: false } })).toBe(1);
  });

  it('ghi kết quả khám và đơn thuốc, gồm lịch sử của bệnh nhân mẫu', async () => {
    const { patient } = await sampleData();

    const result = await seedDemoData(prisma, CONFIG);

    expect(result.created).toBe(true);
    if (!result.created) return;
    expect(result.counts.results).toBeGreaterThan(100);
    expect(await prisma.examResult.count()).toBe(result.counts.results);
    expect(await prisma.prescriptionItem.count()).toBeGreaterThanOrEqual(result.counts.results);
    expect(
      await prisma.examResult.count({ where: { appointment: { patientId: patient.id } } }),
    ).toBe(4);
  });

  it('không có ngày cuối tuần, không quá 15 phiếu một khung, số thứ tự không trùng', async () => {
    await sampleData();
    await seedDemoData(prisma, CONFIG);

    const rows = await prisma.appointment.findMany();
    const slots = new Map<string, number>();
    const tickets = new Set<string>();
    for (const row of rows) {
      const date = fromDbDate(row.date);
      expect(isWeekday(date)).toBe(true);
      const slot = `${row.doctorId}|${date}|${row.timeSlot}`;
      slots.set(slot, (slots.get(slot) ?? 0) + 1);
      const ticket = `${row.doctorId}|${date}|${row.ticketNumber}`;
      expect(tickets.has(ticket)).toBe(false);
      tickets.add(ticket);
    }
    expect(Math.max(...slots.values())).toBeLessThanOrEqual(SLOT_CAPACITY);
  });

  it('chạy lần hai không nhân đôi', async () => {
    await sampleData();
    await seedDemoData(prisma, CONFIG);
    const first = await tableCounts();

    const result = await seedDemoData(prisma, CONFIG);

    expect(result.created).toBe(false);
    expect(await tableCounts()).toEqual(first);
  });

  it('nhật ký ghi đúng mã phiếu và mã bệnh nhân của lượt khám', async () => {
    await sampleData();
    await seedDemoData(prisma, CONFIG);

    const log = await prisma.auditLog.findFirstOrThrow({ where: { action: 'COMPLETE_RECORD' } });
    const [, id, patientCode] = /^Lượt khám LK-\d{4}-(\d{6}) · (BN\d{6})$/.exec(log.targetLabel)!;
    const visit = await prisma.appointment.findUniqueOrThrow({
      where: { id: Number(id) },
      include: { patient: true, doctor: true },
    });

    expect(log.targetLabel).toBe(`Lượt khám ${appointmentCode(visit)} · ${patientCode}`);
    expect(visit.patient.patientCode).toBe(patientCode);
    expect(visit.visitStatus).toBe('COMPLETED');
    expect(log.actorUserId).toBe(visit.doctor.userId);
  });

  it('tài khoản demo đăng nhập được bằng mật khẩu demo', async () => {
    await sampleData();
    await seedDemoData(prisma, CONFIG);
    const user = await prisma.user.findFirstOrThrow({ where: { ...demoUsers, isActive: true } });

    const res = await api()
      .post('/api/auth/login')
      .send({ email: user.email, password: 'serelle123' });

    expect(res.status).toBe(200);
  });

  it('job nhắc lịch 08:00 không gửi thư tới tài khoản demo', async () => {
    await sampleData();
    await seedDemoData(prisma, CONFIG);
    expect(
      await prisma.appointment.count({
        where: { date: new Date('2026-12-24'), status: 'PAID', patient: { user: demoUsers } },
      }),
    ).toBeGreaterThan(0);

    await sendTomorrowAppointmentReminders();
    await sendTomorrowFollowUpReminders();

    // Chỉ còn thư của phiếu mẫu có sẵn.
    expect(outbox).toHaveLength(1);
    expect(outbox[0]!.to.endsWith(DEMO_EMAIL_DOMAIN)).toBe(false);
  });
});
