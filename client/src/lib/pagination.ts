/**
 * Dãy nút phân trang rút gọn: luôn có trang đầu, trang cuối và hai trang quanh trang hiện tại,
 * phần còn lại thay bằng dấu "…". Danh sách lớn (hàng nghìn trang) không còn kéo giãn bề ngang.
 */
export function pageWindow(page: number, totalPages: number): Array<number | 'gap'> {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  const keep = new Set<number>([1, totalPages]);
  for (let p = page - 1; p <= page + 1; p += 1) {
    if (p > 1 && p < totalPages) keep.add(p);
  }
  // Gần hai đầu thì giữ thêm vài trang để dãy luôn dài ổn định.
  if (page <= 3) for (let p = 2; p <= 4; p += 1) keep.add(p);
  if (page >= totalPages - 2) for (let p = totalPages - 3; p < totalPages; p += 1) keep.add(p);
  const sorted = [...keep].sort((a, b) => a - b);
  const out: Array<number | 'gap'> = [];
  sorted.forEach((p, idx) => {
    const prev = sorted[idx - 1];
    if (prev !== undefined && p - prev === 2) out.push(prev + 1);
    else if (prev !== undefined && p - prev > 2) out.push('gap');
    out.push(p);
  });
  return out;
}
