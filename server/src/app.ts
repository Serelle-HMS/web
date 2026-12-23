import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import express from 'express';
import { AppError } from './lib/errors.js';
import { errorHandler } from './middlewares/errorHandler.js';

// --- Nhóm /api (công khai & nghiệp vụ chung) ---
import { authRouter } from './modules/p1-auth/routes.js';
import { locationsRouter } from './modules/p2-profile/routes.js'; // SE-33 (GET /api/locations/provinces)
import { bookingRouter } from './modules/p5-booking/routes.js'; // SE-37, SE-39 (/api/specialties, /api/doctors/:doctorId/slots, POST /api/appointments)
import { appointmentsListRouter } from './modules/p10-appointments/routes.js'; // SE-53 (GET /api/appointments)
import { paymentRouter } from './modules/p8-payment/routes.js'; // SE-43 (GET /:id/payment-info, POST /:id/pay)
import { cancelRouter } from './modules/p11-cancel/routes.js'; // SE-55 (POST /:id/cancel)
import { emailRouter } from './modules/p12-email/routes.js'; // SE-57 (POST /:id/send-reminder)
import { invoiceRouter } from './modules/p17-invoice/routes.js'; // SE-63 (GET /:id/invoice, /:id/invoice.pdf)
import { ticketRouter } from './modules/p9-ticket/routes.js'; // SE-45 (GET /api/appointments/:id)
import { examFilesRouter } from './modules/p13-exam-results/routes.js'; // SE-59 (GET /api/files/exam-images/:imageId)
// import { articlesRouter } from './modules/p18-articles/routes.js'; // SE-65 (GET /api/articles, /:slug)

// --- Nhóm /api/me (bệnh nhân về chính mình) ---
import { profileRouter } from './modules/p2-profile/routes.js'; // SE-33 (GET, PUT /api/me/profile)
import { notificationsRouter } from './modules/p12-notifications/routes.js'; // SE-76 (/api/me/notifications)
import { examResultsRouter } from './modules/p13-exam-results/routes.js'; // SE-59 (/api/me/exam-results)
import { remindersRouter } from './modules/p15-reminders/routes.js'; // SE-61 (/api/me/medication-reminders)

// --- Nhóm /api/doctor (chỉ dành cho bác sĩ) ---
import { doctorScheduleRouter } from './modules/d2-schedule/routes.js'; // SE-49 (GET /api/doctor/schedule)
import { doctorProfileRouter } from './modules/d1-profile/routes.js'; // SE-47 (GET /api/doctor/me)
import { doctorAppointmentsRouter } from './modules/d3-appointments/routes.js'; // SE-51 (GET /api/doctor/appointments, /:id)
import { visitStatusRouter } from './modules/d4-visit-status/routes.js'; // SE-67 (PATCH /api/doctor/appointments/:id/visit-status)
import { examResultRouter } from './modules/d5-exam-result/routes.js'; // SE-69 (/api/doctor/appointments/:id/exam-result, /images)
import { doctorLabResultsRouter } from './modules/d5c-lab-results/routes.js'; // SE-85 (GET /api/doctor/lab-results)
import { doctorPrescriptionsRouter } from './modules/d5b-prescriptions/routes.js'; // SE-83 (GET /api/doctor/prescriptions)
import { doctorPatientsRouter } from './modules/d6a-patients/routes.js'; // SE-81 (GET /api/doctor/patients)
import { doctorPatientRecordRouter } from './modules/d6-patient-record/routes.js'; // SE-71 (GET /api/doctor/patients/:patientId)

// --- Nhóm /api/admin (chỉ dành cho quản trị viên) ---
import { adminAuditLogsRouter } from './modules/a7-audit-logs/routes.js'; // SE-111 (GET /api/admin/audit-logs, /actors)
import { adminPatientsRouter } from './modules/a3-patients/routes.js'; // SE-103 (GET /api/admin/patients, PATCH /api/admin/users/:userId/lock)
import { adminDoctorsRouter } from './modules/a5-doctors/routes.js'; // SE-107 (GET, POST /api/admin/doctors, PATCH /api/admin/doctors/:id/accepting)
import { adminPaymentsRouter } from './modules/a6-payments/routes.js'; // SE-109 (GET /api/admin/payments)
import { adminSpecialtiesRouter } from './modules/a4-specialties/routes.js'; // SE-105 (GET /api/admin/specialties, PATCH /api/admin/specialties/:id)
import { adminAppointmentsRouter } from './modules/a2-appointments/routes.js'; // SE-101 (GET /api/admin/appointments)
import { adminDashboardRouter } from './modules/a1-dashboard/routes.js'; // SE-99 (GET /api/admin/stats/*)

const app = express();

app.use(express.json());
app.use(cookieParser());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// --- Nhóm /api ---
app.use('/api/auth', authRouter);
app.use('/api/locations', locationsRouter); // SE-33
app.use('/api', bookingRouter); // SE-37, SE-39
app.use('/api/appointments', appointmentsListRouter); // SE-53
app.use('/api/appointments', paymentRouter); // SE-43
app.use('/api/appointments', cancelRouter); // SE-55
app.use('/api/appointments', emailRouter); // SE-57
app.use('/api/appointments', invoiceRouter); // SE-63
app.use('/api/appointments', ticketRouter); // SE-45
app.use('/api/files', examFilesRouter); // SE-59
// app.use('/api/articles', articlesRouter); // SE-65

// --- Nhóm /api/me ---
app.use('/api/me/profile', profileRouter); // SE-33
app.use('/api/me/notifications', notificationsRouter); // SE-76
app.use('/api/me/exam-results', examResultsRouter); // SE-59
app.use('/api/me/medication-reminders', remindersRouter); // SE-61

// --- Nhóm /api/doctor ---
app.use('/api/doctor/schedule', doctorScheduleRouter); // SE-49
app.use('/api/doctor/me', doctorProfileRouter); // SE-47
app.use('/api/doctor/appointments', doctorAppointmentsRouter); // SE-51
app.use('/api/doctor/appointments', visitStatusRouter); // SE-67
app.use('/api/doctor/appointments', examResultRouter); // SE-69
app.use('/api/doctor/lab-results', doctorLabResultsRouter); // SE-85
app.use('/api/doctor/prescriptions', doctorPrescriptionsRouter); // SE-83
app.use('/api/doctor/patients', doctorPatientsRouter); // SE-81
app.use('/api/doctor/patients', doctorPatientRecordRouter); // SE-71

// --- Nhóm /api/admin ---
app.use('/api/admin', adminAuditLogsRouter); // SE-111
app.use('/api/admin', adminPatientsRouter); // SE-103
app.use('/api/admin', adminDoctorsRouter); // SE-107
app.use('/api/admin', adminPaymentsRouter); // SE-109
app.use('/api/admin', adminSpecialtiesRouter); // SE-105
app.use('/api/admin', adminAppointmentsRouter); // SE-101
app.use('/api/admin', adminDashboardRouter); // SE-99

app.use('/api', (_req, _res, next) => {
  next(new AppError('NOT_FOUND'));
});

// Bản production: phục vụ giao diện đã build, mọi đường dẫn không phải /api trả về index.html
if (process.env.NODE_ENV === 'production') {
  const clientDist = fileURLToPath(new URL('../../client/dist', import.meta.url));
  app.use(express.static(clientDist));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile('index.html', { root: clientDist });
  });
}

app.use(errorHandler);

export default app;
