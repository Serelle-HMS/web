import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { getDoctorMe } from './service.js';

export const doctorProfileRouter = Router();

doctorProfileRouter.get('/', requireAuth, requireRole('DOCTOR'), async (req, res) => {
  const profile = await getDoctorMe(req.user!.doctorId);
  res.status(200).json(profile);
});
