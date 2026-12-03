import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { upsertProfileSchema } from './schema.js';
import { getPatientProfile, listProvinces, upsertPatientProfile } from './service.js';

export const profileRouter = Router();
export const locationsRouter = Router();

profileRouter.get('/', requireAuth, requireRole('PATIENT'), async (req, res) => {
  const { id, email } = req.user!;
  const profile = await getPatientProfile(id, email);
  res.status(200).json({ profile });
});

profileRouter.put(
  '/',
  requireAuth,
  requireRole('PATIENT'),
  validate(upsertProfileSchema),
  async (req, res) => {
    const { id, email } = req.user!;
    const profile = await upsertPatientProfile(id, email, req.body);
    res.status(200).json({ profile });
  },
);

locationsRouter.get('/provinces', (_req, res) => {
  res.status(200).json(listProvinces());
});
