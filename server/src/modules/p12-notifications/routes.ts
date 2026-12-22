import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import {
  getUnreadNotificationCount,
  listMyNotifications,
  markAllNotificationsRead,
} from './service.js';

export const notificationsRouter = Router();

notificationsRouter.get('/', requireAuth, requireRole('PATIENT'), async (req, res) => {
  const result = await listMyNotifications(req.user!.patientId);
  res.status(200).json(result);
});

notificationsRouter.get('/unread-count', requireAuth, requireRole('PATIENT'), async (req, res) => {
  const result = await getUnreadNotificationCount(req.user!.patientId);
  res.status(200).json(result);
});

notificationsRouter.post('/read-all', requireAuth, requireRole('PATIENT'), async (req, res) => {
  await markAllNotificationsRead(req.user!.patientId);
  res.status(204).send();
});
