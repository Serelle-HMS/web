import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MOCK_APPOINTMENT } from '../api/mocks/appointment.mock';
import type { User } from '../api/types';
import { apiError, requestBodies } from '../test/mockApi';
import { renderWithProviders } from '../test/render';
import { PaymentPage } from './PaymentPage';

const user: User = {
  id: 1,
  email: 'patient@example.com',
  role: 'PATIENT',
  fullName: 'Nguyễn An',
  avatarUrl: null,
  hasProfile: true,
};
const pending = {
  ...MOCK_APPOINTMENT,
  status: 'PENDING_PAYMENT' as const,
  payment: null,
  ticketNumber: null,
  invoiceNumber: null,
};
const info = {
  amount: 150000,
  bankName: 'Ngân hàng',
  accountNumber: '123456789',
  accountName: 'SERELLE',
  transferContent: 'SERELLE BN000001',
};

describe('PaymentPage', () => {
  it('pays with the chosen method and opens the paid ticket', async () => {
    const { user: actor, fetchMock } = renderWithProviders(<PaymentPage />, {
      route: '/dat-lich/thanh-toan/1',
      path: '/dat-lich/thanh-toan/:id',
      authUser: user,
      api: {
        'GET /api/appointments/1': { body: pending },
        'GET /api/appointments/1/payment-info': { body: info },
        'POST /api/appointments/1/pay': { body: MOCK_APPOINTMENT },
      },
    });
    await actor.click(await screen.findByLabelText('Ví điện tử'));
    expect(screen.getByText('Ví SERELLE Pay (demo)')).toBeInTheDocument();
    await actor.click(screen.getByRole('button', { name: 'Sao chép số tài khoản' }));
    expect(await navigator.clipboard.readText()).toBe('123456789');
    await actor.click(screen.getByRole('button', { name: 'Tôi đã thanh toán' }));
    expect(await screen.findByTestId('location')).toHaveTextContent('/phieu-kham/1');
    expect(requestBodies(fetchMock, 'POST /api/appointments/1/pay')).toEqual([
      { method: 'EWALLET' },
    ]);
  });

  it('locks payment when the server says the slot has passed', async () => {
    const { user: actor } = renderWithProviders(<PaymentPage />, {
      route: '/dat-lich/thanh-toan/1',
      path: '/dat-lich/thanh-toan/:id',
      authUser: user,
      api: {
        'GET /api/appointments/1': { body: pending },
        'GET /api/appointments/1/payment-info': { body: info },
        'POST /api/appointments/1/pay': apiError(409, 'SLOT_PASSED'),
      },
    });
    await actor.click(await screen.findByRole('button', { name: 'Tôi đã thanh toán' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tôi đã thanh toán' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Hủy phiếu' })).toBeDisabled();
  });
});
