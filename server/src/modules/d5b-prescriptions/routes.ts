import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { doctorPrescriptionsQuerySchema } from './schema.js';
import { listDoctorPrescriptions } from './service.js';

export const doctorPrescriptionsRouter = Router();

doctorPrescriptionsRouter.get(
  '/',
  requireAuth,
  requireRole('DOCTOR'),
  validate(doctorPrescriptionsQuerySchema, 'query'),
  async (req, res) => {
    const query = doctorPrescriptionsQuerySchema.parse(req.query);
    const result = await listDoctorPrescriptions(req.user!.doctorId, query);
    res.status(200).json(result);
  },
);
