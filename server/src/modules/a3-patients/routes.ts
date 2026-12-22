import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { lockBodySchema, patientsQuerySchema, userIdParamsSchema } from './schema.js';
import { listPatientAccounts, setAccountLocked } from './service.js';

export const adminPatientsRouter = Router();

adminPatientsRouter.get(
  '/patients',
  requireAuth,
  requireRole('ADMIN'),
  validate(patientsQuerySchema, 'query'),
  async (req, res) => {
    const result = await listPatientAccounts(patientsQuerySchema.parse(req.query));
    res.status(200).json(result);
  },
);

adminPatientsRouter.patch(
  '/users/:userId/lock',
  requireAuth,
  requireRole('ADMIN'),
  validate(userIdParamsSchema, 'params'),
  validate(lockBodySchema),
  async (req, res) => {
    const { userId } = userIdParamsSchema.parse(req.params);
    const { locked } = lockBodySchema.parse(req.body);
    const result = await setAccountLocked(req.user!.id, userId, locked);
    res.status(200).json(result);
  },
);
