import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { patientIdParamsSchema } from './schema.js';
import { getDoctorPatientRecord } from './service.js';

export const doctorPatientRecordRouter = Router();

doctorPatientRecordRouter.get(
  '/:patientId',
  requireAuth,
  requireRole('DOCTOR'),
  validate(patientIdParamsSchema, 'params'),
  async (req, res) => {
    const { patientId } = patientIdParamsSchema.parse(req.params);
    const record = await getDoctorPatientRecord(req.user!.doctorId, patientId);
    res.status(200).json(record);
  },
);
