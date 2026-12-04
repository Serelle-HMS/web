import type { Role } from '@prisma/client';
import { hashPassword, signAuthToken, verifyPassword } from '../../lib/auth.js';
import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import type { LoginInput, RegisterInput, ResetPasswordInput } from './schema.js';

// Hash giả cùng cost 10 với BCRYPT_ROUNDS để thời gian phản hồi khi email không tồn tại
// tương đương với khi sai mật khẩu (chống dò email qua timing).
const DUMMY_PASSWORD_HASH = '$2b$10$O1/8I6bIKN7cPx2rUiw.dezJklpUkj2KcKJTtp0urokao/1Z/yBQe';

export interface PublicUser {
  id: number;
  email: string;
  role: Role;
  fullName: string | null;
  avatarUrl: string | null;
  hasProfile: boolean;
}

function toPublicUser(user: {
  id: number;
  email: string;
  role: Role;
  patient?: { fullName: string } | null;
  doctor?: { fullName: string; avatarUrl: string | null } | null;
}): PublicUser {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    fullName:
      user.role === 'DOCTOR' ? (user.doctor?.fullName ?? null) : (user.patient?.fullName ?? null),
    avatarUrl: user.role === 'DOCTOR' ? (user.doctor?.avatarUrl ?? null) : null,
    hasProfile: user.role === 'DOCTOR' ? true : Boolean(user.patient),
  };
}

export async function registerPatient(
  input: RegisterInput,
): Promise<{ user: PublicUser; token: string }> {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw new AppError('EMAIL_TAKEN');
  }

  const passwordHash = await hashPassword(input.password);
  const created = await prisma.user.create({
    data: {
      email: input.email,
      passwordHash,
      role: 'PATIENT',
    },
  });

  const token = signAuthToken({ userId: created.id, role: created.role });
  return {
    user: toPublicUser({ ...created, patient: null, doctor: null }),
    token,
  };
}

export async function loginUser(input: LoginInput): Promise<{ user: PublicUser; token: string }> {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    include: {
      patient: { select: { fullName: true } },
      doctor: { select: { fullName: true, avatarUrl: true } },
    },
  });

  const passwordHash = user ? user.passwordHash : DUMMY_PASSWORD_HASH;
  const valid = await verifyPassword(input.password, passwordHash);
  if (!user || !valid) {
    throw new AppError('INVALID_CREDENTIALS');
  }

  const token = signAuthToken({ userId: user.id, role: user.role });
  return {
    user: toPublicUser(user),
    token,
  };
}

export async function resetPatientPassword(input: ResetPasswordInput): Promise<void> {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  // Theo mục 5.13: Quên mật khẩu chỉ áp dụng cho tài khoản bệnh nhân.
  if (!user || user.role !== 'PATIENT') {
    throw new AppError('NOT_FOUND', 'Email này chưa được đăng ký.');
  }

  const passwordHash = await hashPassword(input.newPassword);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash },
  });
}
