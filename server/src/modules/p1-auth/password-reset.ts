import { createHash, randomBytes, randomInt, randomUUID } from 'node:crypto';
import { hashPassword, verifyPassword } from '../../lib/auth.js';
import { AppError } from '../../lib/errors.js';
import { sendMail } from '../../lib/mailer.js';
import { prisma } from '../../lib/prisma.js';

const OTP_TTL = 10 * 60_000;
const TOKEN_TTL = 5 * 60_000;
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

export async function requestPasswordReset(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || user.role !== 'PATIENT') {
    throw new AppError('NOT_FOUND', 'Email này chưa được đăng ký.');
  }
  const otp = randomInt(0, 1_000_000).toString().padStart(6, '0');
  const otpHash = await hashPassword(otp);
  const id = randomUUID();
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${user.id} FOR UPDATE`;
    const previous = await tx.passwordReset.findUnique({ where: { userId: user.id } });
    const now = Date.now();
    const sameWindow = previous && now - previous.windowStart.getTime() < 3_600_000;
    if (
      previous &&
      (now - previous.requestedAt.getTime() < 60_000 || (sameWindow && previous.sendCount >= 5))
    ) {
      throw new AppError('RESET_RATE_LIMITED', 'Vui lòng chờ trước khi yêu cầu gửi lại mã.');
    }
    const data = {
      id,
      otpHash,
      expiresAt: new Date(now + OTP_TTL),
      attempts: 0,
      requestedAt: new Date(now),
      windowStart: sameWindow ? previous.windowStart : new Date(now),
      sendCount: sameWindow ? previous.sendCount + 1 : 1,
      tokenHash: null,
      tokenExpiresAt: null,
    };
    await tx.passwordReset.upsert({
      where: { userId: user.id },
      create: { ...data, userId: user.id },
      update: data,
    });
  });
  try {
    await sendMail({
      to: email,
      subject: 'SERELLE · Mã xác minh đặt lại mật khẩu',
      text: `Mã xác minh SERELLE của bạn là ${otp}. Mã có hiệu lực trong 10 phút. Không chia sẻ mã này với bất kỳ ai. Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.`,
      html: `<div style="font-family:Arial,sans-serif;color:#14392c;max-width:480px;padding:32px;background:#f5f1e8"><h2>SERELLE</h2><p>Mã xác minh đặt lại mật khẩu</p><p style="font-size:32px;letter-spacing:8px">${otp}</p><p>Mã có hiệu lực trong 10 phút. Không chia sẻ mã này với bất kỳ ai.</p><p>Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.</p></div>`,
    });
  } catch {
    // Release only this reservation so a failed delivery can be retried.
    await prisma.passwordReset.deleteMany({ where: { id } });
    throw new AppError('MAIL_UNAVAILABLE', 'Chưa gửi được email. Vui lòng thử lại sau.');
  }
  return { challengeId: id, expiresIn: OTP_TTL / 1000, resendAfter: 60 };
}

export async function verifyPasswordReset(challengeId: string, otp: string) {
  const challenge = await prisma.passwordReset.findUnique({ where: { id: challengeId } });
  if (!challenge) throw new AppError('RESET_INVALID');
  const resetToken = randomBytes(32).toString('hex');
  const valid = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${challenge.userId} FOR UPDATE`;
    const current = await tx.passwordReset.findUnique({ where: { id: challengeId } });
    if (
      !current ||
      current.expiresAt.getTime() <= Date.now() ||
      current.attempts >= 5 ||
      current.tokenHash
    )
      return false;
    const matches = await verifyPassword(otp, current.otpHash);
    await tx.passwordReset.update({
      where: { id: challengeId },
      data: matches
        ? { tokenHash: hashToken(resetToken), tokenExpiresAt: new Date(Date.now() + TOKEN_TTL) }
        : { attempts: { increment: 1 } },
    });
    return matches;
  });
  if (!valid)
    throw new AppError('RESET_INVALID', 'Mã không đúng, đã hết hạn hoặc đã được sử dụng.');
  return { resetToken };
}

export async function completePasswordReset(resetToken: string, newPassword: string) {
  const tokenHash = hashToken(resetToken);
  const challenge = await prisma.passwordReset.findUnique({ where: { tokenHash } });
  if (!challenge) throw new AppError('RESET_INVALID');
  const passwordHash = await hashPassword(newPassword);
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${challenge.userId} FOR UPDATE`;
    const current = await tx.passwordReset.findUnique({ where: { tokenHash } });
    if (!current?.tokenExpiresAt || current.tokenExpiresAt.getTime() <= Date.now()) {
      throw new AppError('RESET_INVALID');
    }
    await tx.user.update({ where: { id: current.userId }, data: { passwordHash } });
    await tx.passwordReset.delete({ where: { id: current.id } });
  });
}
