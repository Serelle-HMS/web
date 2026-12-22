import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AdminConfirmDialog } from './AdminConfirmDialog';

function renderDialog(props: { open?: boolean; isLoading?: boolean } = {}) {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();
  render(
    <AdminConfirmDialog
      open={props.open ?? true}
      isLoading={props.isLoading}
      title="Khóa tài khoản này?"
      confirmLabel="Khóa tài khoản"
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      Hồ sơ khám đã lưu không bị xóa.
    </AdminConfirmDialog>,
  );
  return { onConfirm, onCancel, user: userEvent.setup() };
}

describe('client/src/components/admin/AdminConfirmDialog.tsx', () => {
  it('đóng thì không hiện gì', () => {
    renderDialog({ open: false });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('hiện câu hỏi, đặt con trỏ ở nút Hủy và xác nhận khi bấm nút chính', async () => {
    const { onConfirm, onCancel, user } = renderDialog();

    const dialog = screen.getByRole('dialog', { name: 'Khóa tài khoản này?' });
    expect(dialog).toHaveTextContent('Hồ sơ khám đã lưu không bị xóa.');
    expect(screen.getByRole('button', { name: 'Hủy' })).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Khóa tài khoản' }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('hủy bằng nút Hủy, nút đóng, phím Escape hoặc bấm ra ngoài', async () => {
    const { onCancel, user } = renderDialog();

    await user.click(screen.getByRole('button', { name: 'Hủy' }));
    await user.click(screen.getByRole('button', { name: 'Đóng hộp thoại' }));
    await user.keyboard('{Escape}');
    await user.click(screen.getByTestId('admin-dialog-scrim'));

    expect(onCancel).toHaveBeenCalledTimes(4);
  });

  it('đang xử lý thì khóa nút và không đóng được', async () => {
    const { onConfirm, onCancel, user } = renderDialog({ isLoading: true });

    expect(screen.getByRole('button', { name: 'Đang xử lý...' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Hủy' })).toBeDisabled();
    await user.keyboard('{Escape}');
    await user.click(screen.getByTestId('admin-dialog-scrim'));

    expect(onCancel).not.toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
