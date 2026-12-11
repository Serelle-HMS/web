import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { ticketParamsSchema } from './schema.js';
import { getAppointmentTicket } from './service.js';

export const ticketRouter = Router();

ticketRouter.get('/:id', requireAuth, validate(ticketParamsSchema, 'params'), async (req, res) => {
  const { id } = ticketParamsSchema.parse(req.params);
  const appointment = await getAppointmentTicket(req.user!, id);
  res.status(200).json(appointment);
});
