import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AdminPagination } from './AdminPagination';

const pageNames = () =>
  within(screen.getByRole('navigation', { name: 'Phân trang' })).getByRole('list').textContent;

describe('client/src/components/admin/AdminPagination.tsx', () => {
  it('ghi khoảng dòng và tổng số theo kiểu Việt Nam', () => {
    render(
      <AdminPagination
        page={1}
        pageSize={8}
        total={18468}
        itemLabel="tài khoản bệnh nhân"
        onPageChange={vi.fn()}
      />,
    );

    expect(screen.getByText('Hiển thị 1–8 trên 18.468 tài khoản bệnh nhân')).toBeInTheDocument();
    expect(pageNames()).toBe('123…2.309');
    expect(screen.getByRole('button', { name: 'Trang trước' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Trang 1' })).toHaveAttribute('aria-current', 'page');
  });

  it.each([
    [1, 12, '12'],
    [3, 100, '1234…13'],
    [6, 100, '1…567…13'],
    [13, 100, '1…111213'],
    [3, 40, '12345'],
  ])('trang %i trên %i dòng hiện các số trang %s', (page, total, expected) => {
    render(
      <AdminPagination
        page={page}
        pageSize={8}
        total={total}
        itemLabel="bản ghi"
        onPageChange={vi.fn()}
      />,
    );

    expect(pageNames()).toBe(expected);
  });

  it('trang cuối ghi đúng dòng cuối và khóa nút sau', () => {
    render(
      <AdminPagination
        page={2}
        pageSize={8}
        total={12}
        itemLabel="bác sĩ"
        onPageChange={vi.fn()}
      />,
    );

    expect(screen.getByText('Hiển thị 9–12 trên 12 bác sĩ')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Trang sau' })).toBeDisabled();
  });

  it('báo trang mới khi bấm số trang và nút trước, sau', async () => {
    const onPageChange = vi.fn();
    render(
      <AdminPagination
        page={2}
        pageSize={8}
        total={40}
        itemLabel="bản ghi"
        onPageChange={onPageChange}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Trang 4' }));
    await userEvent.click(screen.getByRole('button', { name: 'Trang trước' }));
    await userEvent.click(screen.getByRole('button', { name: 'Trang sau' }));

    expect(onPageChange.mock.calls).toEqual([[4], [1], [3]]);
  });

  it('không có dòng nào thì không hiện thanh phân trang', () => {
    const { container } = render(
      <AdminPagination
        page={1}
        pageSize={8}
        total={0}
        itemLabel="bản ghi"
        onPageChange={vi.fn()}
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});
