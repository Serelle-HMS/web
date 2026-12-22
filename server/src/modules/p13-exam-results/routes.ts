import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { appointmentIdParamsSchema, imageIdParamsSchema } from './schema.js';
import {
  getAuthorizedExamImageFile,
  getPatientExamResultDetail,
  listPatientExamResults,
} from './service.js';

export const examResultsRouter = Router();

examResultsRouter.get('/', requireAuth, requireRole('PATIENT'), async (req, res) => {
  const items = await listPatientExamResults(req.user!.patientId);
  res.status(200).json(items);
});

examResultsRouter.get(
  '/:appointmentId',
  requireAuth,
  requireRole('PATIENT'),
  validate(appointmentIdParamsSchema, 'params'),
  async (req, res) => {
    const { appointmentId } = appointmentIdParamsSchema.parse(req.params);
    const detail = await getPatientExamResultDetail(req.user!.patientId, appointmentId);
    res.status(200).json(detail);
  },
);

export const examFilesRouter = Router();

examFilesRouter.get(
  '/exam-images/:imageId',
  requireAuth,
  validate(imageIdParamsSchema, 'params'),
  async (req, res) => {
    const { imageId } = imageIdParamsSchema.parse(req.params);
    const file = await getAuthorizedExamImageFile(req.user!, imageId);
    res.setHeader('Content-Type', file.contentType);
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', 'inline');
    res.status(200).send(file.buffer);
  },
);
