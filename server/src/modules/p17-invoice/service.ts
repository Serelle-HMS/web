import type { PaymentMethod } from '@prisma/client';
import { CLINIC_INFO } from '../../config/clinic.js';
import { formatDateVN, formatTimeSlotVN } from '../../lib/email.js';
import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { fromDbDate, todayVN } from '../../lib/time.js';
import { renderInvoicePdfBuffer } from './pdf.js';

export interface InvoiceItemDto {
  description: string;
  amount: number;
}

export interface InvoiceDto {
  invoiceNumber: string;
  issuedDate: string;
  seller: {
    name: string;
    address: string;
    email: string;
  };
  buyer: {
    fullName: string;
    patientCode: string;
    email: string;
  };
  paymentMethod: PaymentMethod;
  items: InvoiceItemDto[];
  total: number;
}

export function buildInvoiceItemDescription(params: {
  specialtyName: string;
  ticketNumber: number | null;
  room: string;
  doctorTitle: string;
  doctorName: string;
  dateYmd: string;
  timeSlot: string;
}): string {
  const doctorDisplay = `${params.doctorTitle} ${params.doctorName}`.trim();
  const ticketDisplay = params.ticketNumber !== null ? `STT #${params.ticketNumber}` : 'STT —';
  return `Khám chuyên khoa ${params.specialtyName} — ${ticketDisplay} · ${params.room} · ${doctorDisplay} · ${formatDateVN(params.dateYmd)} (${formatTimeSlotVN(params.timeSlot)})`;
}

export async function getAppointmentInvoice(
  patientId: number | null,
  appointmentId: number,
): Promise<InvoiceDto> {
  const appointment = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    select: {
      id: true,
      patientId: true,
      status: true,
      date: true,
      timeSlot: true,
      ticketNumber: true,
      patient: {
        select: {
          fullName: true,
          patientCode: true,
          user: {
            select: {
              email: true,
            },
          },
        },
      },
      doctor: {
        select: {
          fullName: true,
          title: true,
          room: true,
          specialty: {
            select: {
              name: true,
            },
          },
        },
      },
      payment: {
        select: {
          method: true,
          status: true,
          amount: true,
          invoiceNumber: true,
          paidAt: true,
        },
      },
    },
  });

  if (!appointment) {
    throw new AppError('NOT_FOUND');
  }

  if (patientId === null || appointment.patientId !== patientId) {
    throw new AppError('FORBIDDEN');
  }

  // Mục 5.18: Chỉ phiếu đã thanh toán (chưa hoàn tiền) mới có hóa đơn.
  if (
    appointment.status !== 'PAID' ||
    !appointment.payment ||
    appointment.payment.status !== 'PAID'
  ) {
    throw new AppError('NOT_FOUND', 'Phiếu khám chưa có hóa đơn hoặc đã được hoàn tiền.');
  }

  const description = buildInvoiceItemDescription({
    specialtyName: appointment.doctor.specialty.name,
    ticketNumber: appointment.ticketNumber,
    room: appointment.doctor.room,
    doctorTitle: appointment.doctor.title,
    doctorName: appointment.doctor.fullName,
    dateYmd: fromDbDate(appointment.date),
    timeSlot: appointment.timeSlot,
  });

  return {
    invoiceNumber: appointment.payment.invoiceNumber,
    issuedDate: todayVN(appointment.payment.paidAt),
    seller: {
      name: CLINIC_INFO.name,
      address: CLINIC_INFO.address,
      email: CLINIC_INFO.email,
    },
    buyer: {
      fullName: appointment.patient.fullName,
      patientCode: appointment.patient.patientCode,
      email: appointment.patient.user.email,
    },
    paymentMethod: appointment.payment.method,
    items: [
      {
        description,
        amount: appointment.payment.amount,
      },
    ],
    total: appointment.payment.amount,
  };
}

export async function getAppointmentInvoicePdf(
  patientId: number | null,
  appointmentId: number,
): Promise<{ fileName: string; buffer: Buffer }> {
  const invoice = await getAppointmentInvoice(patientId, appointmentId);
  const buffer = await renderInvoicePdfBuffer(invoice);
  return {
    fileName: `${invoice.invoiceNumber}.pdf`,
    buffer,
  };
}
