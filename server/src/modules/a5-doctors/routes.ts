import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import {
  acceptingBodySchema,
  createDoctorSchema,
  doctorIdParamsSchema,
  doctorsQuerySchema,
} from './schema.js';
import { createDoctorAccount, listDoctors, setDoctorAccepting } from './service.js';

export const adminDoctorsRouter = Router();

adminDoctorsRouter.get(
  '/doctors',
  requireAuth,
  requireRole('ADMIN'),
  validate(doctorsQuerySchema, 'query'),
  async (req, res) => {
    const result = await listDoctors(doctorsQuerySchema.parse(req.query));
    res.status(200).json(result);
  },
);

adminDoctorsRouter.post(
  '/doctors',
  requireAuth,
  requireRole('ADMIN'),
  validate(createDoctorSchema),
  async (req, res) => {
    const result = await createDoctorAccount(req.user!.id, createDoctorSchema.parse(req.body));
    res.status(201).json(result);
  },
);

adminDoctorsRouter.patch(
  '/doctors/:id/accepting',
  requireAuth,
  requireRole('ADMIN'),
  validate(doctorIdParamsSchema, 'params'),
  validate(acceptingBodySchema),
  async (req, res) => {
    const { id } = doctorIdParamsSchema.parse(req.params);
    const { isAcceptingBookings } = acceptingBodySchema.parse(req.body);
    const result = await setDoctorAccepting(req.user!.id, id, isAcceptingBookings);
    res.status(200).json(result);
  },
);
