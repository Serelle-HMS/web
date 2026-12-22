import { useSetAccountLocked } from '../../api/useSetAccountLocked';
import { useToast } from '../Toast';
import { AdminConfirmDialog } from './AdminConfirmDialog';

export interface LockTarget {
  userId: number;
  /** Tên hiển thị trong câu xác nhận. */
  name: string;
  /** true: đang hoạt động, hộp hỏi khóa; false: hộp hỏi mở khóa. */
  isActive: boolean;
}

/** Hộp xác nhận khóa, mở khóa tài khoản dùng chung cho A3 và A5. */
export function LockAccountDialog({
  target,
  onClose,
}: {
  target: LockTarget | null;
  onClose: () => void;
}) {
  const { showToast } = useToast();
  const setLocked = useSetAccountLocked();
  const locking = target?.isActive ?? true;

  const confirm = () => {
    if (!target) return;
    setLocked.mutate(
      { userId: target.userId, locked: target.isActive },
      {
        onSuccess: onClose,
        onError: (error) => {
          showToast({ tone: 'error', title: 'Có lỗi xảy ra', description: error.message });
          onClose();
        },
      },
    );
  };

  return (
    <AdminConfirmDialog
      open={target !== null}
      title={locking ? 'Khóa tài khoản này?' : 'Mở khóa tài khoản này?'}
      confirmLabel={locking ? 'Khóa tài khoản' : 'Mở khóa'}
      tone={locking ? 'danger' : 'primary'}
      isLoading={setLocked.isPending}
      onConfirm={confirm}
      onCancel={onClose}
    >
      {locking
        ? `${target?.name} sẽ không đăng nhập được cho đến khi được mở khóa. Hồ sơ khám đã lưu không bị xóa.`
        : `${target?.name} sẽ đăng nhập lại được.`}
    </AdminConfirmDialog>
  );
}
