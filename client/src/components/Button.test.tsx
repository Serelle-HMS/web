import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './Button';

describe('client/src/components/Button.tsx', () => {
  it('hiển thị đúng nội dung chữ bên trong', () => {
    render(<Button>Đặt lịch khám</Button>);

    expect(screen.getByRole('button', { name: 'Đặt lịch khám' })).toBeInTheDocument();
  });

  it('hiển thị "Đang xử lý..." và vô hiệu hóa nút khi isLoading là true', () => {
    render(<Button isLoading>Đặt lịch khám</Button>);

    const button = screen.getByRole('button', { name: 'Đang xử lý...' });
    expect(button).toBeInTheDocument();
    expect(button).toBeDisabled();
  });

  it('gọi onClick khi bấm và không gọi khi nút bị disabled', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    const { rerender } = render(<Button onClick={onClick}>Xác nhận</Button>);
    await user.click(screen.getByRole('button', { name: 'Xác nhận' }));
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <Button onClick={onClick} disabled>
        Xác nhận
      </Button>,
    );
    const disabledButton = screen.getByRole('button', { name: 'Xác nhận' });
    expect(disabledButton).toBeDisabled();
    await user.click(disabledButton);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
