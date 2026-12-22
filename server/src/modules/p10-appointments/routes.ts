import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { appointmentListQuerySchema } from './schema.js';
import { listPatientAppointments } from './service.js';

export const appointmentsListRouter = Router();

appointmentsListRouter.get(
  '/',
  requireAuth,
  requireRole('PATIENT'),
  validate(appointmentListQuerySchema, 'query'),
  async (req, res) => {
    const { status } = appointmentListQuerySchema.parse(req.query);
    const result = await listPatientAppointments(req.user!.patientId, status);
    res.status(200).json(result);
  },
);
