import type { SendMailOptions } from '../lib/mailer.js';

export const outbox: SendMailOptions[] = [];

export function clearOutbox(): void {
  outbox.length = 0;
}
