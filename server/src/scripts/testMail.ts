import { sendMail } from '../lib/mailer.js';

async function main() {
  const to = process.env.MAIL_TEST_TO || 'benhnhan@serelle.test';
  const subject = 'SERELLE · Email thử';
  const text =
    'Đây là email thử từ lệnh npm run mail:test để kiểm tra cấu hình SMTP / Mailpit của dự án SERELLE.';

  try {
    const info = await sendMail({ to, subject, text });
    if (info === null) {
      console.log(`Không gửi: ${to} là địa chỉ mẫu. Đặt MAIL_TEST_TO bằng địa chỉ thật.`);
      return;
    }
    console.log(`Đã gửi email thử tới ${to}`);
    console.log(`Tiêu đề: ${subject}`);
    console.log(`Message-ID: ${info.messageId}`);
    console.log('Mở http://localhost:8025 để xem email trong Mailpit.');
  } catch (err) {
    console.error('Không gửi được email thử. Hãy kiểm tra Mailpit đã chạy ở cổng 1025 chưa.');
    console.error(err);
    process.exit(1);
  }
}

void main();
