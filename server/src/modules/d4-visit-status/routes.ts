import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import {
  updateVisitStatusBodySchema,
  visitStatusParamsSchema,
  type UpdateVisitStatusBody,
} from './schema.js';
import { updateDoctorAppointmentVisitStatus } from './service.js';

export const visitStatusRouter = Router();

visitStatusRouter.patch(
  '/:id/visit-status',
  requireAuth,
  requireRole('DOCTOR'),
  validate(visitStatusParamsSchema, 'params'),
  validate(updateVisitStatusBodySchema, 'body'),
  async (req, res) => {
    const { id } = visitStatusParamsSchema.parse(req.params);
    const { visitStatus } = req.body as UpdateVisitStatusBody;
    const result = await updateDoctorAppointmentVisitStatus(req.user!.doctorId, id, visitStatus);
    res.status(200).json(result);
  },
);
