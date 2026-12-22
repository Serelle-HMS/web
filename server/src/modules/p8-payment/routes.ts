import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import {
  payAppointmentBodySchema,
  paymentAppointmentParamsSchema,
  type PayAppointmentBody,
} from './schema.js';
import { getPaymentInfo, payAppointment } from './service.js';

export const paymentRouter = Router();

paymentRouter.get(
  '/:id/payment-info',
  requireAuth,
  requireRole('PATIENT'),
  validate(paymentAppointmentParamsSchema, 'params'),
  async (req, res) => {
    const { id } = paymentAppointmentParamsSchema.parse(req.params);
    const info = await getPaymentInfo(req.user!.patientId, id);
    res.status(200).json(info);
  },
);

paymentRouter.post(
  '/:id/pay',
  requireAuth,
  requireRole('PATIENT'),
  validate(paymentAppointmentParamsSchema, 'params'),
  validate(payAppointmentBodySchema, 'body'),
  async (req, res) => {
    const { id } = paymentAppointmentParamsSchema.parse(req.params);
    const appointment = await payAppointment(
      req.user!.patientId,
      id,
      req.body as PayAppointmentBody,
    );
    res.status(200).json(appointment);
  },
);
