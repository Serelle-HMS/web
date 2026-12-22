import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import {
  createAppointmentSchema,
  doctorParamsSchema,
  doctorsQuerySchema,
  slotsQuerySchema,
  specialtyParamsSchema,
  type CreateAppointmentBody,
} from './schema.js';
import {
  createAppointment,
  listDoctorSlots,
  listSpecialties,
  listSpecialtyDoctors,
} from './service.js';

export const bookingRouter = Router();

bookingRouter.get('/specialties', async (_req, res) => {
  res.status(200).json(await listSpecialties());
});

bookingRouter.get(
  '/specialties/:id/doctors',
  validate(specialtyParamsSchema, 'params'),
  validate(doctorsQuerySchema, 'query'),
  async (req, res) => {
    const { id } = specialtyParamsSchema.parse(req.params);
    const { date } = doctorsQuerySchema.parse(req.query);
    res.status(200).json(await listSpecialtyDoctors(id, date));
  },
);

bookingRouter.get(
  '/doctors/:doctorId/slots',
  requireAuth,
  requireRole('PATIENT', 'DOCTOR'),
  validate(doctorParamsSchema, 'params'),
  validate(slotsQuerySchema, 'query'),
  async (req, res) => {
    const { doctorId } = doctorParamsSchema.parse(req.params);
    const { date } = slotsQuerySchema.parse(req.query);
    res.status(200).json(await listDoctorSlots(doctorId, date));
  },
);

bookingRouter.post(
  '/appointments',
  requireAuth,
  requireRole('PATIENT'),
  validate(createAppointmentSchema, 'body'),
  async (req, res) => {
    const appointment = await createAppointment(
      req.user!.patientId,
      req.body as CreateAppointmentBody,
    );
    res.status(201).json(appointment);
  },
);
