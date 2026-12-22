import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import {
  createReminderBodySchema,
  reminderParamsSchema,
  toggleReminderBodySchema,
  type CreateReminderBody,
  type ToggleReminderBody,
} from './schema.js';
import {
  createMedicationReminder,
  deleteMedicationReminder,
  listMedicationReminders,
  sendTestMedicationReminder,
  toggleMedicationReminder,
} from './service.js';

export const remindersRouter = Router();

remindersRouter.get('/', requireAuth, requireRole('PATIENT'), async (req, res) => {
  const result = await listMedicationReminders(req.user!.patientId);
  res.status(200).json(result);
});

remindersRouter.post(
  '/',
  requireAuth,
  requireRole('PATIENT'),
  validate(createReminderBodySchema, 'body'),
  async (req, res) => {
    const created = await createMedicationReminder(
      req.user!.patientId,
      req.body as CreateReminderBody,
    );
    res.status(201).json(created);
  },
);

remindersRouter.post('/send-test', requireAuth, requireRole('PATIENT'), async (req, res) => {
  const result = await sendTestMedicationReminder(req.user!.patientId);
  res.status(202).json(result);
});

remindersRouter.patch(
  '/:id',
  requireAuth,
  requireRole('PATIENT'),
  validate(reminderParamsSchema, 'params'),
  validate(toggleReminderBodySchema, 'body'),
  async (req, res) => {
    const { id } = reminderParamsSchema.parse(req.params);
    const { enabled } = req.body as ToggleReminderBody;
    const updated = await toggleMedicationReminder(req.user!.patientId, id, enabled);
    res.status(200).json(updated);
  },
);

remindersRouter.delete(
  '/:id',
  requireAuth,
  requireRole('PATIENT'),
  validate(reminderParamsSchema, 'params'),
  async (req, res) => {
    const { id } = reminderParamsSchema.parse(req.params);
    await deleteMedicationReminder(req.user!.patientId, id);
    res.status(204).send();
  },
);
