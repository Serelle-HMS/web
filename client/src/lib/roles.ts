import type { Role } from '../api/types';

const HOME_PATHS: Record<Role, string> = {
  PATIENT: '/dat-lich/chuyen-khoa',
  DOCTOR: '/bac-si/lich-hen',
  ADMIN: '/admin',
};

/** Trang mặc định sau đăng nhập, cũng là nơi đưa về khi vào trang của vai trò khác. */
export function homePathFor(role: Role): string {
  return HOME_PATHS[role];
}
