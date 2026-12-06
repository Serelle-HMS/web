// Chặn mọi thao tác xóa dữ liệu nếu database không phải database test.
export function assertTestDatabaseUrl(rawUrl: string | undefined): string {
  if (!rawUrl) {
    throw new Error(
      'Chưa có database test. Đặt DATABASE_URL trong .env (test tự dùng tên database + "_test") hoặc đặt TEST_DATABASE_URL.',
    );
  }
  const name = decodeURIComponent(new URL(rawUrl).pathname.slice(1));
  if (!/^[A-Za-z0-9_]+_test$/.test(name)) {
    throw new Error(
      `Từ chối chạy test trên database "${name}". Tên database test phải kết thúc bằng "_test".`,
    );
  }
  return name;
}
