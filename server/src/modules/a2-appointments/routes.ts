import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { appointmentsQuerySchema } from './schema.js';
import { listAppointments } from './service.js';

export const adminAppointmentsRouter = Router();

adminAppointmentsRouter.get(
  '/appointments',
  requireAuth,
  requireRole('ADMIN'),
  validate(appointmentsQuerySchema, 'query'),
  async (req, res) => {
    const result = await listAppointments(appointmentsQuerySchema.parse(req.query));
    res.status(200).json(result);
  },
);
