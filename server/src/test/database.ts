import { prisma } from '../lib/prisma.js';
import { assertTestDatabaseUrl } from './test-database-url.js';

let tableNames: string[] | null = null;

export async function resetDatabase(): Promise<void> {
  assertTestDatabaseUrl(process.env.DATABASE_URL);
  if (!tableNames) {
    const rows = await prisma.$queryRaw<{ tablename: string }[]>`
      SELECT tablename FROM pg_tables
      WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
    tableNames = rows.map((row) => `"public"."${row.tablename}"`);
  }
  if (tableNames.length > 0) {
    await prisma.$executeRawUnsafe(
      `TRUNCATE TABLE ${tableNames.join(', ')} RESTART IDENTITY CASCADE`,
    );
  }
}
