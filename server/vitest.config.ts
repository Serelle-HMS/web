import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Nạp ../.env (nếu có). Biến đã có sẵn trong môi trường (ví dụ trên CI) không bị ghi đè.
const rootEnvFile = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(rootEnvFile)) {
  process.loadEnvFile(rootEnvFile);
}

// Database test: TEST_DATABASE_URL nếu có, nếu không thì lấy DATABASE_URL và thêm hậu tố _test vào tên database.
function resolveTestDatabaseUrl(): string | undefined {
  if (process.env.TEST_DATABASE_URL) return process.env.TEST_DATABASE_URL;
  if (!process.env.DATABASE_URL) return undefined;
  const url = new URL(process.env.DATABASE_URL);
  url.pathname = `${url.pathname.replace(/\/$/, '')}_test`;
  return url.toString();
}

const testDatabaseUrl = resolveTestDatabaseUrl();
if (testDatabaseUrl) {
  // global-setup.ts chạy trong tiến trình chính và đọc biến này.
  process.env.SERELLE_TEST_DATABASE_URL = testDatabaseUrl;
}

const sharedEnv = {
  NODE_ENV: 'test',
  TZ: 'Asia/Ho_Chi_Minh',
  JWT_SECRET: process.env.JWT_SECRET || 'serelle-test-secret',
};

export default defineConfig({
  test: {
    environment: 'node',
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['src/**/*.test.ts'],
          exclude: ['src/**/*.api.test.ts'],
          // Unit test không được dùng database; truy vấn nhầm sẽ lỗi ngay thay vì chạm vào database thật.
          env: {
            ...sharedEnv,
            DATABASE_URL: 'postgresql://unit-test@127.0.0.1:1/unit_test_khong_dung_database',
          },
        },
      },
      {
        extends: true,
        test: {
          name: 'api',
          include: ['src/**/*.api.test.ts'],
          env: { ...sharedEnv, DATABASE_URL: testDatabaseUrl ?? '' },
          globalSetup: ['./src/test/global-setup.ts'],
          setupFiles: ['./src/test/setup-api.ts'],
          // Mọi file test API dùng chung một database nên phải chạy lần lượt.
          fileParallelism: false,
          testTimeout: 20_000,
          hookTimeout: 60_000,
        },
      },
    ],
  },
});
