import type { AllergyStatus, Gender } from '@prisma/client';
import { PAGE_SIZE } from '../../config/rules.js';
import { AppError } from '../../lib/errors.js';
import { getPaginationSkipTake, paginate, type PaginatedResult } from '../../lib/pagination.js';
import { prisma } from '../../lib/prisma.js';
import { toSummary } from '../../lib/summary.js';
import { addDays, fromDbDate, mondayOf, todayVN } from '../../lib/time.js';
import type { DoctorPatientsQuery } from './schema.js';

export interface DoctorPatientListItem {
  id: number;
  fullName: string;
  patientCode: string;
  gender: Gender;
  age: number;
  allergyStatus: AllergyStatus;
  allergyNote: string | null;
  lastVisitDate: string | null;
  lastSummary: string | null;
  followUpDate: string | null;
}

export interface DoctorPatientsResponse extends PaginatedResult<DoctorPatientListItem> {
  counts: {
    all: number;
    visitedThisWeek: number;
    followUp: number;
    allergy: number;
    undeclared: number;
  };
}

/**
 * Tính tuổi tròn theo ngày sinh (YYYY-MM-DD) tại ngày tham chiếu (YYYY-MM-DD, giờ VN).
 */
export function calculateAge(dateOfBirthYmd: string, referenceYmd: string): number {
  const [dobY, dobM, dobD] = dateOfBirthYmd.split('-').map(Number);
  const [refY, refM, refD] = referenceYmd.split('-').map(Number);
  let age = refY - dobY;
  if (refM < dobM || (refM === dobM && refD < dobD)) {
    age -= 1;
  }
  return Math.max(0, age);
}

export async function listDoctorPatients(
  doctorId: number | null,
  query: DoctorPatientsQuery,
): Promise<DoctorPatientsResponse> {
  if (doctorId === null) {
    throw new AppError('FORBIDDEN');
  }

  const today = todayVN();
  const weekStart = mondayOf(today);
  const weekEnd = addDays(weekStart, 6);

  // Mục 5.34 (khớp isDoctorsPatient): bệnh nhân có ít nhất 1 phiếu đã thanh toán với bác sĩ này,
  // kể cả phiếu sau này bị hủy (có bản ghi Payment).
  const patients = await prisma.patient.findMany({
    where: {
      appointments: {
        some: {
          doctorId,
          OR: [{ status: 'PAID' }, { payment: { isNot: null } }],
        },
      },
    },
    select: {
      id: true,
      fullName: true,
      patientCode: true,
      gender: true,
      dateOfBirth: true,
      allergyStatus: true,
      allergyNote: true,
      appointments: {
        where: {
          doctorId,
          OR: [{ status: 'PAID' }, { payment: { isNot: null } }],
        },
        orderBy: [{ date: 'desc' }, { timeSlot: 'desc' }, { id: 'desc' }],
        select: {
          id: true,
          date: true,
          status: true,
          examResult: {
            select: {
              resultText: true,
              followUpDate: true,
            },
          },
        },
      },
    },
  });

  const rows = patients.map((patient) => {
    const paidAppointments = patient.appointments.filter((a) => a.status === 'PAID');
    // "Khám gần nhất" chỉ tính lượt đã đến ngày: lịch đặt trước chưa phải lượt khám.
    const arrived = patient.appointments.filter((a) => fromDbDate(a.date) <= today);
    const latestVisit = arrived.find((a) => a.status === 'PAID') ?? arrived[0] ?? null;
    const latestWithResult = patient.appointments.find((a) => a.examResult !== null) ?? null;

    const lastVisitDate = latestVisit ? fromDbDate(latestVisit.date) : null;
    const lastSummary = latestWithResult?.examResult
      ? toSummary(latestWithResult.examResult.resultText)
      : null;

    // Mục 5.35: ưu tiên ngày tái khám từ hôm nay trở đi gần nhất; nếu không có lấy ngày tái khám gần nhất (nếu có).
    const followUpDates = patient.appointments
      .map((a) => (a.examResult?.followUpDate ? fromDbDate(a.examResult.followUpDate) : null))
      .filter((d): d is string => d !== null);

    const upcomingFollowUp = followUpDates
      .filter((d) => d >= today)
      .sort((a, b) => a.localeCompare(b))[0];
    const followUpDate = upcomingFollowUp ?? followUpDates[0] ?? null;

    const visitedThisWeek = paidAppointments.some((a) => {
      const d = fromDbDate(a.date);
      return d >= weekStart && d <= weekEnd;
    });

    const hasUpcomingFollowUp = followUpDate !== null && followUpDate >= today;

    const item: DoctorPatientListItem = {
      id: patient.id,
      fullName: patient.fullName,
      patientCode: patient.patientCode,
      gender: patient.gender,
      age: calculateAge(fromDbDate(patient.dateOfBirth), today),
      allergyStatus: patient.allergyStatus,
      allergyNote: patient.allergyNote,
      lastVisitDate,
      lastSummary,
      followUpDate,
    };

    return { item, visitedThisWeek, hasUpcomingFollowUp };
  });

  // Sắp xếp bệnh nhân mới khám gần nhất lên đầu
  rows.sort((a, b) => {
    const dateA = a.item.lastVisitDate ?? '';
    const dateB = b.item.lastVisitDate ?? '';
    if (dateA !== dateB) return dateB.localeCompare(dateA);
    return a.item.id - b.item.id;
  });

  const counts = {
    all: rows.length,
    visitedThisWeek: rows.filter((r) => r.visitedThisWeek).length,
    followUp: rows.filter((r) => r.hasUpcomingFollowUp).length,
    allergy: rows.filter((r) => r.item.allergyStatus === 'HAS').length,
    undeclared: rows.filter((r) => r.item.allergyStatus === 'UNDECLARED').length,
  };

  const keyword = query.q.trim().toLocaleLowerCase('vi-VN');

  const filtered = rows.filter((row) => {
    if (query.filter === 'FOLLOW_UP' && !row.hasUpcomingFollowUp) return false;
    if (query.filter === 'ALLERGY' && row.item.allergyStatus !== 'HAS') return false;
    if (query.filter === 'UNDECLARED' && row.item.allergyStatus !== 'UNDECLARED') return false;

    if (keyword.length > 0) {
      const nameMatch = row.item.fullName.toLocaleLowerCase('vi-VN').includes(keyword);
      const codeMatch = row.item.patientCode.toLocaleLowerCase('vi-VN').includes(keyword);
      if (!nameMatch && !codeMatch) return false;
    }

    return true;
  });

  const { skip, take } = getPaginationSkipTake(query.page, PAGE_SIZE);
  const pageItems = filtered.slice(skip, skip + take).map((r) => r.item);

  return {
    counts,
    ...paginate(pageItems, query.page, filtered.length, PAGE_SIZE),
  };
}
