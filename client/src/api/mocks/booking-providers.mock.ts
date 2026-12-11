import { SPECIALTY_DOCTOR_PROFILES } from '../../lib/specialty-doctor-profiles';
import type { DoctorCard, Specialty } from '../types';
import { MOCK_SPECIALTIES } from './specialties.mock';

// These IDs exist only in the booking preview. The photos and names are reference
// profiles. Availability belongs to the simulator and never to the source hospital.
const previewSpecialties = MOCK_SPECIALTIES.map((specialty) => {
  const doctors: DoctorCard[] = (SPECIALTY_DOCTOR_PROFILES[specialty.id] ?? []).map(
    ({ name, image }, index) => {
      const separator = name.indexOf(' ');
      return {
        id: 1000 + specialty.id * 10 + index + 1,
        title: name.slice(0, separator),
        fullName: name.slice(separator + 1),
        avatarUrl: `/images/doctors/${image}.webp`,
        room: '',
        floor: '',
        experience: '',
        scopeText: '',
        tags: [],
        price: specialty.price,
      };
    },
  );
  return {
    doctors,
    specialty: {
      ...specialty,
      doctors: doctors.map(({ id, title, fullName, room }) => ({ id, title, fullName, room })),
    },
  };
});

export function getPreviewSpecialties(): Specialty[] {
  return previewSpecialties.map(({ specialty }) => specialty);
}

export function getPreviewDoctors(specialtyId: number): DoctorCard[] {
  return previewSpecialties.find(({ specialty }) => specialty.id === specialtyId)?.doctors ?? [];
}

export function findPreviewProvider(doctorId: number) {
  for (const { specialty, doctors } of previewSpecialties) {
    const doctor = doctors.find(({ id }) => id === doctorId);
    if (doctor) return { specialty, doctor };
  }
}
