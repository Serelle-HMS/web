import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { cancelAppointmentParamsSchema } from './schema.js';
import { cancelAppointment } from './service.js';

export const cancelRouter = Router();

cancelRouter.post(
  '/:id/cancel',
  requireAuth,
  requireRole('PATIENT'),
  validate(cancelAppointmentParamsSchema, 'params'),
  async (req, res) => {
    const { id } = cancelAppointmentParamsSchema.parse(req.params);
    const result = await cancelAppointment(req.user!.patientId, id);
    res.status(200).json(result);
  },
);
