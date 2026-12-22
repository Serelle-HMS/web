import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AdminButton } from './AdminButton';

describe('client/src/components/admin/AdminButton.tsx', () => {
  it('mặc định là nút thường (không gửi form) và nhận onClick', async () => {
    const onClick = vi.fn();
    render(<AdminButton onClick={onClick}>Khóa</AdminButton>);

    const button = screen.getByRole('button', { name: 'Khóa' });
    expect(button).toHaveAttribute('type', 'button');
    await userEvent.click(button);

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('đang xử lý thì khóa nút và đổi chữ', () => {
    render(<AdminButton isLoading>Lưu thay đổi</AdminButton>);

    expect(screen.getByRole('button', { name: 'Đang xử lý...' })).toBeDisabled();
  });
});
