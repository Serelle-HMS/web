// Chỉ cho phép đường dẫn hồ sơ chính thức đã nhập từ dữ liệu dự án.
export function officialProfileUrl(url?: string | null) {
  return url && /^https:\/\/tamanhhospital\.vn\/chuyen-gia\/[a-z0-9-]+\/$/.test(url)
    ? url
    : undefined;
}
