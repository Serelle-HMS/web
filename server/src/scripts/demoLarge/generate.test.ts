import { describe, expect, it } from 'vitest';
import { SLOT_CAPACITY } from '../../config/rules.js';
import { PROVINCES } from '../../data/provinces.js';
import { isSlotEnded, isWeekday, todayVN, addDays } from '../../lib/time.js';
import {
  DEMO_CONFIG,
  DEMO_EMAIL_DOMAIN,
  dayKey,
  generateDemoData,
  slotKey,
  type DemoConfig,
  type DemoContext,
  type DemoData,
} from './generate.js';

// Thứ Tư 23/12/2026, 10:00 giờ Việt Nam.
const NOW = new Date('2026-12-23T03:00:00.000Z');
const TODAY = '2026-12-23';

// Giữ tỷ lệ bệnh nhân / lượt khám như bộ đầy đủ nhưng nhỏ hơn để test chạy nhanh.
const CONFIG: DemoConfig = {
  ...DEMO_CONFIG,
  accountCount: 2_000,
  withoutProfileCount: 5,
  lockedCount: 3,
  weeklyAppointments: 150,
};

const DOCTORS = Array.from({ length: 30 }, (_, index) => ({
  id: index + 1,
  userId: index + 100,
  specialtyId: Math.floor(index / 5) + 1,
  fullName: `Bác sĩ ${index + 1}`,
  email: `bs${index + 1}@serelle.test`,
  price: 100_000 * (Math.floor(index / 5) + 2),
  specialtyName: ['Tiêu hóa', 'Nội tiết', 'Da liễu', 'Tai mũi họng', 'Mắt', 'Thần kinh'][
    Math.floor(index / 5)
  ]!,
}));

/** Hai bệnh nhân mẫu; người đầu đã có lịch đúng ngày thử nhất của phần lịch sử. */
const SAMPLE_PATIENTS = [
  { id: 901, takenDates: new Set(['2026-12-02']) },
  { id: 902, takenDates: new Set<string>() },
];

function context(overrides: Partial<DemoContext> = {}): DemoContext {
  return {
    now: NOW,
    admin: { userId: 1, email: 'admin@serelle.test' },
    doctors: DOCTORS,
    usedPatientCodes: new Set(['BN000001', 'BN000002', 'BN000005']),
    takenSlots: new Map(),
    ticketMax: new Map(),
    usedInvoiceNumbers: new Set(),
    samplePatients: SAMPLE_PATIENTS,
    ...overrides,
  };
}

let cached: DemoData | undefined;
const data = () => (cached ??= generateDemoData(CONFIG, context()));

const share = <T>(items: T[], match: (item: T) => boolean) =>
  items.filter(match).length / items.length;

function ageAt(dateOfBirth: Date, today: string): number {
  const born = dateOfBirth.toISOString().slice(0, 10);
  const years = Number(today.slice(0, 4)) - Number(born.slice(0, 4));
  return today.slice(5) < born.slice(5) ? years - 1 : years;
}

describe('dữ liệu demo lớn: cấu hình đầy đủ (mục 5.49)', () => {
  it('đúng quy mô trong đặc tả', () => {
    expect(DEMO_CONFIG).toMatchObject({
      accountCount: 18_500,
      withoutProfileCount: 42,
      lockedCount: 7,
      weeklyAppointments: 1_350,
      startDate: '2025-01-01',
      futureDays: 30,
    });
  });
});

