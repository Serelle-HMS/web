// Sinh dữ liệu demo quy mô lớn trong bộ nhớ (mục 5.49). Không đụng cơ sở dữ liệu: phần ghi nằm ở write.ts.
import type { AuditAction, PaymentMethod, PaymentStatus, VisitStatus } from '@prisma/client';
import {
  BOOKING_WINDOW_DAYS,
  SLOT_CAPACITY,
  TIME_SLOTS,
  type TimeSlot,
} from '../../config/rules.js';
import { auditTarget } from '../../lib/audit.js';
import { addDays, dayjs, isWeekday, todayVN, VN_TIMEZONE } from '../../lib/time.js';
import { createPerson, type DemoPerson } from './people.js';
import { createRandom, type Random } from './random.js';
import { GENERIC_TEMPLATES, RESULT_TEMPLATES, type ResultTemplate } from './results.js';

export const DEMO_EMAIL_DOMAIN = '@demo.serelle.test';

export interface DemoConfig {
  seed: number;
  /** Ngày khám đầu tiên. */
  startDate: string;
  futureDays: number;
  accountCount: number;
  withoutProfileCount: number;
  lockedCount: number;
  weeklyAppointments: number;
  /** Nhật ký hoạt động được sinh cho số ngày gần nhất này. */
  auditDays: number;
  /** Lượt đã khám trong số ngày gần nhất này có kết quả và đơn thuốc. */
  resultDays: number;
}

export const DEMO_CONFIG: DemoConfig = {
  seed: 20261225,
  startDate: '2025-01-01',
  futureDays: BOOKING_WINDOW_DAYS,
  accountCount: 18_500,
  withoutProfileCount: 42,
  lockedCount: 7,
  weeklyAppointments: 1_350,
  auditDays: 90,
  resultDays: 90,
};

export interface DemoDoctor {
  id: number;
  userId: number;
  specialtyId: number;
  fullName: string;
  email: string;
  price: number;
  specialtyName: string;
}

/** Bệnh nhân mẫu có sẵn, được thêm lịch sử khám để đăng nhập vào là thấy dữ liệu. */
export interface DemoSamplePatient {
  id: number;
  /** Những ngày người này đã có phiếu. */
  takenDates: Set<string>;
}

export interface DemoContext {
  now: Date;
  admin: { userId: number; email: string };
  doctors: DemoDoctor[];
  usedPatientCodes: Set<string>;
  /** Số phiếu đang giữ chỗ sẵn có, khóa theo slotKey. */
  takenSlots: Map<string, number>;
  /** Số thứ tự lớn nhất đã cấp, khóa theo dayKey. */
  ticketMax: Map<string, number>;
  usedInvoiceNumbers: Set<string>;
  samplePatients: DemoSamplePatient[];
}

export interface DemoAccount {
  email: string;
  isActive: boolean;
  createdAt: Date;
  lockedAt: Date | null;
  patient: (DemoPerson & { patientCode: string; createdAt: Date }) | null;
}

export interface DemoResult extends ResultTemplate {
  followUpDate: string | null;
  createdAt: Date;
}

export interface DemoAppointment {
  /** Vị trí trong mảng accounts. */
  account: number;
  doctorId: number;
  date: string;
  timeSlot: TimeSlot;
  status: 'PAID' | 'CANCELLED';
  visitStatus: VisitStatus | null;
  hasInsurance: boolean;
  price: number;
  ticketNumber: number;
  createdAt: Date;
  cancelledAt: Date | null;
  payment: {
    method: PaymentMethod;
    status: PaymentStatus;
    amount: number;
    invoiceNumber: string;
    paidAt: Date;
    refundedAt: Date | null;
  };
  result: DemoResult | null;
}

export type DemoActor =
  { kind: 'admin' } | { kind: 'doctor'; userId: number } | { kind: 'patient'; account: number };

export interface DemoAuditLog {
  actor: DemoActor;
  action: AuditAction;
  /** Chuỗi có sẵn, hoặc vị trí lượt khám (mã phiếu chỉ biết sau khi ghi vào cơ sở dữ liệu). */
  target: string | { appointment: number };
  createdAt: Date;
}

