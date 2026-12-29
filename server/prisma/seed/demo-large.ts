// Nạp dữ liệu demo quy mô lớn cho cổng quản trị (mục 5.49): `npm run seed:demo`, chạy sau `npm run seed`.
import { prisma } from '../../src/lib/prisma.js';
import { DEMO_CONFIG, DEMO_EMAIL_DOMAIN } from '../../src/scripts/demoLarge/generate.js';
import { seedDemoData } from '../../src/scripts/demoLarge/write.js';

async function main() {
  console.log('Đang sinh và ghi dữ liệu demo, vui lòng đợi...');
  const startedAt = Date.now();
  const result = await seedDemoData(prisma, DEMO_CONFIG);

  if (!result.created) {
    console.log(
      `Đã có dữ liệu demo (tài khoản ${DEMO_EMAIL_DOMAIN}), không ghi thêm. ` +
        'Muốn nạp lại: npm run db:reset, npm run seed, npm run seed:demo.',
    );
    return;
  }

  const { accounts, patients, appointments, results, auditLogs } = result.counts;
  console.log(
    `Đã nạp ${accounts} tài khoản bệnh nhân (${patients} có hồ sơ), ${appointments} phiếu khám, ` +
      `${results} kết quả khám, ${auditLogs} dòng nhật ký trong ${Math.round((Date.now() - startedAt) / 1000)} giây.`,
  );
}

main()
  .catch((err) => {
    console.error('Lỗi khi nạp dữ liệu demo:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
