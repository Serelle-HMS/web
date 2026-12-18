import type { AllergyStatus, Gender, VisitStatus } from '@prisma/client';
import type { TimeSlot } from '../../config/rules.js';
import { PROVINCES } from '../../data/provinces.js';
import { isDoctorsPatient } from '../../lib/access.js';
import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { toSummary } from '../../lib/summary.js';
import { fromDbDate, todayVN, toDbDate } from '../../lib/time.js';

export interface PrescriptionMedicationDto {
  name: string;
  dosage: string;
  instructions: string;
}

export interface DoctorPatientHistoryItemDto {
  appointmentId: number;
  date: string;
  specialty: {
    id: number;
    name: string;
  };
  doctorName: string;
  isMine: boolean;
  summary: string;
  resultText: string;
  labResults: string | null;
  followUpDate: string | null;
  imageCount: number;
}

export interface DoctorPatientPrescriptionGroupDto {
  appointmentId: number;
  date: string;
  doctorName: string;
  items: PrescriptionMedicationDto[];
}

export interface DoctorPatientImageItemDto {
  id: number;
  name: string;
  url: string;
  size: number;
  date: string;
  appointmentId: number;
}

export interface DoctorPatientTodayAppointmentDto {
  id: number;
  ticketNumber: number | null;
  date: string;
  timeSlot: TimeSlot;
  room: string;
  specialty: {
    id: number;
    name: string;
  };
  hasInsurance: boolean;
  visitStatus: VisitStatus;
}

export interface DoctorPatientRecordDto {
  patient: {
    id: number;
    fullName: string;
    patientCode: string;
    gender: Gender;
    dateOfBirth: string;
    age: number;
    phone: string;
    email: string;
    address: string;
    allergyStatus: AllergyStatus;
    allergyNote: string | null;
  };
  latestPrescription: {
    appointmentId: number;
    date: string;
    items: PrescriptionMedicationDto[];
  } | null;
  history: DoctorPatientHistoryItemDto[];
  prescriptions: DoctorPatientPrescriptionGroupDto[];
  images: DoctorPatientImageItemDto[];
  todayAppointment: DoctorPatientTodayAppointmentDto | null;
}

export function buildPatientAddress(street: string, ward: string, provinceCode: string): string {
  const trimmedCode = provinceCode.trim();
  const provinceName =
    PROVINCES.find((province) => province.code === trimmedCode)?.name ?? trimmedCode;

  return [street, ward, provinceName]
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
    .join(', ');
}

export function calculateAgeVN(dateOfBirthYmd: string, todayYmd: string = todayVN()): number {
  const birthYear = Number(dateOfBirthYmd.slice(0, 4));
  const currentYear = Number(todayYmd.slice(0, 4));
  let age = currentYear - birthYear;

  if (todayYmd.slice(5) < dateOfBirthYmd.slice(5)) {
    age -= 1;
  }

  return Math.max(0, age);
}

export function stripFileExtension(fileName: string): string {
  return fileName.replace(/\.[^.]+$/, '');
}