export interface DemoData {
  accounts: DemoAccount[];
  appointments: DemoAppointment[];
  auditLogs: DemoAuditLog[];
  /** Đánh dấu "đã nhắc" để job 08:00 không gửi thư thật tới địa chỉ demo. */
  emailLogs: { appointment: number; refDate: string }[];
  /** Như trên, cho thư nhắc tái khám. */
  followUpLogs: { appointment: number; refDate: string }[];
  /** Lịch sử khám của bệnh nhân mẫu. `account` là -1. */
  history: (DemoAppointment & { patientId: number })[];
}

export const slotKey = (doctorId: number, date: string, timeSlot: string) =>
  `${doctorId}|${date}|${timeSlot}`;
export const dayKey = (doctorId: number, date: string) => `${doctorId}|${date}`;

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// Buổi sáng đông hơn buổi chiều.
const SLOT_WEIGHTS = [
  ['07:00', 30],
  ['09:00', 30],
  ['13:00', 22],
  ['15:00', 18],
] as const satisfies readonly (readonly [TimeSlot, number])[];

const RETURN_RATE = 1 / 3;
// Trong khoảng 9% vắng hoặc hủy của lượt đã qua: một nửa hủy, một nửa vắng.
const CANCEL_RATE = 0.045;
const MISSED_RATE = 0.09;
// Phần lớn đặt trước ngày khám 1 đến 14 ngày, số còn lại sớm hơn (tối đa BOOKING_WINDOW_DAYS).
const EARLY_BOOKING_RATE = 0.2;
const FUTURE_CANCEL_RATE = 0.05;

const startOfDay = (date: string) => dayjs.tz(date, VN_TIMEZONE).valueOf();

/** Lấy ngẫu nhiên tối đa `count` phần tử khác nhau. */
function sample<T>(random: Random, items: readonly T[], count: number): T[] {
  const pool = [...items];
  const size = Math.min(count, pool.length);
  for (let i = 0; i < size; i += 1) {
    const j = random.int(i, pool.length - 1);
    [pool[i], pool[j]] = [pool[j]!, pool[i]!];
  }
  return pool.slice(0, size);
}

function generateAccounts(config: DemoConfig, context: DemoContext, random: Random): DemoAccount[] {
  const now = context.now.getTime();
  const today = todayVN(context.now);
  const start = startOfDay(config.startDate);
  const latestDay = startOfDay(today) - DAY;

  // Một phần đăng ký trong năm trước ngày bắt đầu, phần còn lại rải đều đến hôm qua.
  const registeredAt = Array.from({ length: config.accountCount }, () => {
    const day = random.chance(0.35)
      ? start - random.int(1, 365) * DAY
      : start + Math.floor((random.next() * (latestDay - start + DAY)) / DAY) * DAY;
    return Math.min(day, latestDay) + random.int(6 * 60, 22 * 60) * MINUTE;
  }).sort((a, b) => a - b);

  const takenNumbers = [...context.usedPatientCodes].map((code) => Number(code.slice(2)));
  let patientNumber = Math.max(0, ...takenNumbers);

  const everyone = registeredAt.map((_, index) => index);
  const withoutProfile = new Set(sample(random, everyone, config.withoutProfileCount));
  // Chỉ khóa tài khoản đã có hồ sơ và đã dùng được ít nhất một tháng.
  const lockable = everyone.filter(
    (index) => !withoutProfile.has(index) && registeredAt[index]! < now - 31 * DAY,
  );
  const locked = new Set(sample(random, lockable, config.lockedCount));

  return registeredAt.map((time, index) => {
    const lockedAt = locked.has(index)
      ? new Date(time + DAY + Math.floor(random.next() * (now - time - 2 * DAY)))
      : null;
    let patient: DemoAccount['patient'] = null;
    if (!withoutProfile.has(index)) {
      patientNumber += 1;
      patient = {
        ...createPerson(random, today),
        patientCode: `BN${String(patientNumber).padStart(6, '0')}`,
        createdAt: new Date(time + random.int(1, 30) * MINUTE),
      };
    }
    return {
      email: `bn${String(index + 1).padStart(6, '0')}${DEMO_EMAIL_DOMAIN}`,
      isActive: lockedAt === null,
      createdAt: new Date(time),
      lockedAt,
      patient,
    };
  });
}

