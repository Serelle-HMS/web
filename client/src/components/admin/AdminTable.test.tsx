import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AdminTable, type AdminColumn } from './AdminTable';

interface Row {
  id: number;
  name: string;
  code: string;
}

const COLUMNS: AdminColumn<Row>[] = [
  { key: 'name', header: 'Người bệnh', sortable: true, render: (row) => row.name },
  { key: 'code', header: 'Mã BN', width: 88, sortable: true, render: (row) => row.code },
  { key: 'action', header: 'Thao tác', hideHeader: true, render: () => <button>Khóa</button> },
];

const ROWS: Row[] = [
  { id: 1, name: 'Nguyễn Thị Hoa', code: 'BN000001' },
  { id: 2, name: 'Trần Văn Minh', code: 'BN000002' },
];

describe('client/src/components/admin/AdminTable.tsx', () => {
  it('hiện tiêu đề cột và mỗi dòng dữ liệu', () => {
    render(<AdminTable label="Tài khoản" columns={COLUMNS} rows={ROWS} rowKey={(row) => row.id} />);

    const table = screen.getByRole('table', { name: 'Tài khoản' });
    expect(within(table).getAllByRole('columnheader')).toHaveLength(3);
    expect(within(table).getAllByRole('row')).toHaveLength(3);
    expect(within(table).getByRole('row', { name: /Trần Văn Minh BN000002/ })).toBeInTheDocument();
  });

  it('cột sắp xếp được báo aria-sort và gọi onSortChange khi bấm tiêu đề', async () => {
    const onSortChange = vi.fn();
    render(
      <AdminTable
        label="Tài khoản"
        columns={COLUMNS}
        rows={ROWS}
        rowKey={(row) => row.id}
        sort={{ key: 'code', direction: 'desc' }}
        onSortChange={onSortChange}
      />,
    );

    expect(screen.getByRole('columnheader', { name: 'Mã BN' })).toHaveAttribute(
      'aria-sort',
      'descending',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Người bệnh' }));

    expect(onSortChange).toHaveBeenCalledWith('name');
  });

  it('không có onSortChange thì tiêu đề không phải nút bấm', () => {
    render(<AdminTable label="Tài khoản" columns={COLUMNS} rows={ROWS} rowKey={(row) => row.id} />);

    expect(screen.queryByRole('button', { name: 'Người bệnh' })).not.toBeInTheDocument();
  });
});
