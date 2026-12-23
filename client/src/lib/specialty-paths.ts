import home from './home-content.json';

export const SPECIALTY_PATHS: Record<number, string> = {
  1: '/chuyen-khoa/tieu-hoa',
  2: '/chuyen-khoa/noi-tiet',
  3: '/chuyen-khoa/da-lieu',
  4: '/chuyen-khoa/tai-mui-hong',
  5: '/chuyen-khoa/mat',
  6: '/chuyen-khoa/than-kinh',
};

export function specialtyIconCode(name: string) {
  return home.specialties.find((entry) => entry.name === name)?.id;
}

export function specialtyPhoto(id: number) {
  const slug = SPECIALTY_PATHS[id]?.split('/').pop() ?? 'specialties';
  return '/images/care/' + slug + '.webp';
}
