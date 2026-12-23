export function paginate<T>(items: readonly T[], value: string | null, pageSize: number) {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const requested = Number(value);
  const page = Number.isSafeInteger(requested) ? Math.min(Math.max(1, requested), totalPages) : 1;
  return { page, totalPages, items: items.slice((page - 1) * pageSize, page * pageSize) };
}