describe('dữ liệu demo lớn: tài khoản', () => {
  it('cùng đầu vào cho ra cùng dữ liệu', () => {
    expect(generateDemoData(CONFIG, context())).toEqual(data());
  });

  it('đủ số tài khoản, số chưa khai hồ sơ và số bị khóa, email riêng tên miền demo', () => {
    const { accounts } = data();
    expect(accounts).toHaveLength(2_000);
    expect(new Set(accounts.map((a) => a.email)).size).toBe(2_000);
    expect(accounts.every((a) => a.email.endsWith(DEMO_EMAIL_DOMAIN))).toBe(true);
    expect(accounts.filter((a) => a.patient === null)).toHaveLength(5);
    expect(accounts.filter((a) => !a.isActive)).toHaveLength(3);
    expect(accounts.every((a) => a.isActive === (a.lockedAt === null))).toBe(true);
    expect(accounts.every((a) => a.createdAt <= NOW)).toBe(true);
    expect(accounts.every((a) => a.lockedAt === null || a.lockedAt > a.createdAt)).toBe(true);
  });

  it('mã bệnh nhân không trùng và né các mã đã có', () => {
    const codes = data().accounts.flatMap((a) => (a.patient ? [a.patient.patientCode] : []));
    expect(new Set(codes).size).toBe(codes.length);
    expect(codes.every((code) => /^BN[0-9]{6}$/.test(code))).toBe(true);
    expect(codes).not.toContain('BN000001');
    expect(codes).not.toContain('BN000005');
    expect([...codes].sort()[0]).toBe('BN000006');
  });

  it('phân bố tuổi đúng năm nhóm', () => {
    const ages = data().accounts.flatMap((a) =>
      a.patient ? [ageAt(a.patient.dateOfBirth, TODAY)] : [],
    );
    const within = (min: number, max: number) => share(ages, (age) => age >= min && age <= max);
    expect(within(0, 17)).toBeCloseTo(0.09, 1);
    expect(Math.abs(within(18, 29) - 0.22)).toBeLessThan(0.03);
    expect(Math.abs(within(30, 44) - 0.27)).toBeLessThan(0.03);
    expect(Math.abs(within(45, 59) - 0.24)).toBeLessThan(0.03);
    expect(Math.abs(within(60, 130) - 0.18)).toBeLessThan(0.03);
  });

  it('thông tin hồ sơ hợp lệ theo quy tắc chung', () => {
    const provinceCodes = new Set(PROVINCES.map((p) => p.code));
    for (const { patient } of data().accounts) {
      if (!patient) continue;
      expect(provinceCodes.has(patient.provinceCode)).toBe(true);
      expect(patient.phone).toMatch(/^0[0-9]{9}$/);
      expect(patient.fullName.split(' ').length).toBeGreaterThanOrEqual(2);
      expect(patient.allergyStatus === 'HAS').toBe(patient.allergyNote !== null);
    }
  });
});

