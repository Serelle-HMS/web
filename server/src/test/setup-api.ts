import { afterAll, afterEach, beforeEach, vi } from 'vitest';
import type { SendMailOptions } from '../lib/mailer.js';
import { prisma } from '../lib/prisma.js';
import { resetDatabase } from './database.js';
import { clearOutbox } from './mail.js';

// Không gửi email thật khi test. Email được đưa vào outbox (xem mail.ts).
vi.mock('../lib/mailer.js', async () => {
  const { outbox } = await import('./mail.js');
  return {
    mailer: {},
    sendMail: async (options: SendMailOptions) => {
      outbox.push(options);
      return { messageId: `test-${outbox.length}` };
    },
  };
});

beforeEach(async () => {
  await resetDatabase();
  clearOutbox();
});

afterEach(() => {
  vi.useRealTimers();
});

afterAll(async () => {
  await prisma.$disconnect();
});
