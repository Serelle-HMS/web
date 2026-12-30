// Người hoàn thiện: Thịnh (SE-45). Các ticket khác chỉ gọi lại, KHÔNG đổi chữ ký hàm.

import type {
  AllergyStatus,
  AppointmentStatus,
  PaymentMethod,
  PaymentStatus,
  Prisma,
  VisitStatus,
} from '@prisma/client';
import { CLINIC_INFO } from '../../config/clinic.js';
import type { TimeSlot } from '../../config/rules.js';
import { fromDbDate } from '../time.js';

export const appointmentInclude = {
  patient: {
    select: {
      fullName: true,
      patientCode: true,
      allergyStatus: true,
      allergyNote: true,
      user: {
        select: {
          email: true,
        },
      },
    },
  },
  doctor: {
    select: {
      id: true,
      fullName: true,
      title: true,
      room: true,
      floor: true,
      specialty: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  },
  payment: {
    select: {
      method: true,
      status: true,
      invoiceNumber: true,
      paidAt: true,
      refundedAt: true,
    },
  },
  examResult: {
    select: {
      id: true,
    },
  },
} satisfies Prisma.AppointmentInclude;

export type AppointmentWithRelations = Prisma.AppointmentGetPayload<{
  include: typeof appointmentInclude;
}>;

export interface AppointmentDto {
  id: number;
  status: AppointmentStatus;
  visitStatus: VisitStatus | null;
  ticketNumber: number | null;
  date: string;
  timeSlot: TimeSlot;
  specialty: {
    id: number;
    name: string;
  };
  doctor: {
    id: number;
    fullName: string;
    title: string;
    room: string;
    floor: string;
  };
  hasInsurance: boolean;
  price: number;
  patient: {
    fullName: string;
    patientCode: string;
    email: string;
    allergyStatus: AllergyStatus;
    allergyNote: string | null;
  };
  clinic: {
    name: string;
    address: string;
  };
  payment: {
    method: PaymentMethod;
    status: PaymentStatus;
    paidAt: string;
    refundedAt: string | null;
  } | null;
  invoiceNumber: string | null;
  hasResult: boolean;
  createdAt: string;
}

export type Appointment = AppointmentDto;

export function toAppointmentDto(row: AppointmentWithRelations): Appointment {
  return {
    id: row.id,
    status:
      row.status === 'PENDING_PAYMENT' && row.holdExpiresAt <= new Date() ? 'EXPIRED' : row.status,
    visitStatus: row.visitStatus,
    ticketNumber: row.ticketNumber,
    date: fromDbDate(row.date),
    timeSlot: row.timeSlot as TimeSlot,
    specialty: {
      id: row.doctor.specialty.id,
      name: row.doctor.specialty.name,
    },
    doctor: {
      id: row.doctor.id,
      fullName: row.doctor.fullName,
      title: row.doctor.title,
      room: row.doctor.room,
      floor: row.doctor.floor,
    },
    hasInsurance: row.hasInsurance,
    price: row.price,
    patient: {
      fullName: row.patient.fullName,
      patientCode: row.patient.patientCode,
      email: row.patient.user.email,
      allergyStatus: row.patient.allergyStatus,
      allergyNote: row.patient.allergyNote,
    },
    clinic: {
      name: CLINIC_INFO.name,
      address: CLINIC_INFO.address,
    },
    payment: row.payment
      ? {
          method: row.payment.method,
          status: row.payment.status,
          paidAt: row.payment.paidAt.toISOString(),
          refundedAt: row.payment.refundedAt ? row.payment.refundedAt.toISOString() : null,
        }
      : null,
    // Mục 5.18: phiếu đã hoàn tiền không xem được hóa đơn.
    invoiceNumber: row.payment && row.payment.status === 'PAID' ? row.payment.invoiceNumber : null,
    hasResult: row.examResult !== null,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function assignTicketNumber(
  tx: Prisma.TransactionClient,
  doctorId: number,
  date: Date,
  // Giữ nguyên chữ ký hàm (SE-45); mục 5.2 không còn đếm riêng theo khung giờ nên tham số này không dùng.
  _timeSlot: TimeSlot,
): Promise<number> {
  const dateKey = fromDbDate(date);
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`p9:ticket:${doctorId}:${dateKey}`}))`;

  // Mục 5.2: đếm liên tục theo từng bác sĩ trong từng ngày, qua mọi khung giờ;
  // số của phiếu đã hủy không được cấp lại.
  const agg = await tx.appointment.aggregate({
    where: {
      doctorId,
      date,
      ticketNumber: { not: null },
    },
    _max: { ticketNumber: true },
  });

  return (agg._max.ticketNumber ?? 0) + 1;
}
