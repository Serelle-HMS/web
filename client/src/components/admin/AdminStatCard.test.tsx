import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AdminStatCard } from './AdminStatCard';

describe('client/src/components/admin/AdminStatCard.tsx', () => {
  it('hiện nhãn, số và chip đi kèm', () => {
    render(
      <AdminStatCard
        label="Tổng bệnh nhân"
        value="18.468"
        chip={<span>+2,7%</span>}
        icon={<svg data-testid="icon" />}
      />,
    );

    expect(screen.getByRole('group', { name: 'Tổng bệnh nhân' })).toHaveTextContent(
      'Tổng bệnh nhân18.468+2,7%',
    );
    expect(screen.getByTestId('icon').parentElement).toHaveAttribute('aria-hidden', 'true');
  });
});
