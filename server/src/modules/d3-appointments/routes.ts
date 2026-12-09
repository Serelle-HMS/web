import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { doctorAppointmentParamsSchema, doctorDayAppointmentsQuerySchema } from './schema.js';
import { getDoctorAppointmentDetail, getDoctorDayAppointments } from './service.js';

export const doctorAppointmentsRouter = Router();

doctorAppointmentsRouter.get(
  '/',
  requireAuth,
  requireRole('DOCTOR'),
  validate(doctorDayAppointmentsQuerySchema, 'query'),
  async (req, res) => {
    const query = doctorDayAppointmentsQuerySchema.parse(req.query);
    const appointments = await getDoctorDayAppointments(req.user!.doctorId, query);
    res.status(200).json(appointments);
  },
);

doctorAppointmentsRouter.get(
  '/:id',
  requireAuth,
  requireRole('DOCTOR'),
  validate(doctorAppointmentParamsSchema, 'params'),
  async (req, res) => {
    const { id } = doctorAppointmentParamsSchema.parse(req.params);
    const appointment = await getDoctorAppointmentDetail(req.user!.doctorId, id);
    res.status(200).json(appointment);
  },
);
