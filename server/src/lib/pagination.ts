import { PAGE_SIZE } from '../config/rules.js';

export const DEFAULT_PAGE_SIZE = PAGE_SIZE;

export interface PaginatedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export function parsePage(rawPage: unknown): number {
  const parsed = Number(rawPage);
  if (!Number.isInteger(parsed) || parsed < 1) {
    return 1;
  }
  return parsed;
}

export function getPaginationSkipTake(page: number, pageSize = DEFAULT_PAGE_SIZE) {
  return {
    skip: (page - 1) * pageSize,
    take: pageSize,
  };
}

export function paginateResponse<T>(
  items: T[],
  page: number,
  total: number,
  pageSize = DEFAULT_PAGE_SIZE,
): PaginatedResult<T> {
  return {
    items,
    page,
    pageSize,
    total,
  };
}

export const paginate = paginateResponse;
