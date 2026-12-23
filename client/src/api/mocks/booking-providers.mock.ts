import type { DoctorCard, Specialty } from '../types';
import { MOCK_DOCTOR_CARDS_BY_SPECIALTY, MOCK_SPECIALTIES } from './specialties.mock';

// Lịch khám theo thứ trong tuần (2 = Thứ Hai .. 6 = Thứ Sáu) cho 30 bác sĩ mẫu (ID 1..30).
const WEEKDAY_PATTERNS: number[][] = [
  [2, 4, 6],
  [3, 5, 6],
  [2, 3, 5],
  [2, 4, 5],
  [3, 4, 6],
];

const clinicSchedules = new Map<number, number[]>();
for (const doctors of Object.values(MOCK_DOCTOR_CARDS_BY_SPECIALTY)) {
  doctors.forEach((doctor, index) => {
    clinicSchedules.set(doctor.id, WEEKDAY_PATTERNS[index % WEEKDAY_PATTERNS.length]);
  });
}

export function getClinicWeekdays(doctorId: number) {
  return clinicSchedules.get(doctorId);
}

export function getPreviewSpecialties(): Specialty[] {
  return MOCK_SPECIALTIES;
}

export function getPreviewDoctors(specialtyId: number): DoctorCard[] {
  return MOCK_DOCTOR_CARDS_BY_SPECIALTY[specialtyId] ?? [];
}

export function findPreviewProvider(doctorId: number) {
  for (const specialty of MOCK_SPECIALTIES) {
    const doctor = (MOCK_DOCTOR_CARDS_BY_SPECIALTY[specialty.id] ?? []).find(
      ({ id }) => id === doctorId,
    );
    if (doctor) return { specialty, doctor };
  }
}
