import { execFile } from 'node:child_process';
import { existsSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';
import { prisma } from './lib/prisma.js';

const serverDir = fileURLToPath(new URL('..', import.meta.url));

/** Chạy seed thật trên database test, giống lệnh `npm run seed` lúc deploy. */
const runSeed = () =>
  promisify(execFile)(process.execPath, ['--import', 'tsx', 'prisma/seed/index.ts'], {
    cwd: serverDir,
    env: process.env,
  });

describe('npm run seed chạy lại trên database đã có dữ liệu', () => {
  it('không ghi đè những gì quản trị viên và người bệnh đã sửa trong ứng dụng', async () => {
    await runSeed();
    const specialty = await prisma.specialty.findFirstOrThrow({ orderBy: { id: 'asc' } });
    const patient = await prisma.patient.findFirstOrThrow({ orderBy: { id: 'asc' } });
    await prisma.specialty.update({
      where: { id: specialty.id },
      data: { price: 999_000, shortDescription: 'Đã sửa', note: 'Lưu ý mới' },
    });
    await prisma.patient.update({ where: { id: patient.id }, data: { phone: '0900000999' } });
    await prisma.user.update({
      where: { id: patient.userId },
      data: { passwordHash: 'mat-khau-da-doi' },
    });

    await runSeed();

    await expect(
      prisma.specialty.findUniqueOrThrow({ where: { id: specialty.id } }),
    ).resolves.toMatchObject({ price: 999_000, shortDescription: 'Đã sửa', note: 'Lưu ý mới' });
    await expect(
      prisma.patient.findUniqueOrThrow({ where: { id: patient.id } }),
    ).resolves.toMatchObject({ phone: '0900000999' });
    await expect(
      prisma.user.findUniqueOrThrow({ where: { id: patient.userId } }),
    ).resolves.toMatchObject({ passwordHash: 'mat-khau-da-doi' });
  });

  it('không tạo lại chuyên khoa đã được đổi tên', async () => {
    await runSeed();
    const before = await prisma.specialty.count();
    const specialty = await prisma.specialty.findFirstOrThrow({ orderBy: { id: 'asc' } });
    await prisma.specialty.update({ where: { id: specialty.id }, data: { name: 'Tên mới' } });

    await runSeed();

    await expect(prisma.specialty.count()).resolves.toBe(before);
  });

  it('vào ngày khác không nhân đôi lịch mẫu, và chép lại ảnh mẫu đã mất', async () => {
    await runSeed();
    const before = await prisma.appointment.count();
    const image = await prisma.examImage.findFirstOrThrow({
      where: { filePath: { startsWith: 'seed-' } },
    });
    const imagePath = join(serverDir, 'uploads', image.filePath);
    unlinkSync(imagePath);
    // Giả lập lần chạy sau vào ngày khác: lịch cũ lùi xa khỏi các ngày tính theo hôm nay.
    await prisma.$executeRaw`UPDATE "Appointment" SET "date" = "date" - 70`;

    await runSeed();

    await expect(prisma.appointment.count()).resolves.toBe(before);
    expect(existsSync(imagePath)).toBe(true);
  });
});
