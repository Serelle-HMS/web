import { queryOptions } from '@tanstack/react-query';
import { api, ApiError } from '../api/client';
import previewPackages from './fixtures/health-packages.json';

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
  queryFn: async ({ signal }): Promise<HealthPackage[]> => {
    try {
      return await api.get<HealthPackage[]>('/api/health-packages', { signal });
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 404) throw error;
      return previewPackages;
    }
  },
  staleTime: 60000,
});

export function packagePath(slug: string) {
  return '/goi-kham/' + slug;
}

export function formatServicePrice(price: number) {
  return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(price) + ' ₫';
}
