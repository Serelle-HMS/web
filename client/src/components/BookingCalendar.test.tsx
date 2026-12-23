import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BookingCalendar } from './BookingCalendar';

afterEach(() => vi.useRealTimers());

describe('BookingCalendar', () => {
  it('only enables weekdays from today through 30 days ahead, including across months', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date('2026-12-22T02:00:00Z'));
    const onChange = vi.fn();
    const actor = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<BookingCalendar value={null} onChange={onChange} />);
    expect(screen.getByRole('button', { name: '21/12/2026' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '26/12/2026' })).toBeDisabled();
    await actor.click(screen.getByRole('button', { name: '22/12/2026 (hôm nay)' }));
    expect(onChange).toHaveBeenCalledWith('2026-12-22');
    await actor.click(screen.getByRole('button', { name: 'Tháng sau' }));
    expect(screen.getByRole('button', { name: '21/01/2027' })).toBeEnabled();
    expect(screen.getByRole('button', { name: '22/01/2027' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Tháng sau' })).toBeDisabled();
  });
});
