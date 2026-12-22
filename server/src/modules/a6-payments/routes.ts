import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { paymentsQuerySchema } from './schema.js';
import { listPayments } from './service.js';

export const adminPaymentsRouter = Router();

adminPaymentsRouter.get(
  '/payments',
  requireAuth,
  requireRole('ADMIN'),
  validate(paymentsQuerySchema, 'query'),
  async (req, res) => {
    const result = await listPayments(paymentsQuerySchema.parse(req.query));
    res.status(200).json(result);
  },
);
