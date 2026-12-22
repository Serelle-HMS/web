import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AdminEmptyState } from './AdminEmptyState';

describe('client/src/components/admin/AdminEmptyState.tsx', () => {
  it('hiện tiêu đề, câu phụ và nút hành động', () => {
    render(
      <AdminEmptyState
        icon={<svg />}
        title="Không tìm thấy tài khoản"
        description="Thử tìm bằng họ tên hoặc email bác sĩ."
        action={<button>Xóa tìm kiếm</button>}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Không tìm thấy tài khoản' })).toBeInTheDocument();
    expect(screen.getByText('Thử tìm bằng họ tên hoặc email bác sĩ.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Xóa tìm kiếm' })).toBeInTheDocument();
  });
});