interface Visit extends Omit<DemoAppointment, 'ticketNumber' | 'payment'> {
  method: PaymentMethod;
  paidAt: Date;
  /** Bệnh nhân đã khám xong chuyên khoa này vào ngày trước đó. */
  returning: boolean;
  /** Chỉ có ở lịch sử của bệnh nhân mẫu. */
  patientId?: number;
}

function generateVisits(
  config: DemoConfig,
  context: DemoContext,
  accounts: DemoAccount[],
  random: Random,
): Visit[] {
  const now = context.now.getTime();
  const today = todayVN(context.now);
  const lastDate = addDays(today, config.futureDays);
  const specialtyIds = [...new Set(context.doctors.map((doctor) => doctor.specialtyId))];
  // Theo từng chuyên khoa: người chưa từng khám xong và người đã khám xong.
  const fresh = new Map<number, number[]>(specialtyIds.map((id) => [id, []]));
  const seen = new Map<number, number[]>(specialtyIds.map((id) => [id, []]));
  const slotCounts = new Map(context.takenSlots);
  const visits: Visit[] = [];
  let registered = 0;

  for (let date = config.startDate; date <= lastDate; date = addDays(date, 1)) {
    if (!isWeekday(date)) continue;

    const dayStart = startOfDay(date);
    // Chỉ người đã đăng ký từ hôm trước (và trước hôm nay) mới có lượt khám trong ngày này.
    const registeredBefore = Math.min(dayStart, startOfDay(today));
    for (; registered < accounts.length; registered += 1) {
      const account = accounts[registered]!;
      if (account.createdAt.getTime() >= registeredBefore) break;
      if (account.patient) for (const pool of fresh.values()) pool.push(registered);
    }

    const bookedToday = new Set<number>();
    const completedToday: [number, number][] = [];
    const available = (index: number) => {
      const lockedAt = accounts[index]!.lockedAt;
      return !bookedToday.has(index) && (!lockedAt || lockedAt.getTime() >= dayStart + DAY);
    };

    /** Lấy ngẫu nhiên một người còn đặt được; `remove` thì bỏ người đó khỏi danh sách. */
    const take = (pool: number[], remove: boolean): number | undefined => {
      for (let attempt = 0; attempt < 8 && pool.length > 0; attempt += 1) {
        const position = random.int(0, pool.length - 1);
        const index = pool[position]!;
        if (!available(index)) continue;
        if (remove) {
          pool[position] = pool[pool.length - 1]!;
          pool.pop();
        }
        return index;
      }
      return undefined;
    };

    const freeSlot = (doctorId: number) =>
      TIME_SLOTS.filter(
        (slot) => (slotCounts.get(slotKey(doctorId, date, slot)) ?? 0) < SLOT_CAPACITY,
      );

    const target = Math.round((config.weeklyAppointments / 5) * (0.92 + random.next() * 0.16));
    for (let n = 0; n < target; n += 1) {
      let doctor = random.pick(context.doctors);
      let timeSlot: TimeSlot = random.weighted(SLOT_WEIGHTS);
      if ((slotCounts.get(slotKey(doctor.id, date, timeSlot)) ?? 0) >= SLOT_CAPACITY) {
        const open = context.doctors.filter((item) => freeSlot(item.id).length > 0);
        if (open.length === 0) break;
        doctor = random.pick(open);
        timeSlot = random.pick(freeSlot(doctor.id));
      }

      const specialty = doctor.specialtyId;
      let returning = random.chance(RETURN_RATE);
      let account = returning ? take(seen.get(specialty)!, false) : undefined;
      if (account === undefined) {
        returning = false;
        account = take(fresh.get(specialty)!, true);
      }
      if (account === undefined) continue;

      // Luôn rút đủ số ngẫu nhiên như nhau, để giờ chạy lệnh không làm đổi dữ liệu.
      const outcome = random.next();
      const arrival = random.next();
      let status: Visit['status'] = 'PAID';
      let visitStatus: VisitStatus | null = 'WAITING';
      if (outcome < (date > today ? FUTURE_CANCEL_RATE : CANCEL_RATE)) {
        status = 'CANCELLED';
        visitStatus = null;
      } else if (date < today) {
        visitStatus = outcome < MISSED_RATE ? 'NO_SHOW' : 'COMPLETED';
      } else if (date === today) {
        const slotStart = dayStart + Number(timeSlot.slice(0, 2)) * HOUR;
        if (now >= slotStart + 2 * HOUR) {
          visitStatus = outcome < MISSED_RATE ? 'NO_SHOW' : 'COMPLETED';
        } else if (now >= slotStart) {
          visitStatus = arrival < 0.4 ? 'ARRIVED' : arrival < 0.55 ? 'IN_PROGRESS' : 'WAITING';
        }
      }

      const registeredAt = accounts[account]!.patient!.createdAt.getTime();
      const leadDays = random.chance(EARLY_BOOKING_RATE)
        ? random.int(15, BOOKING_WINDOW_DAYS)
        : random.int(1, 14);
      const planned = dayStart - leadDays * DAY + random.int(7 * 60, 22 * 60) * MINUTE;
      const createdAt = Math.max(planned, registeredAt + random.int(5, 45) * MINUTE);
      const paidAt = createdAt + random.int(1, 4) * MINUTE;
      const cancelRatio = random.next();
      // Chưa tới lúc đặt thì chưa có phiếu, nên ngày khám càng xa càng thưa. Không dồn các phiếu
      // này về ngày chạy lệnh vì sẽ làm doanh thu và số đặt trong ngày tăng vọt.
      if (paidAt > now - 2 * MINUTE) {
        if (!returning) fresh.get(specialty)!.push(account);
        continue;
      }
      const cancelledAt =
        status === 'CANCELLED'
          ? paidAt +
            Math.max(MINUTE, Math.floor(cancelRatio * (Math.min(dayStart, now) - MINUTE - paidAt)))
          : null;

      bookedToday.add(account);
      const key = slotKey(doctor.id, date, timeSlot);
      slotCounts.set(key, (slotCounts.get(key) ?? 0) + 1);
      if (!returning) {
        if (visitStatus === 'COMPLETED') completedToday.push([specialty, account]);
        else fresh.get(specialty)!.push(account);
      }

      visits.push({
        account,
        doctorId: doctor.id,
        date,
        timeSlot,
        status,
        visitStatus,
        hasInsurance: random.chance(0.6),
        price: doctor.price,
        method: random.chance(0.7) ? 'QR' : 'EWALLET',
        createdAt: new Date(createdAt),
        paidAt: new Date(paidAt),
        cancelledAt: cancelledAt === null ? null : new Date(cancelledAt),
        result: null,
        returning,
      });
    }

    for (const [specialty, account] of completedToday) seen.get(specialty)!.push(account);
  }

  // Phiếu đặt trước được ghi trước, để id tăng dần theo thời điểm đặt.
  return visits.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
}

