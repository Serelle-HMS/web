import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { doctorScheduleQuerySchema } from './schema.js';
import { getDoctorWeekSchedule } from './service.js';

export const doctorScheduleRouter = Router();

doctorScheduleRouter.get(
  '/',
  requireAuth,
  requireRole('DOCTOR'),
  validate(doctorScheduleQuerySchema, 'query'),
  async (req, res) => {
    const query = doctorScheduleQuerySchema.parse(req.query);
    const schedule = await getDoctorWeekSchedule(req.user!.doctorId, query);
    res.status(200).json(schedule);
  },
);
