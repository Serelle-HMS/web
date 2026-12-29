import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { sendMail } from './mailer.js';

const { send } = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock('nodemailer', () => ({ default: { createTransport: () => ({ sendMail: send }) } }));

const mail = { to: 'nguoibenh@gmail.com', subject: 'Thử', text: 'Thử' };

beforeEach(() => {
  send.mockReset().mockResolvedValue({ messageId: 'm-1' });
});
afterEach(() => vi.unstubAllEnvs());

it('người gửi là SMTP_FROM khi tên đăng nhập SMTP không phải địa chỉ đã xác minh', async () => {
  vi.stubEnv('SMTP_HOST', 'smtp-relay.brevo.com');
  vi.stubEnv('SMTP_USER', '8a1b2c@smtp-brevo.com');
  vi.stubEnv('SMTP_FROM', 'phongkham@gmail.com');

  await sendMail(mail);

  expect(send.mock.calls[0]![0].from).toContain('<phongkham@gmail.com>');
});

it('không đặt SMTP_FROM thì người gửi vẫn là SMTP_USER', async () => {
  vi.stubEnv('SMTP_USER', 'phongkham@gmail.com');
  vi.stubEnv('SMTP_FROM', '');

  await sendMail(mail);

  expect(send.mock.calls[0]![0].from).toContain('<phongkham@gmail.com>');
});

it('qua máy chủ thư thật thì không gửi tới địa chỉ .test', async () => {
  vi.stubEnv('SMTP_HOST', 'smtp-relay.brevo.com');

  const info = await sendMail({ ...mail, to: 'benhnhan@serelle.test' });

  expect(info).toBeNull();
  expect(send).not.toHaveBeenCalled();
});

it('Mailpit trên máy vẫn nhận địa chỉ .test', async () => {
  vi.stubEnv('SMTP_HOST', 'localhost');

  await sendMail({ ...mail, to: 'benhnhan@serelle.test' });

  expect(send).toHaveBeenCalledTimes(1);
});
