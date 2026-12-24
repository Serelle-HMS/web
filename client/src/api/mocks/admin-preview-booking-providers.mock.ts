import type { DoctorCard, Specialty } from '../previewTypes';
import {
  findLiveProviderMock,
  getLiveDoctorsBySpecialtyMock,
  getLiveSpecialtiesMock,
} from './admin-preview-admin.mock';
import { MOCK_DOCTOR_CARDS_BY_SPECIALTY } from './admin-preview-specialties.mock';

// Lịch khám theo thứ trong tuần (2 = Thứ Hai .. 6 = Thứ Sáu) cho 30 bác sĩ mẫu (ID 1..30) và bác sĩ tạo mới.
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
  return clinicSchedules.get(doctorId) ?? [2, 3, 4, 5, 6];
}

export function getPreviewSpecialties(): Specialty[] {
  return getLiveSpecialtiesMock();
}

export function getPreviewDoctors(specialtyId: number): DoctorCard[] {
  return getLiveDoctorsBySpecialtyMock(specialtyId);
}

export function findPreviewProvider(doctorId: number) {
  return findLiveProviderMock(doctorId);
}
