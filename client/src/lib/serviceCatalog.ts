import type { Specialty } from '../api/types';
import { schedulePath } from './clinicDoctors';
import { packagePath, type HealthPackage } from './health-packages';
import { normalizeSearchText } from './normalizeSearchText';
import { specialtyPhoto } from './specialty-paths';

export const serviceTypes = [
  { value: 'all', label: 'Tất cả' },
  { value: 'package', label: 'Gói khám sức khỏe' },
  { value: 'specialty', label: 'Khám chuyên khoa' },
] as const;

export type ServiceType = (typeof serviceTypes)[number]['value'];

type CatalogCardContent = {
  to: string;
  photo: string;
  name: string;
  description: string;
  specialties: readonly string[];
  searchText: string;
};

export type CatalogService = CatalogCardContent &
  ({ type: 'package'; price: number | null } | { type: 'specialty'; price: number });

export function packageService({
  slug,
  photo,
  name,
  description,
  audience,
  specialties,
  items,
  price,
}: HealthPackage): CatalogService {
  return {
    type: 'package',
    to: packagePath(slug),
    photo,
    name,
    description,
    specialties,
    price,
    searchText: normalizeSearchText(
      [name, description, audience, ...specialties, ...items].join(' '),
    ),
  };
}

export function specialtyService({
  id,
  name,
  shortDescription,
  price,
  scope,
}: Specialty): CatalogService {
  return {
    type: 'specialty',
    to: schedulePath(id),
    photo: specialtyPhoto(id),
    name,
    description: shortDescription,
    specialties: [name],
    price,
    searchText: normalizeSearchText([name, shortDescription, ...scope].join(' ')),
  };
}
