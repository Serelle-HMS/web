import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AdminChangeChip } from './AdminChangeChip';

describe('client/src/components/admin/AdminChangeChip.tsx', () => {
  it.each([
    ['up', '+5,1%', '+5,1% ▲', 'text-admin-trend-up-text'],
    ['down', '−8,5%', '−8,5% ▼', 'text-admin-trend-down-text'],
  ] as const)('chip %s có mũi tên và màu tương ứng', (tone, text, shown, colorClass) => {
    const { container } = render(<AdminChangeChip tone={tone}>{text}</AdminChangeChip>);

    expect(container).toHaveTextContent(shown);
    expect(container.firstElementChild).toHaveClass(colorClass);
    expect(screen.getByText(/[▲▼]/)).toHaveAttribute('aria-hidden', 'true');
  });

  it('chip trung tính và chip tỷ lệ (arrow={false}) không có mũi tên', () => {
    const { container } = render(
      <>
        <AdminChangeChip tone="neutral">6 khoa</AdminChangeChip>
        <AdminChangeChip tone="up" arrow={false}>
          99,9%
        </AdminChangeChip>
      </>,
    );

    expect(container).not.toHaveTextContent(/[▲▼]/);
  });
});
