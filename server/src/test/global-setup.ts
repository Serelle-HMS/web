import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { PrismaClient } from '@prisma/client';
import { assertTestDatabaseUrl } from './test-database-url.js';

const repoRoot = fileURLToPath(new URL('../../../', import.meta.url));

export default async function globalSetup(): Promise<void> {
  const url = process.env.SERELLE_TEST_DATABASE_URL;
  const dbName = assertTestDatabaseUrl(url);

  const adminUrl = new URL(url!);
  adminUrl.pathname = '/postgres';
  const admin = new PrismaClient({ datasourceUrl: adminUrl.toString() });
  try {
    const rows = await admin.$queryRaw<{ found: boolean }[]>`
      SELECT EXISTS (SELECT 1 FROM pg_database WHERE datname = ${dbName}) AS found`;
    if (!rows[0]?.found) {
      await admin.$executeRawUnsafe(`CREATE DATABASE "${dbName}"`);
    }
  } finally {
    await admin.$disconnect();
  }

  // Dùng execSync qua shell để chạy được trên cả Windows lẫn Linux.
  execSync('npx prisma migrate deploy --schema server/prisma/schema.prisma', {
    cwd: repoRoot,
    env: { ...process.env, DATABASE_URL: url },
    stdio: 'inherit',
  });
}