describe('dữ liệu demo lớn: lượt khám', () => {
  it('chỉ có ngày làm việc, từ 01/01/2025 đến 30 ngày tới', () => {
    const dates = data().appointments.map((a) => a.date);
    expect(dates.every(isWeekday)).toBe(true);
    expect([...dates].sort()[0]).toBe('2025-01-01');
    expect([...dates].sort().at(-1)! <= addDays(TODAY, 30)).toBe(true);
    expect([...dates].sort().at(-1)! >= addDays(TODAY, 28)).toBe(true);
  });

  it('mỗi tuần xấp xỉ số phiếu cấu hình', () => {
    // Bốn tuần trọn vẹn: 01/06/2026 đến 26/06/2026.
    const inRange = data().appointments.filter(
      (a) => a.date >= '2026-06-01' && a.date <= '2026-06-28',
    );
    expect(inRange.length).toBeGreaterThan(150 * 4 * 0.9);
    expect(inRange.length).toBeLessThan(150 * 4 * 1.1);
  });

  it('một bệnh nhân không có hai lượt trong cùng ngày, đặt sau khi đã khai hồ sơ', () => {
    const { appointments, accounts } = data();
    const seen = new Set<string>();
    for (const appointment of appointments) {
      const account = accounts[appointment.account]!;
      const key = `${appointment.account}|${appointment.date}`;
      expect(seen.has(key)).toBe(false);
      seen.add(key);
      expect(account.patient).not.toBeNull();
      expect(appointment.createdAt >= account.patient!.createdAt).toBe(true);
      expect(appointment.createdAt <= NOW).toBe(true);
      expect(todayVN(appointment.createdAt) < appointment.date).toBe(true);
      if (account.lockedAt) expect(appointment.createdAt < account.lockedAt).toBe(true);
    }
  });

  it('phiếu đặt trước không bị dồn vào ngày chạy', () => {
    const perDay = new Map<string, number>();
    for (const a of data().appointments) {
      const day = todayVN(a.payment.paidAt);
      perDay.set(day, (perDay.get(day) ?? 0) + 1);
    }
    const before = Array.from({ length: 14 }, (_, i) => perDay.get(addDays(TODAY, -(i + 1))) ?? 0);
    const average = before.reduce((sum, n) => sum + n, 0) / before.length;
    expect(perDay.get(TODAY) ?? 0).toBeLessThan(average * 1.5);
  });

  it('không khung nào quá 15 phiếu mỗi bác sĩ, tính cả phiếu đã có sẵn', () => {
    // Một bác sĩ nhận 400 phiếu mỗi tuần: nhiều hơn 300 chỗ.
    const full = slotKey(1, '2025-01-02', '07:00');
    const result = generateDemoData(
      { ...CONFIG, weeklyAppointments: 400, startDate: '2026-11-02' },
      context({ doctors: DOCTORS.slice(0, 1), takenSlots: new Map([[full, 15]]) }),
    );
    const counts = new Map<string, number>([[full, 15]]);
    for (const a of result.appointments) {
      const key = slotKey(a.doctorId, a.date, a.timeSlot);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    expect(Math.max(...counts.values())).toBe(SLOT_CAPACITY);
    expect(counts.get(full)).toBe(SLOT_CAPACITY);
  });

  it('khoảng 9% vắng hoặc hủy', () => {
    const past = data().appointments.filter((a) => a.date < TODAY);
    const missed = share(past, (a) => a.status === 'CANCELLED' || a.visitStatus === 'NO_SHOW');
    expect(missed).toBeGreaterThan(0.08);
    expect(missed).toBeLessThan(0.1);
  });

  it('khoảng một phần ba là tái khám cùng chuyên khoa', () => {
    const specialtyOf = new Map(DOCTORS.map((d) => [d.id, d.specialtyId]));
    const firstCompleted = new Map<string, string>();
    for (const a of data().appointments) {
      if (a.visitStatus !== 'COMPLETED') continue;
      const key = `${a.account}|${specialtyOf.get(a.doctorId)}`;
      const current = firstCompleted.get(key);
      if (!current || a.date < current) firstCompleted.set(key, a.date);
    }
    const returning = share(data().appointments, (a) => {
      const first = firstCompleted.get(`${a.account}|${specialtyOf.get(a.doctorId)}`);
      return first !== undefined && first < a.date;
    });
    expect(returning).toBeGreaterThan(0.29);
    expect(returning).toBeLessThan(0.37);
  });

  it('trạng thái, hoàn tiền và trạng thái khám khớp nhau', () => {
    for (const a of data().appointments) {
      if (a.status === 'CANCELLED') {
        expect(a.visitStatus).toBeNull();
        expect(a.payment.status).toBe('REFUNDED');
        expect(a.cancelledAt).not.toBeNull();
        expect(a.payment.refundedAt).toEqual(a.cancelledAt);
        expect(a.cancelledAt! > a.payment.paidAt).toBe(true);
        expect(a.cancelledAt! <= NOW).toBe(true);
      } else {
        expect(a.payment.status).toBe('PAID');
        expect(a.cancelledAt).toBeNull();
        expect(a.payment.refundedAt).toBeNull();
        if (a.date < TODAY) expect(['COMPLETED', 'NO_SHOW']).toContain(a.visitStatus);
        if (a.date > TODAY) expect(a.visitStatus).toBe('WAITING');
        if (a.date === TODAY && !isSlotEnded(a.date, a.timeSlot, NOW)) {
          expect(['WAITING', 'ARRIVED', 'IN_PROGRESS']).toContain(a.visitStatus);
        }
      }
      expect(a.payment.amount).toBe(a.price);
      expect(a.price).toBe(DOCTORS[a.doctorId - 1]!.price);
      expect(a.payment.paidAt > a.createdAt).toBe(true);
      expect(a.payment.paidAt <= NOW).toBe(true);
    }
  });

  it('xếp theo thời điểm đặt để id tăng dần theo ngày tạo', () => {
    const times = data().appointments.map((a) => a.createdAt.getTime());
    expect(times).toEqual([...times].sort((a, b) => a - b));
  });

  it('số thứ tự cấp theo bác sĩ và ngày, nối tiếp số đã có', () => {
    const existing = dayKey(1, '2025-01-02');
    const result = generateDemoData(CONFIG, context({ ticketMax: new Map([[existing, 7]]) }));
    const next = new Map<string, number>([[existing, 7]]);
    for (const a of result.appointments) {
      const key = dayKey(a.doctorId, a.date);
      const expected = (next.get(key) ?? 0) + 1;
      expect(a.ticketNumber).toBe(expected);
      next.set(key, expected);
    }
  });

  it('số hóa đơn theo năm, bắt đầu từ 001001 và né số đã dùng', () => {
    const result = generateDemoData(
      CONFIG,
      context({ usedInvoiceNumbers: new Set(['HD-2025-001001', 'HD-2025-001003']) }),
    );
    const numbers = result.appointments.map((a) => a.payment.invoiceNumber);
    expect(new Set(numbers).size).toBe(numbers.length);
    expect(numbers).not.toContain('HD-2025-001001');
    expect(numbers.filter((n) => n.startsWith('HD-2025-')).slice(0, 2)).toEqual([
      'HD-2025-001002',
      'HD-2025-001004',
    ]);
    for (const a of result.appointments) {
      expect(a.payment.invoiceNumber).toMatch(
        new RegExp(`^HD-${todayVN(a.payment.paidAt).slice(0, 4)}-[0-9]{6}$`),
      );
    }
  });
});

describe('dữ liệu demo lớn: nhật ký và email nhắc', () => {
  const actions = () => data().auditLogs.map((log) => log.action);

  it('có đủ các hành động hợp lý, không tạo hành động về kết quả khám chưa có', () => {
    expect(new Set(actions())).toEqual(
      new Set([
        'LOGIN',
        'LOCK_ACCOUNT',
        'UNLOCK_ACCOUNT',
        'CREATE_DOCTOR',
        'UPDATE_CATALOG',
        'OPEN_PATIENT_RECORD',
        'COMPLETE_RECORD',
      ]),
    );
    expect(actions().filter((a) => a === 'CREATE_DOCTOR')).toHaveLength(DOCTORS.length);
    expect(data().auditLogs.every((log) => log.createdAt <= NOW)).toBe(true);
  });

  it('mỗi tài khoản bị khóa có dòng khóa đúng lúc bị khóa', () => {
    for (const account of data().accounts.filter((a) => a.lockedAt)) {
      expect(data().auditLogs).toContainEqual({
        actor: { kind: 'admin' },
        action: 'LOCK_ACCOUNT',
        target: `Tài khoản ${account.email}`,
        createdAt: account.lockedAt,
      });
    }
  });

  it('hoàn tất bệnh án chỉ ghi cho lượt đã khám trong những ngày trước', () => {
    const complete = data().auditLogs.filter((log) => log.action === 'COMPLETE_RECORD');
    expect(complete.length).toBeGreaterThan(0);
    for (const log of complete) {
      const { appointment } = log.target as { appointment: number };
      const visit = data().appointments[appointment]!;
      expect(visit.visitStatus).toBe('COMPLETED');
      expect(visit.date < TODAY).toBe(true);
      expect(log.actor).toEqual({ kind: 'doctor', userId: DOCTORS[visit.doctorId - 1]!.userId });
    }
  });

  it('mỗi bác sĩ, mỗi bệnh nhân mở hồ sơ tối đa một dòng trong 10 phút', () => {
    const last = new Map<string, number>();
    const opened = data()
      .auditLogs.filter((log) => log.action === 'OPEN_PATIENT_RECORD')
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    expect(opened.length).toBeGreaterThan(0);
    for (const log of opened) {
      const key = `${JSON.stringify(log.actor)}|${JSON.stringify(log.target)}`;
      const previous = last.get(key);
      if (previous !== undefined) {
        expect(log.createdAt.getTime() - previous).toBeGreaterThanOrEqual(10 * 60_000);
      }
      last.set(key, log.createdAt.getTime());
    }
  });

  it('đánh dấu đã nhắc cho mọi phiếu còn hiệu lực sau hôm nay', () => {
    const { appointments, emailLogs } = data();
    const future = appointments.flatMap((a, index) =>
      a.status === 'PAID' && a.date > TODAY ? [{ appointment: index, refDate: a.date }] : [],
    );
    expect(future.length).toBeGreaterThan(0);
    expect(emailLogs).toEqual(future);
  });
});

describe('dữ liệu demo lớn: kết quả khám và đơn thuốc', () => {
  const since = addDays(TODAY, -90);

  it('lượt đã khám trong 90 ngày gần nhất có kết quả và đơn thuốc, lượt khác không có', () => {
    for (const a of data().appointments) {
      const expected = a.visitStatus === 'COMPLETED' && a.date >= since;
      expect(a.result !== null).toBe(expected);
      if (!a.result) continue;
      expect(a.result.resultText.length).toBeGreaterThan(20);
      expect(a.result.prescription.length).toBeGreaterThan(0);
      expect(a.result.createdAt <= NOW).toBe(true);
    }
    expect(data().appointments.filter((a) => a.result).length).toBeGreaterThan(1000);
  });

  it('có hẹn tái khám sắp tới, là ngày làm việc và được đánh dấu đã nhắc', () => {
    const upcoming = data().appointments.flatMap((a, index) =>
      a.result?.followUpDate && a.result.followUpDate >= TODAY
        ? [{ appointment: index, refDate: a.result.followUpDate }]
        : [],
    );
    expect(upcoming.length).toBeGreaterThan(0);
    expect(upcoming.every((item) => isWeekday(item.refDate))).toBe(true);
    expect(data().followUpLogs).toEqual(upcoming);
  });

  it('mỗi bệnh nhân mẫu có bốn lượt đã khám trước đây kèm kết quả, không trùng ngày', () => {
    const { history } = data();
    for (const patient of SAMPLE_PATIENTS) {
      const visits = history.filter((a) => a.patientId === patient.id);
      expect(visits).toHaveLength(4);
      expect(new Set(visits.map((a) => a.date)).size).toBe(4);
      for (const a of visits) {
        expect(a.date < TODAY && isWeekday(a.date)).toBe(true);
        expect(patient.takenDates.has(a.date)).toBe(false);
        expect(a.visitStatus).toBe('COMPLETED');
        expect(a.status).toBe('PAID');
        expect(a.result!.prescription.length).toBeGreaterThan(0);
        expect(a.result!.followUpDate === null || a.result!.followUpDate < TODAY).toBe(true);
      }
      // Bác sĩ demo đầu tiên thấy bệnh nhân mẫu trong danh sách của mình.
      expect(visits.some((a) => a.doctorId === DOCTORS[0]!.id)).toBe(true);
    }
    const tickets = new Set<string>();
    const seats = new Map<string, number>();
    for (const a of [...data().appointments, ...history]) {
      const ticket = `${dayKey(a.doctorId, a.date)}|${a.ticketNumber}`;
      expect(tickets.has(ticket)).toBe(false);
      tickets.add(ticket);
      const slot = slotKey(a.doctorId, a.date, a.timeSlot);
      seats.set(slot, (seats.get(slot) ?? 0) + 1);
    }
    expect(Math.max(...seats.values())).toBeLessThanOrEqual(SLOT_CAPACITY);
    const invoices = [...data().appointments, ...history].map((a) => a.payment.invoiceNumber);
    expect(new Set(invoices).size).toBe(invoices.length);
  });
});
