import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { api } from '../api/client';
import type { AppointmentListResponse, ExamResultDetail, ExamResultListItem } from '../api/types';
import { useAuth } from '../contexts/AuthContext';
import { statusLabels, ticketPath } from '../lib/bookingJourney';
import { schedulePath } from '../lib/clinicDoctors';
import { formatDateVN, formatShortDateVN, formatTimeSlot, isSlotEnded, todayVN } from '../lib/time';
import { CareBanner } from '../components/CareBanner';
import './PatientPortal.css';

const sections = [
  ['/tong-quan', 'Tổng quan'],
  ['/dat-lich/chuyen-khoa', 'Đặt lịch khám'],
  ['/lich-hen', 'Lịch hẹn của tôi'],
  ['/ket-qua-kham', 'Kết quả và đơn thuốc'],
  ['/ho-so', 'Hồ sơ cá nhân'],
] as const;

export function PatientNavigation() {
  return (
    <nav className="patient-navigation" aria-label="Điều hướng bệnh nhân">
      {sections.map(([to, label]) => (
        <NavLink key={to} to={to}>
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

function Retry({ children, retry }: { children: string; retry: () => void }) {
  return (
    <div role="status">
      <p>{children}</p>
      <button className="portal-text-action" onClick={retry}>
        Thử lại
      </button>
    </div>
  );
}

export function PatientOverview() {
  const { user } = useAuth();
  const appointments = useQuery({
    queryKey: ['appointments', 'list', 'ALL'],
    queryFn: ({ signal }) =>
      api.get<AppointmentListResponse>('/api/appointments?status=ALL', { signal }),
  });
  const results = useQuery({
    queryKey: ['exam-results'],
    queryFn: ({ signal }) => api.get<ExamResultListItem[]>('/api/me/exam-results', { signal }),
  });
  const next =
    appointments.data &&
    [...appointments.data.today, ...appointments.data.upcoming].find(
      (item) => item.status !== 'CANCELLED' && !isSlotEnded(item.date, item.timeSlot),
    );
  const latest = results.data?.[0];
  const visit = useQuery({
    queryKey: ['exam-results', latest?.appointmentId],
    queryFn: ({ signal }) =>
      api.get<ExamResultDetail>('/api/me/exam-results/' + latest!.appointmentId, { signal }),
    enabled: !!latest,
  });
  const followUp = visit.data?.followUpDate;
  const prescription = results.data?.find((item) => item.medicationCount > 0);
  const detail = (id: number) => '/ket-qua-kham?appointmentId=' + id;
  return (
    <section className="patient-overview">
      <CareBanner title={user?.fullName ? 'Xin chào, ' + user.fullName : 'Xin chào bạn'} photo="guide">
        <Link className="booking-button" to="/dat-lich/chuyen-khoa">Đặt lịch khám</Link>
      </CareBanner>
      <div className="portal-columns">
        <section className="portal-card">
          <div className="portal-card__head">
            <h2>Lịch khám sắp tới</h2>
            {next && (
              <span className="portal-status-pill" data-state={next.status}>
                {statusLabels[next.status]}
              </span>
            )}
          </div>
          {appointments.isPending ? (
            <p role="status">Đang tải lịch hẹn…</p>
          ) : appointments.isError ? (
            <Retry retry={() => void appointments.refetch()}>Chưa tải được lịch hẹn của bạn.</Retry>
          ) : next ? (
            <>
              <div className="portal-card__body">
                <h3>{formatDateVN(next.date)}</h3>
                <p>
                  {formatTimeSlot(next.timeSlot)} · {next.specialty.name}
                </p>
                <p>
                  {next.doctor.title} {next.doctor.fullName}
                </p>
                <p className="portal-card__sub">
                  {[next.doctor.room, next.doctor.floor, next.clinic.address]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
              <Link className="portal-card__action" to={ticketPath(next.id)}>
                Xem phiếu khám
              </Link>
            </>
          ) : (
            <p>Bạn chưa có lịch hẹn sắp tới. Chọn “Đặt lịch khám” để tìm ngày và giờ phù hợp.</p>
          )}
        </section>
        <section className="portal-card">
          <div className="portal-card__head">
            <h2>Kết quả khám gần nhất</h2>
          </div>
          {results.isPending ? (
            <p role="status">Đang tải kết quả…</p>
          ) : results.isError ? (
            <Retry retry={() => void results.refetch()}>Chưa tải được kết quả khám.</Retry>
          ) : latest ? (
            <>
              <div className="portal-card__body">
                <h3>{latest.specialty.name}</h3>
                <p>
                  {formatDateVN(latest.date)} · {latest.doctorName}
                </p>
                <p>{latest.summary}</p>
                {followUp && followUp >= todayVN() && (
                  <p>
                    Bác sĩ hẹn tái khám ngày {formatDateVN(followUp)}.{' '}
                    {visit.data && (
                      <Link
                        className="font-semibold text-brand-ink hover:text-brand"
                        to={schedulePath(
                          visit.data.specialty.id,
                          visit.data.doctor.id,
                          followUp,
                          {
                            followUpFrom: visit.data.appointmentId,
                            reason: `Tái khám theo kết quả ngày ${formatShortDateVN(visit.data.date)}`,
                          },
                        )}
                      >
                        Đặt lịch ngay
                      </Link>
                    )}
                  </p>
                )}
              </div>
              <Link className="portal-card__action" to={detail(latest.appointmentId)}>
                Xem kết quả khám
              </Link>
            </>
          ) : (
            <p>Kết quả sẽ xuất hiện ở đây sau khi bác sĩ hoàn tất lượt khám.</p>
          )}
        </section>
      </div>
      <section className="portal-records">
        <h2>Hồ sơ sức khỏe</h2>
        <div className="portal-records__list">
          <Link to="/ket-qua-kham">
            <span>Lịch sử khám</span>
            <ArrowUpRight aria-hidden="true" />
          </Link>
          {prescription && (
            <Link to={detail(prescription.appointmentId)}>
              <span>Đơn thuốc gần nhất</span>
              <ArrowUpRight aria-hidden="true" />
            </Link>
          )}
          <Link to="/ho-so">
            <span>Thông tin cá nhân và dị ứng</span>
            <ArrowUpRight aria-hidden="true" />
          </Link>
          <Link to="/thong-bao">
            <span>Thông báo</span>
            <ArrowUpRight aria-hidden="true" />
          </Link>
        </div>
      </section>
    </section>
  );
}
