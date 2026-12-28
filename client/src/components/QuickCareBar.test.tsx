import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../test/render';
import { QuickCareBar } from './QuickCareBar';

describe('client/src/components/QuickCareBar.tsx', () => {
  it('có ba lối tắt: đặt lịch, hướng dẫn đặt lịch và liên hệ', () => {
    renderWithProviders(<QuickCareBar />, { route: '/' });
    const nav = screen.getByRole('navigation', { name: 'Tiện ích khám bệnh' });
    expect(
      Array.from(nav.querySelectorAll('a'), (a) => [a.textContent, a.getAttribute('href')]),
    ).toEqual([
      ['Đặt lịch hẹn', '/dat-lich/chuyen-khoa'],
      ['Hướng dẫn đặt lịch', '/huong-dan-dat-lich'],
      ['Liên hệ', '/#sr-lien-he'],
    ]);
  });
});
