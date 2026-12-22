import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../test/render';
import { PublicOrPatientLayout } from './Layouts';

describe('client/src/pages/Layouts.tsx', () => {
  it('Trang chủ (/) dùng chế độ Sáng mặc định đồng nhất với các trang khác', () => {
    const { container } = renderWithProviders(<PublicOrPatientLayout fullBleed />, {
      route: '/',
    });

    expect(container.querySelector('[data-mode]')).not.toBeInTheDocument();
  });

  it('các trang khác dùng chế độ Sáng mặc định, không gắn data-mode', () => {
    const { container } = renderWithProviders(<PublicOrPatientLayout fullBleed />, {
      route: '/bai-viet',
    });

    expect(container.querySelector('[data-mode]')).not.toBeInTheDocument();
  });
});
