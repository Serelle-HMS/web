import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AdminPeriodSelect } from './AdminPeriodSelect';

describe('AdminPeriodSelect', () => {
  it('hiện kỳ đang chọn và báo kỳ mới', async () => {
    const onChange = vi.fn();
    render(
      <AdminPeriodSelect
        ariaLabel="Chọn kỳ"
        options={[
          { value: 'WEEK', label: 'Tuần này' },
          { value: 'MONTH', label: 'Tháng này' },
        ]}
        value="WEEK"
        onChange={onChange}
      />,
    );

    const select = screen.getByRole('combobox', { name: 'Chọn kỳ' });
    expect(select).toHaveValue('WEEK');
    await userEvent.setup().selectOptions(select, 'Tháng này');

    expect(onChange).toHaveBeenCalledWith('MONTH');
  });
});
