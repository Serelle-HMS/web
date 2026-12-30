import { screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import type { Appointment } from '../api/types';
import { renderWithProviders } from '../test/render';
import { BookingTicketPage } from './BookingPaymentPages';

it('báo lỗi SMTP rồi hiển thị đúng kết quả khi bệnh nhân gửi lại', async () => {
  let attempts = 0;
  const { user } = renderWithProviders(<BookingTicketPage />, {
    route: '/phieu-kham/15',
    path: '/phieu-kham/:id',
    api: {
      'GET /api/appointments/15': {
        body: {
          id: 15,
          status: 'PAID',
          visitStatus: 'WAITING',
          ticketNumber: 1,
          date: '2026-12-31',
          timeSlot: '07:00',
          price: 150000,
          hasInsurance: false,
          patient: {
            fullName: 'Bệnh nhân mẫu',
            patientCode: 'BN000001',
            email: 'demo@serelle.test',
            allergyStatus: 'NONE',
            allergyNote: null,
          },
          specialty: { id: 1, name: 'Tiêu hóa' },
          doctor: { id: 1, title: 'BS.', fullName: 'Bác sĩ mẫu', room: '101', floor: '1' },
          clinic: { name: 'SERELLE', address: 'Cơ sở mẫu' },
          payment: {
            status: 'PAID',
            method: 'QR',
            paidAt: '2026-12-30T02:00:00.000Z',
            refundedAt: null,
          },
          hasResult: false,
          invoiceNumber: null,
          createdAt: '2026-12-30T01:55:00.000Z',
        } satisfies Appointment,
      },
      'POST /api/appointments/15/send-reminder': () => ({
        body: ++attempts === 1 ? { status: 'failed', sent: false } : { status: 'sent', sent: true },
      }),
    },
  });

  const button = await screen.findByRole('button', { name: 'Gửi email nhắc' });
  await user.click(button);
  expect(await screen.findByText('Chưa gửi được email nhắc')).toBeInTheDocument();
  expect(screen.queryByText('Máy chủ thư đã nhận email nhắc lịch')).not.toBeInTheDocument();
  await user.click(button);
  expect(await screen.findByText('Máy chủ thư đã nhận email nhắc lịch')).toBeInTheDocument();
});
