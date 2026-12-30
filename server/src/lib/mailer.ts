import nodemailer from 'nodemailer';
import { CLINIC_INFO } from '../config/clinic.js';

function createTransporter() {
  const host = process.env.SMTP_HOST || 'localhost';
  const port = Number(process.env.SMTP_PORT || 1025);
  const user = process.env.SMTP_USER || '';
  const pass = process.env.SMTP_PASS || '';

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    connectionTimeout: 8_000,
    greetingTimeout: 8_000,
    socketTimeout: 12_000,
    auth: user && pass ? { user, pass } : undefined,
  });
}

export const mailer = createTransporter();

export interface SendMailOptions {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

// Mailpit chạy trên máy nhận mọi địa chỉ. Máy chủ thư thật thì không.
const LOCAL_HOSTS = ['', 'localhost', '127.0.0.1', '::1'];

/** Trả `null` khi không gửi: địa chỉ .test (tài khoản mẫu, demo) không bao giờ nhận được thư. */
export async function sendMail(options: SendMailOptions) {
  // Gửi tới đó qua máy chủ thật chỉ bị trả lại, làm người gửi bị đánh giá là thư rác.
  if (!LOCAL_HOSTS.includes(process.env.SMTP_HOST ?? '') && /\.test$/i.test(options.to)) {
    return null;
  }
  // Có dịch vụ cấp tên đăng nhập riêng, khác địa chỉ người gửi đã xác minh.
  const fromAddress = process.env.SMTP_FROM || process.env.SMTP_USER || CLINIC_INFO.email;
  return mailer.sendMail({
    from: `"${CLINIC_INFO.name}" <${fromAddress}>`,
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html,
  });
}