const toWeekday = (date: string, step: 1 | -1) => {
  let day = date;
  while (!isWeekday(day)) day = addDays(day, step);
  return day;
};

function makeResult(
  context: DemoContext,
  visit: Pick<Visit, 'doctorId' | 'date' | 'timeSlot'>,
  random: Random,
): DemoResult {
  const doctor = context.doctors.find((item) => item.id === visit.doctorId)!;
  const template = random.pick(RESULT_TEMPLATES[doctor.specialtyName] ?? GENERIC_TEMPLATES);
  const followUp = random.chance(0.4) ? random.pick([14, 30]) : null;
  const slotStart = startOfDay(visit.date) + Number(visit.timeSlot.slice(0, 2)) * HOUR;
  return {
    ...template,
    followUpDate: followUp === null ? null : toWeekday(addDays(visit.date, followUp), 1),
    createdAt: new Date(Math.min(slotStart + random.int(20, 110) * MINUTE, context.now.getTime())),
  };
}

function addResults(config: DemoConfig, context: DemoContext, visits: Visit[], random: Random) {
  const since = addDays(todayVN(context.now), -config.resultDays);
  for (const visit of visits) {
    if (visit.visitStatus === 'COMPLETED' && visit.date >= since) {
      visit.result = makeResult(context, visit, random);
    }
  }
}

// Mỗi bệnh nhân mẫu bốn lần khám, cách hôm nay chừng này ngày.
const HISTORY_DAYS_AGO = [21, 63, 119, 182];

