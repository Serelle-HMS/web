// Thư mục mẫu — KHÔNG đăng ký vào server/src/app.ts.
// Copy thư mục này khi bắt đầu một module máy chủ mới.

import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import {
  exampleBodySchema,
  exampleParamsSchema,
  exampleQuerySchema,
  type ExampleBody,
} from './schema.js';
import { createExampleAction, getExampleAppointment, listExampleAppointments } from './service.js';

export const exampleRouter = Router();

exampleRouter.get(
  '/',
  requireAuth,
  requireRole('PATIENT'),
  validate(exampleQuerySchema, 'query'),
  async (req, res) => {
    const query = exampleQuerySchema.parse(req.query);
    const result = await listExampleAppointments(req.user!.patientId, query);
    res.status(200).json(result);
  },
);

exampleRouter.get(
  '/:id',
  requireAuth,
  requireRole('PATIENT'),
  validate(exampleParamsSchema, 'params'),
  async (req, res) => {
    const { id } = exampleParamsSchema.parse(req.params);
    const appointment = await getExampleAppointment(req.user!.patientId, id);
    res.status(200).json(appointment);
  },
);

exampleRouter.post(
  '/',
  requireAuth,
  requireRole('PATIENT'),
  validate(exampleBodySchema, 'body'),
  async (req, res) => {
    const result = await createExampleAction(req.user!.patientId, req.body as ExampleBody);
    res.status(201).json(result);
  },
);
