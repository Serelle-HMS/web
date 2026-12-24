import { AdminOverviewPage } from './PreviewAdminOverviewPage';
import {
  AdminAppointmentsPage,
  AdminPaymentsPage,
  AdminAuditLogsPage,
} from './PreviewAdminOperationsPages';
import {
  AdminPatientsPage,
  AdminSpecialtiesPage,
  AdminDoctorsPage,
  AdminArticlesPage,
} from './PreviewAdminManagementPages';
import { HealthArticlesPage } from './PreviewHealthArticlesPage';
import { DoctorDayPage, DoctorProfilePage, DoctorWeekPage } from './PreviewDoctorPages';
import {
  DoctorAmendmentsPage,
  DoctorExamResultPage,
  DoctorLabResultsPage,
  DoctorPatientRecordPage,
  DoctorPatientsPage,
  DoctorPrescriptionsPage,
} from './PreviewDoctorClinicalPages';
import {
  PatientAppointmentsPage,
  PatientResultsPage,
  PatientNotificationsPage,
  PatientProfilePage,
} from './PreviewPatientBookingPages';
import { PatientOverview } from './PreviewPatientOverview';
import { BookingFormPage } from './PreviewBookingFormPage';
import { BookingPreparationPage } from './PreviewBookingPreparationPage';

const screens = {
  AdminOverviewPage,
  AdminAppointmentsPage,
  AdminPaymentsPage,
  AdminAuditLogsPage,
  AdminPatientsPage,
  AdminSpecialtiesPage,
  AdminDoctorsPage,
  AdminArticlesPage,
  HealthArticlesPage,
  DoctorDayPage,
  DoctorProfilePage,
  DoctorSchedulePage: DoctorWeekPage,
  DoctorAmendmentsPage,
  DoctorExamResultPage,
  DoctorLabResultsPage,
  DoctorPatientRecordPage,
  DoctorPatientsPage,
  DoctorPrescriptionsPage,
  PatientAppointmentsPage,
  PatientResultsPage,
  PatientNotificationsPage,
  PatientProfilePage,
  PatientOverview,
  BookingFormPage,
  BookingPreparationPage,
};
export default function PreviewPages({ screen }: { screen: string }) {
  const Screen = screens[screen as keyof typeof screens];
  return (
    <>
      <div
        className="mx-auto mb-3 max-w-[1380px] rounded-lg border border-[#cde4e8] bg-[#eef8f9] px-4 py-2 text-sm text-[#07556b]"
        role="note"
      >
        UI PREVIEW · Dữ liệu minh họa, không gửi thông tin đến máy chủ thật.
      </div>
      {Screen ? <Screen /> : null}
    </>
  );
}