export async function getDoctorPatientRecord(
  doctorId: number | null,
  patientId: number,
): Promise<DoctorPatientRecordDto> {
  if (doctorId === null) {
    throw new AppError('FORBIDDEN');
  }

  const patient = await prisma.patient.findUnique({
    where: { id: patientId },
    include: {
      user: {
        select: { email: true },
      },
    },
  });

  if (!patient) {
    throw new AppError('NOT_FOUND', 'Không tìm thấy bệnh nhân.');
  }

  const allowed = await isDoctorsPatient(doctorId, patientId);
  if (!allowed) {
    throw new AppError('FORBIDDEN', 'Bạn không có quyền xem hồ sơ bệnh nhân này.');
  }

  const todayYmd = todayVN();
  const todayDbDate = toDbDate(todayYmd);

  const [resultAppointments, examImages, todayRow] = await Promise.all([
    prisma.appointment.findMany({
      where: {
        patientId,
        examResult: { isNot: null },
      },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
      include: {
        doctor: {
          select: {
            id: true,
            title: true,
            fullName: true,
            specialty: {
              select: { id: true, name: true },
            },
          },
        },
        examResult: {
          include: {
            prescriptionItems: {
              orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
            },
          },
        },
        _count: {
          select: { examImages: true },
        },
      },
    }),
    prisma.examImage.findMany({
      where: {
        appointment: {
          patientId,
          status: 'PAID',
        },
      },
      orderBy: [{ appointment: { date: 'desc' } }, { createdAt: 'desc' }, { id: 'desc' }],
      include: {
        appointment: {
          select: { id: true, date: true },
        },
      },
    }),
    prisma.appointment.findFirst({
      where: {
        patientId,
        doctorId,
        date: todayDbDate,
        status: 'PAID',
      },
      orderBy: [{ timeSlot: 'asc' }, { id: 'asc' }],
      include: {
        doctor: {
          select: {
            room: true,
            specialty: {
              select: { id: true, name: true },
            },
          },
        },
      },
    }),
  ]);

  const dobYmd = fromDbDate(patient.dateOfBirth);

  const history: DoctorPatientHistoryItemDto[] = resultAppointments.map((row) => {
    const result = row.examResult!;
    return {
      appointmentId: row.id,
      date: fromDbDate(row.date),
      specialty: row.doctor.specialty,
      doctorName: `${row.doctor.title} ${row.doctor.fullName}`.trim(),
      isMine: row.doctorId === doctorId,
      summary: toSummary(result.resultText),
      resultText: result.resultText,
      labResults: result.labResults,
      followUpDate: result.followUpDate ? fromDbDate(result.followUpDate) : null,
      imageCount: row._count.examImages,
    };
  });

  const prescriptions: DoctorPatientPrescriptionGroupDto[] = resultAppointments
    .filter((row) => (row.examResult?.prescriptionItems.length ?? 0) > 0)
    .map((row) => ({
      appointmentId: row.id,
      date: fromDbDate(row.date),
      doctorName: `${row.doctor.title} ${row.doctor.fullName}`.trim(),
      items: row.examResult!.prescriptionItems.map((item) => ({
        name: item.name,
        dosage: item.dosage,
        instructions: item.instructions,
      })),
    }));

  const latestPrescription =
    prescriptions.length > 0
      ? {
          appointmentId: prescriptions[0].appointmentId,
          date: prescriptions[0].date,
          items: prescriptions[0].items,
        }
      : null;

  const images: DoctorPatientImageItemDto[] = examImages.map((img) => ({
    id: img.id,
    name: stripFileExtension(img.fileName),
    url: `/api/files/exam-images/${img.id}`,
    size: img.size,
    date: fromDbDate(img.appointment.date),
    appointmentId: img.appointmentId,
  }));

  const todayAppointment: DoctorPatientTodayAppointmentDto | null = todayRow
    ? {
        id: todayRow.id,
        ticketNumber: todayRow.ticketNumber,
        date: fromDbDate(todayRow.date),
        timeSlot: todayRow.timeSlot as TimeSlot,
        room: todayRow.doctor.room,
        specialty: todayRow.doctor.specialty,
        hasInsurance: todayRow.hasInsurance,
        visitStatus: todayRow.visitStatus ?? 'WAITING',
      }
    : null;

  return {
    patient: {
      id: patient.id,
      fullName: patient.fullName,
      patientCode: patient.patientCode,
      gender: patient.gender,
      dateOfBirth: dobYmd,
      age: calculateAgeVN(dobYmd, todayYmd),
      phone: patient.phone,
      email: patient.user.email,
      address: buildPatientAddress(patient.street, patient.ward, patient.provinceCode),
      allergyStatus: patient.allergyStatus,
      allergyNote: patient.allergyNote,
    },
    latestPrescription,
    history,
    prescriptions,
    images,
    todayAppointment,
  };
}
