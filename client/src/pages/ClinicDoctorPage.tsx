import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { DoctorPortrait } from '../components/PublicDoctorCard';
import {
  clinicDoctorsQuery,
  profilePath,
  specialtiesQuery,
  schedulePath,
} from '../lib/clinicDoctors';
import { getDoctorExtraProfile } from '../lib/doctorProfilesExtra';
import { BookingMessage } from './BookingFrame';
import './ClinicDoctorPage.css';

export function ClinicDoctorPage() {
  const params = useParams();
  const { state } = useLocation();
  const specialtyId = Number(params.specialtyId);
  const doctorId = Number(params.doctorId);
  const specialties = useQuery(specialtiesQuery);
  const specialty = specialties.data?.find((item) => item.id === specialtyId);
  const doctors = useQuery({ ...clinicDoctorsQuery(specialtyId), enabled: !!specialty });
  const doctor = doctors.data?.find((item) => item.id === doctorId);

  const alternatives =
    doctor?.previewPhoto === undefined
      ? []
      : (specialties.data ?? []).flatMap((item) => {
          const match = item.doctors.find(
            (entry) => entry.title === doctor.title && entry.fullName === doctor.fullName,
          );
          return match && item.id !== specialtyId
            ? [{ name: item.name, path: profilePath(item.id, match.id) }]
            : [];
        });

  const back =
    typeof state?.directory === 'string' &&
    /^\/(doi-ngu-bac-si|chuyen-khoa|dat-lich\/bac-si)([/?]|$)/.test(state.directory)
      ? state.directory
      : '/doi-ngu-bac-si';

  const backLabel = back.startsWith('/chuyen-khoa')
    ? `Quay lại ${specialty?.name ?? 'Chuyên khoa'}`
    : back.startsWith('/dat-lich/')
      ? 'Quay lại Lịch khám'
      : 'Quay lại Đội ngũ bác sĩ';

  const cleanScope = doctor?.scopeText?.replace(/^\[Mẫu\]\s*/, '').trim();
  const cleanExperience = doctor?.experience?.replace(/^\[Mẫu\]\s*/, '').trim();
  const cleanTags = (doctor?.tags ?? [])
    .map((tag) => tag.replace(/^\[Mẫu\]\s*/, '').trim())
    .filter(Boolean);
  const expertiseItems = cleanTags.length ? cleanTags : (specialty?.scope ?? []);

  const normalizedTitle = doctor?.title?.trim();
  const displayName =
    doctor &&
    normalizedTitle &&
    !doctor.fullName.toUpperCase().startsWith(normalizedTitle.toUpperCase())
      ? `${normalizedTitle} ${doctor.fullName}`
      : doctor?.fullName;

  const extra =
    doctor && specialty
      ? getDoctorExtraProfile({
          id: doctor.id,
          title: doctor.title,
          specialtyName: specialty.name,
          experience: cleanExperience,
        })
      : null;

  return (
    <section className="clinic-profile">
      <div className="clinic-profile__banner">
        <div className="clinic-profile__container">
          <Link to={back} className="clinic-back-link">
            <ArrowLeft size={17} aria-hidden="true" />
            <span>{backLabel}</span>
          </Link>
        </div>
      </div>

      <div className="clinic-profile__container">
        {specialties.isPending ||
        specialties.isError ||
        (specialty && (doctors.isPending || doctors.isError)) ? (
          <BookingMessage
            loading={specialties.isPending || (!!specialty && doctors.isPending)}
            error={specialties.error ?? doctors.error}
            onRetry={() => void (specialties.isError ? specialties.refetch() : doctors.refetch())}
          />
        ) : !specialty || !doctor ? (
          <div className="clinic-not-found">
            <h1 className="site-title">Không tìm thấy hồ sơ bác sĩ</h1>
            <Link className="clinic-sidebar__cta" to="/doi-ngu-bac-si">
              Xem danh sách bác sĩ <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div className="clinic-feature">
            <aside className="clinic-sidebar">
              <div className="clinic-portrait-frame">
                <DoctorPortrait doctor={doctor} />
              </div>
              <h1 className="clinic-sidebar__name">{displayName}</h1>
              <p className="clinic-sidebar__meta">{specialty.name}</p>
              <Link
                className="clinic-sidebar__cta"
                to={schedulePath(specialty.id, doctor.id)}
              >
                <span>Đặt lịch hẹn</span>
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
              {alternatives.map((item) => (
                <Link className="clinic-other" key={item.path} to={item.path} state={state}>
                  Xem lịch khoa {item.name} <ArrowRight size={15} />
                </Link>
              ))}
            </aside>

            <div className="clinic-bio">
              <section className="clinic-section">
                <h2>Giới thiệu</h2>
                <p>
                  {cleanExperience ? `${cleanExperience} ` : ''}
                  {cleanScope || specialty.shortDescription}
                </p>
                {extra && (
                  <p className="clinic-years-line">
                    <strong>Số năm công tác:</strong> {extra.years} năm
                  </p>
                )}
              </section>

              {extra && (
                <section className="clinic-section">
                  <h2>Chứng chỉ</h2>
                  <ul className="clinic-cert-list">
                    {extra.certificates.map((cert) => (
                      <li key={cert}>{cert}</li>
                    ))}
                  </ul>
                </section>
              )}

              {extra && (
                <section className="clinic-section">
                  <h2>Kinh nghiệm làm việc</h2>
                  <h3 className="clinic-subsection-title">Quá trình công tác:</h3>
                  <ul>
                    {extra.workHistory.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  <h3 className="clinic-subsection-title">Kinh nghiệm và đào tạo:</h3>
                  <ul>
                    {extra.education.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </section>
              )}

              {!!expertiseItems.length && (
                <section className="clinic-section">
                  <h2>Chuyên môn &amp; Điều trị</h2>
                  <ul>
                    {expertiseItems.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
