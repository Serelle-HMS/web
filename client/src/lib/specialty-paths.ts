import type { Organ } from '../components/glass/anatomy';

export const SPECIALTY_PATHS: Record<number, string> = {
  1: '/chuyen-khoa/tieu-hoa',
  2: '/chuyen-khoa/noi-tiet',
  3: '/chuyen-khoa/da-lieu',
  4: '/chuyen-khoa/tai-mui-hong',
  5: '/chuyen-khoa/mat',
  6: '/chuyen-khoa/than-kinh',
};

export const SPECIALTY_ORGANS: Record<number, Organ> = {
  1: 'stomach',
  2: 'thyroid',
  3: 'skin',
  4: 'ear',
  5: 'eye',
  6: 'brain',
};
