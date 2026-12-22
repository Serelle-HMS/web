import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AdminSegmentedFilter } from './AdminSegmentedFilter';

const OPTIONS = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'ACTIVE', label: 'Hoạt động' },
  { value: 'LOCKED', label: 'Đã khóa' },
];

describe('client/src/components/admin/AdminSegmentedFilter.tsx', () => {
  it('đánh dấu lựa chọn hiện tại và báo lựa chọn mới khi bấm', async () => {
    const onChange = vi.fn();
    render(
      <AdminSegmentedFilter label="Trạng thái" options={OPTIONS} value="ALL" onChange={onChange} />,
    );

    expect(screen.getByRole('group', { name: 'Trạng thái' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tất cả' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Đã khóa' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );

    await userEvent.click(screen.getByRole('button', { name: 'Đã khóa' }));

    expect(onChange).toHaveBeenCalledWith('LOCKED');
  });
});
