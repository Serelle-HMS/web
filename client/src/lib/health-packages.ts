import { queryOptions } from '@tanstack/react-query';
import { api } from '../api/client';

export const PACKAGE_CONSULTATION_PHOTO = '/images/packages/consultation-hero.webp';

export type HealthPackage = {
  slug: string;
  name: string;
  description: string;
  audience: string;
  items: string[];
  specialties: string[];
  price: number | null;
  photo: string;
  originalPhoto: { src: string; width: number };
};

export const healthPackagesQuery = queryOptions({
  queryKey: ['health-packages'],
  queryFn: ({ signal }) => api.get<HealthPackage[]>('/api/health-packages', { signal }),
  staleTime: 60000,
});

export function packagePath(slug: string) {
  return '/goi-kham/' + slug;
}

export function formatServicePrice(price: number) {
  return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(price) + ' ₫';
}
