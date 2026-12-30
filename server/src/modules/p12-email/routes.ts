import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { sendReminderParamsSchema } from './schema.js';
import { sendAppointmentReminderDemo } from './service.js';

export const emailRouter = Router();

emailRouter.post(
  '/:id/send-reminder',
  requireAuth,
  requireRole('PATIENT'),
  validate(sendReminderParamsSchema, 'params'),
  async (req, res) => {
    const { id } = sendReminderParamsSchema.parse(req.params);
    const result = await sendAppointmentReminderDemo(req.user!.patientId, id);
    res.status(result.status === 'sending' ? 202 : 200).json(result);
  },
);
