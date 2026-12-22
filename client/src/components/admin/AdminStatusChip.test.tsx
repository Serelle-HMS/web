import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AdminStatusChip } from './AdminStatusChip';

describe('client/src/components/admin/AdminStatusChip.tsx', () => {
  it.each([
    ['success', 'Hoạt động', 'text-success-text'],
    ['danger', 'Đã khóa', 'text-danger-text'],
    ['neutral', 'Chờ khám', 'text-admin-accent'],
    ['cancelled', 'Đã hủy', 'text-admin-trend-down-text'],
  ] as const)('tone %s dùng đúng màu', (tone, label, colorClass) => {
    render(<AdminStatusChip tone={tone}>{label}</AdminStatusChip>);

    expect(screen.getByText(label)).toHaveClass(colorClass);
  });
});
