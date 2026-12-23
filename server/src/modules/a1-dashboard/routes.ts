import { Router } from 'express';
import type { ZodType } from 'zod';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import {
  capacityQuerySchema,
  emptyQuerySchema,
  recentQuerySchema,
  upcomingQuerySchema,
  weeksQuerySchema,
  yearQuerySchema,
} from './schema.js';
import {
  getAgeGroups,
  getCapacity,
  getPatientsByWeek,
  getProfileStats,
  getReturnRate,
  getUpcoming,
  getVisitsByMonth,
  getVisitsBySpecialty,
} from './service.js';

export const adminDashboardRouter = Router();

/** Mỗi ô số liệu là một API chỉ đọc, dành cho quản trị viên. */
function statsRoute<T>(name: string, schema: ZodType<T>, load: (query: T) => Promise<unknown>) {
  adminDashboardRouter.get(
    `/stats/${name}`,
    requireAuth,
    requireRole('ADMIN'),
    validate(schema, 'query'),
    async (req, res) => {
      res.status(200).json(await load(schema.parse(req.query)));
    },
  );
}

statsRoute('capacity', capacityQuerySchema, ({ period }) => getCapacity(period));
statsRoute('patients', recentQuerySchema, ({ period }) => getProfileStats(period));
statsRoute('return-rate', recentQuerySchema, ({ period }) => getReturnRate(period));
statsRoute('visits-by-month', yearQuerySchema, ({ year }) => getVisitsByMonth(year));
statsRoute('visits-by-specialty', recentQuerySchema, ({ period }) => getVisitsBySpecialty(period));
statsRoute('upcoming', upcomingQuerySchema, ({ period }) => getUpcoming(period));
statsRoute('patients-by-week', weeksQuerySchema, ({ weeks }) => getPatientsByWeek(Number(weeks)));
statsRoute('age-groups', emptyQuerySchema, () => getAgeGroups());