function generateHistory(context: DemoContext, visits: Visit[], random: Random): Visit[] {
  const today = todayVN(context.now);
  const seats = new Map(context.takenSlots);
  for (const { doctorId, date, timeSlot } of visits) {
    const key = slotKey(doctorId, date, timeSlot);
    seats.set(key, (seats.get(key) ?? 0) + 1);
  }

  return context.samplePatients.flatMap((patient) => {
    const taken = new Set(patient.takenDates);
    return HISTORY_DAYS_AGO.map((daysAgo, index): Visit => {
      // Hai lần gần nhất khám bác sĩ demo đầu tiên, để bác sĩ đó có bệnh nhân mẫu trong danh sách.
      const doctor = index < 2 ? context.doctors[0]! : random.pick(context.doctors);
      let date = toWeekday(addDays(today, -daysAgo), -1);
      let timeSlot: TimeSlot | undefined;
      while (!timeSlot) {
        const free = TIME_SLOTS.filter(
          (slot) => (seats.get(slotKey(doctor.id, date, slot)) ?? 0) < SLOT_CAPACITY,
        );
        if (!taken.has(date) && free.length > 0) timeSlot = random.pick(free);
        else date = toWeekday(addDays(date, -1), -1);
      }
      taken.add(date);
      const key = slotKey(doctor.id, date, timeSlot);
      seats.set(key, (seats.get(key) ?? 0) + 1);

      const createdAt = startOfDay(date) - 3 * DAY + random.int(9 * 60, 20 * 60) * MINUTE;
      const result = makeResult(context, { doctorId: doctor.id, date, timeSlot }, random);
      // Chỉ giữ hẹn tái khám đã qua, để thư nhắc không gửi tới tài khoản mẫu.
      if (result.followUpDate !== null && result.followUpDate >= today) result.followUpDate = null;
      return {
        account: -1,
        patientId: patient.id,
        doctorId: doctor.id,
        date,
        timeSlot,
        status: 'PAID',
        visitStatus: 'COMPLETED',
        hasInsurance: random.chance(0.6),
        price: doctor.price,
        method: random.chance(0.7) ? 'QR' : 'EWALLET',
        createdAt: new Date(createdAt),
        paidAt: new Date(createdAt + 2 * MINUTE),
        cancelledAt: null,
        result,
        returning: index === 0,
      };
    });
  });
}

/** Cấp số thứ tự (theo bác sĩ và ngày) và số hóa đơn (theo năm thanh toán). */
function numberVisits(context: DemoContext, visits: Visit[]): DemoAppointment[] {
  const tickets = new Map(context.ticketMax);
  const invoices = new Map<string, number>();

  const nextInvoice = (paidAt: Date): string => {
    // Việt Nam dùng UTC+7 quanh năm.
    const year = String(new Date(paidAt.getTime() + 7 * HOUR).getUTCFullYear());
    let sequence = invoices.get(year) ?? 1000;
    let number: string;
    do {
      sequence += 1;
      number = `HD-${year}-${String(sequence).padStart(6, '0')}`;
    } while (context.usedInvoiceNumbers.has(number));
    invoices.set(year, sequence);
    return number;
  };

  return visits.map(({ method, paidAt, returning: _returning, ...visit }) => {
    const key = dayKey(visit.doctorId, visit.date);
    const ticketNumber = (tickets.get(key) ?? 0) + 1;
    tickets.set(key, ticketNumber);
    return {
      ...visit,
      ticketNumber,
      payment: {
        method,
        status: visit.status === 'PAID' ? 'PAID' : 'REFUNDED',
        amount: visit.price,
        invoiceNumber: nextInvoice(paidAt),
        paidAt,
        refundedAt: visit.cancelledAt,
      },
    };
  });
}

