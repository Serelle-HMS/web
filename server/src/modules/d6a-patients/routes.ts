import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { doctorPatientsQuerySchema } from './schema.js';
import { listDoctorPatients } from './service.js';

export const doctorPatientsRouter = Router();

doctorPatientsRouter.get(
  '/',
  requireAuth,
  requireRole('DOCTOR'),
  validate(doctorPatientsQuerySchema, 'query'),
  async (req, res) => {
    const query = doctorPatientsQuerySchema.parse(req.query);
    const result = await listDoctorPatients(req.user!.doctorId, query);
    res.status(200).json(result);
  },
);
