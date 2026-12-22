import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import {
  specialtiesQuerySchema,
  specialtyIdParamsSchema,
  updateSpecialtySchema,
} from './schema.js';
import { listAdminSpecialties, updateSpecialty } from './service.js';

export const adminSpecialtiesRouter = Router();

adminSpecialtiesRouter.get(
  '/specialties',
  requireAuth,
  requireRole('ADMIN'),
  validate(specialtiesQuerySchema, 'query'),
  async (req, res) => {
    const result = await listAdminSpecialties(specialtiesQuerySchema.parse(req.query));
    res.status(200).json(result);
  },
);

adminSpecialtiesRouter.patch(
  '/specialties/:id',
  requireAuth,
  requireRole('ADMIN'),
  validate(specialtyIdParamsSchema, 'params'),
  validate(updateSpecialtySchema),
  async (req, res) => {
    const { id } = specialtyIdParamsSchema.parse(req.params);
    const result = await updateSpecialty(req.user!.id, id, updateSpecialtySchema.parse(req.body));
    res.status(200).json(result);
  },
);
