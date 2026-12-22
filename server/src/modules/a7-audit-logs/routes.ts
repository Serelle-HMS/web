import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { auditLogsQuerySchema } from './schema.js';
import { listActors, listAuditLogs } from './service.js';

export const adminAuditLogsRouter = Router();

adminAuditLogsRouter.get(
  '/audit-logs',
  requireAuth,
  requireRole('ADMIN'),
  validate(auditLogsQuerySchema, 'query'),
  async (req, res) => {
    const result = await listAuditLogs(auditLogsQuerySchema.parse(req.query));
    res.status(200).json(result);
  },
);

adminAuditLogsRouter.get(
  '/audit-logs/actors',
  requireAuth,
  requireRole('ADMIN'),
  async (_req, res) => {
    res.status(200).json(await listActors());
  },
);
