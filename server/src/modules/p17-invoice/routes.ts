import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { invoiceParamsSchema } from './schema.js';
import { getAppointmentInvoice, getAppointmentInvoicePdf } from './service.js';

export const invoiceRouter = Router();

invoiceRouter.get(
  '/:id/invoice',
  requireAuth,
  requireRole('PATIENT'),
  validate(invoiceParamsSchema, 'params'),
  async (req, res) => {
    const { id } = invoiceParamsSchema.parse(req.params);
    const invoice = await getAppointmentInvoice(req.user!.patientId, id);
    res.status(200).json(invoice);
  },
);

invoiceRouter.get(
  '/:id/invoice.pdf',
  requireAuth,
  requireRole('PATIENT'),
  validate(invoiceParamsSchema, 'params'),
  async (req, res) => {
    const { id } = invoiceParamsSchema.parse(req.params);
    const { fileName, buffer } = await getAppointmentInvoicePdf(req.user!.patientId, id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.status(200).send(buffer);
  },
);