function generateAuditLogs(
  config: DemoConfig,
  context: DemoContext,
  accounts: DemoAccount[],
  visits: Visit[],
  random: Random,
): DemoAuditLog[] {
  const today = todayVN(context.now);
  const firstDate = addDays(today, -config.auditDays);
  const firstTime = startOfDay(firstDate);
  const doctorById = new Map(context.doctors.map((doctor) => [doctor.id, doctor]));
  const logs: DemoAuditLog[] = [];
  const admin: DemoActor = { kind: 'admin' };
  const add = (actor: DemoActor, action: AuditAction, target: DemoAuditLog['target'], at: number) =>
    logs.push({ actor, action, target, createdAt: new Date(at) });

  for (const doctor of context.doctors) {
    const at =
      startOfDay(config.startDate) - random.int(5, 20) * DAY + random.int(480, 1020) * MINUTE;
    add(admin, 'CREATE_DOCTOR', auditTarget.account(doctor.email), at);
  }

  for (const account of accounts) {
    if (account.lockedAt) {
      add(admin, 'LOCK_ACCOUNT', auditTarget.account(account.email), account.lockedAt.getTime());
    }
  }
  // Vài lần khóa rồi mở lại, trên tài khoản chưa khai hồ sơ nên không đụng lượt khám nào.
  for (const account of accounts.filter((item) => !item.patient).slice(0, 3)) {
    const lockAt = Math.max(account.createdAt.getTime(), firstTime) + random.int(60, 600) * MINUTE;
    const unlockAt = lockAt + random.int(60, 3 * 24 * 60) * MINUTE;
    if (unlockAt >= startOfDay(today)) continue;
    add(admin, 'LOCK_ACCOUNT', auditTarget.account(account.email), lockAt);
    add(admin, 'UNLOCK_ACCOUNT', auditTarget.account(account.email), unlockAt);
  }

  for (let date = firstDate; date < today; date = addDays(date, 1)) {
    if (!isWeekday(date)) continue;
    const dayStart = startOfDay(date);
    add(
      admin,
      'LOGIN',
      auditTarget.account(context.admin.email),
      dayStart + random.int(420, 480) * MINUTE,
    );
    for (const doctor of context.doctors) {
      const at = dayStart + random.int(375, 419) * MINUTE;
      add(
        { kind: 'doctor', userId: doctor.userId },
        'LOGIN',
        auditTarget.account(doctor.email),
        at,
      );
    }
    if (random.chance(0.1)) {
      const doctor = random.pick(context.doctors);
      add(
        admin,
        'UPDATE_CATALOG',
        auditTarget.doctor(doctor.fullName),
        dayStart + random.int(540, 960) * MINUTE,
      );
    }
  }

  visits.forEach((visit, index) => {
    const account = accounts[visit.account]!;
    if (visit.createdAt.getTime() >= firstTime) {
      const at = visit.createdAt.getTime() - random.int(1, 4) * MINUTE;
      add(
        { kind: 'patient', account: visit.account },
        'LOGIN',
        auditTarget.account(account.email),
        at,
      );
    }
    if (visit.visitStatus !== 'COMPLETED' || visit.date < firstDate || visit.date >= today) return;

    const doctor = doctorById.get(visit.doctorId)!;
    const actor: DemoActor = { kind: 'doctor', userId: doctor.userId };
    const slotStart = startOfDay(visit.date) + Number(visit.timeSlot.slice(0, 2)) * HOUR;
    const openedAt = slotStart + random.int(1, 90) * MINUTE;
    if (visit.returning) {
      add(
        actor,
        'OPEN_PATIENT_RECORD',
        auditTarget.patientRecord(account.patient!.patientCode),
        openedAt,
      );
    }
    add(actor, 'COMPLETE_RECORD', { appointment: index }, openedAt + random.int(5, 25) * MINUTE);
  });

  return logs.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
}

export function generateDemoData(config: DemoConfig, context: DemoContext): DemoData {
  const today = todayVN(context.now);
  // Mỗi phần một dãy số riêng: sửa phần này không làm đổi dữ liệu phần kia.
  const accounts = generateAccounts(config, context, createRandom(config.seed));
  const visits = generateVisits(config, context, accounts, createRandom(config.seed + 1));
  const auditLogs = generateAuditLogs(
    config,
    context,
    accounts,
    visits,
    createRandom(config.seed + 2),
  );
  addResults(config, context, visits, createRandom(config.seed + 3));
  const past = generateHistory(context, visits, createRandom(config.seed + 4));
  // Đánh số chung một lượt để số thứ tự và số hóa đơn không trùng nhau.
  const numbered = numberVisits(context, [...visits, ...past]);
  const appointments = numbered.slice(0, visits.length);

  return {
    accounts,
    appointments,
    auditLogs,
    emailLogs: appointments.flatMap((item, index) =>
      item.status === 'PAID' && item.date > today
        ? [{ appointment: index, refDate: item.date }]
        : [],
    ),
    followUpLogs: appointments.flatMap((item, index) => {
      const refDate = item.result?.followUpDate;
      return refDate && refDate >= today ? [{ appointment: index, refDate }] : [];
    }),
    history: numbered.slice(visits.length) as DemoData['history'],
  };
}
