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

export async function sendMail(options: SendMailOptions) {
  const fromAddress = process.env.SMTP_USER || CLINIC_INFO.email;
  return mailer.sendMail({
    from: `"${CLINIC_INFO.name}" <${fromAddress}>`,
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html,
  });
}
