import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../test/render';
import { AdminLayout, DoctorLayout, PublicOrPatientLayout } from './Layouts';

describe('client/src/pages/Layouts.tsx', () => {
  it('Trang chủ (/) dùng chế độ màu Light của Figma', () => {
    const { container } = renderWithProviders(<PublicOrPatientLayout />, {
      route: '/',
    });

    expect(container.querySelector('[data-mode="light"]')).toBeInTheDocument();
  });

  it('các trang khác dùng chế độ Sáng mặc định, không gắn data-mode', () => {
    const { container } = renderWithProviders(<PublicOrPatientLayout />, {
      route: '/bai-viet',
    });

    expect(container.querySelector('[data-mode]')).not.toBeInTheDocument();
  });
});

describe('thanh trên cùng của cổng bác sĩ và admin', () => {
  beforeEach(() => {
    // 01:45 UTC là 08:45 sáng Thứ Hai 21/12/2026 ở Việt Nam.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-21T01:45:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    ['bác sĩ', <DoctorLayout key="d" />, '/bac-si/lich-hen'],
    ['admin', <AdminLayout key="a" />, '/admin'],
  ])('cổng %s hiện giờ và ngày thay cho tên trang', (_name, layout, route) => {
    const { container } = renderWithProviders(layout, { route });

    const left = container.querySelector('.doctor-topbar__left');
    expect(left).toHaveTextContent(/^08:45 · Thứ Hai, 21\/12\/2026$/);
  });
});
