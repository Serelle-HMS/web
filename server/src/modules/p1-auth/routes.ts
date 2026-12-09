import { Router } from 'express';
import { clearAuthCookie, setAuthCookie } from '../../lib/auth.js';
import { requireAuth } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import {
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  requestResetSchema,
  verifyResetSchema,
} from './schema.js';
import { loginUser, registerPatient } from './service.js';
import {
  requestPasswordReset,
  verifyPasswordReset,
  completePasswordReset,
} from './password-reset.js';

export const authRouter = Router();

authRouter.post('/register', validate(registerSchema), async (req, res) => {
  const { user, token } = await registerPatient(req.body);
  setAuthCookie(res, token);
  res.status(201).json({ user });
});

authRouter.post('/login', validate(loginSchema), async (req, res) => {
  const { user, token } = await loginUser(req.body);
  setAuthCookie(res, token);
  res.status(200).json({ user });
});

authRouter.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.status(204).send();
});

authRouter.get('/me', requireAuth, (req, res) => {
  const { id, email, role, fullName, avatarUrl, hasProfile } = req.user!;
  res.status(200).json({
    user: { id, email, role, fullName, avatarUrl, hasProfile },
  });
});

authRouter.post('/reset-password', validate(resetPasswordSchema), async (req, res) => {
  await completePasswordReset(req.body.resetToken, req.body.newPassword);
  res.status(200).json({ message: 'Đã cập nhật mật khẩu.' });
});

authRouter.post('/reset-password/request', validate(requestResetSchema), async (req, res) => {
  res.json(await requestPasswordReset(req.body.email));
});

authRouter.post('/reset-password/verify', validate(verifyResetSchema), async (req, res) => {
  res.json(await verifyPasswordReset(req.body.challengeId, req.body.otp));
});
