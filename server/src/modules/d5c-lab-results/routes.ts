import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { doctorLabResultsQuerySchema } from './schema.js';
import { listDoctorLabResults } from './service.js';

export const doctorLabResultsRouter = Router();

doctorLabResultsRouter.get(
  '/',
  requireAuth,
  requireRole('DOCTOR'),
  validate(doctorLabResultsQuerySchema, 'query'),
  async (req, res) => {
    const query = doctorLabResultsQuerySchema.parse(req.query);
    const result = await listDoctorLabResults(req.user!.doctorId, query);
    res.status(200).json(result);
  },
);
