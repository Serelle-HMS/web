import { ArrowRight, Building2, CalendarPlus, GraduationCap, Stethoscope } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, type LinkProps } from 'react-router-dom';
import type { DoctorCard as Doctor } from '../api/types';
import { profilePath, schedulePath, type ClinicEntry } from '../lib/clinicDoctors';
import { officialProfileUrl } from '../lib/specialty-doctor-profiles';
import previewStrip from '../pages/home-assets/doctors.webp';
import './PublicDoctorCard.css';
import '../pages/DoctorDirectoryPortraits.css';

export function DoctorPortrait({
  doctor,
  eager = false,
}: {
  doctor: Pick<Doctor, 'fullName' | 'avatarUrl' | 'previewPhoto'>;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState<string>();
  const { fullName, avatarUrl, previewPhoto } = doctor;
  const src = previewPhoto !== undefined ? previewStrip : avatarUrl;
  return (
    <span className="doctor-portrait" aria-hidden="true">
      {src && src !== failed ? (
        <img
          src={src}
          alt=""
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(src)}
          data-strip={previewPhoto !== undefined || undefined}
          style={
            previewPhoto === undefined
              ? undefined
              : {
                  objectPosition: (previewPhoto * 100) / 3 + '% 12%',
                  transformOrigin: (previewPhoto * 100) / 3 + '% 18%',
                }
          }
        />
      ) : (
        <span>
          {fullName
            .split(' ')
            .slice(-2)
            .map((s) => s[0])
            .join('')}
        </span>
      )}
    </span>
  );
}

type ProfileLinkProps = Omit<LinkProps, 'to' | 'state'> & {
  doctor: Doctor;
  specialtyId: number;
};
export function DoctorProfileLink({ doctor, specialtyId, children, ...props }: ProfileLinkProps) {
  const location = useLocation();
  const official = officialProfileUrl(doctor.profileUrl);
  if (official)
    return (
      <a {...props} href={official} rel="noreferrer">
        {children}
        <span className="sr-only"> (hồ sơ gốc trên trang bên ngoài)</span>
      </a>
    );
  return (
    <Link
      {...props}
      to={profilePath(specialtyId, doctor.id)}
      state={{ directory: location.pathname + location.search }}
    >
      {children}
    </Link>
  );
}

export function DoctorCard({
  entry: { doctor, specialty },
  layout = 'horizontal',
}: {
  entry: ClinicEntry;
  layout?: 'horizontal' | 'portraits';
}) {
  const portrait = layout === 'portraits';
  const scope = doctor.scopeText?.replace(/^\[Mẫu\]\s*/, '').trim();
  const experience = doctor.experience?.trim();
  const verifiedExperience = experience && !experience.startsWith('[Mẫu]') ? experience : '';
  const summary = portrait ? scope : verifiedExperience || scope;

  const normalizedTitle = doctor.title?.trim();
  const displayName =
    normalizedTitle && !doctor.fullName.toUpperCase().startsWith(normalizedTitle.toUpperCase())
      ? `${normalizedTitle} ${doctor.fullName}`
      : doctor.fullName;

  if (portrait) {
    return (
      <li className="doctor-card doctor-card--portrait">
        <div className="doctor-card__media">
          <DoctorProfileLink
            doctor={doctor}
            specialtyId={specialty.id}
            className="doctor-card__photo"
            tabIndex={-1}
            aria-label={doctor.fullName}
          >
            <DoctorPortrait doctor={doctor} eager />
          </DoctorProfileLink>
        </div>
        <div className="doctor-card__body">
          <h3>
            <DoctorProfileLink
              doctor={doctor}
              specialtyId={specialty.id}
              className="doctor-profile-link"
            >
              <span>{displayName}</span>
            </DoctorProfileLink>
          </h3>
          {summary && <p className="doctor-card__summary">{summary}</p>}
          <div className="doctor-card__action">
            <Link
              className="doctor-schedule-link"
              to={schedulePath(specialty.id, doctor.id)}
              aria-label={'Đặt lịch khám với ' + doctor.fullName}
            >
              <span>Đặt lịch khám</span>
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </li>
    );
  }

  return (
    <li className="doctor-card doctor-card--nam-saigon">
      <div className="doctor-card__media">
        <DoctorProfileLink
          doctor={doctor}
          specialtyId={specialty.id}
          className="doctor-card__photo"
          tabIndex={-1}
          aria-label={doctor.fullName}
        >
          <DoctorPortrait doctor={doctor} />
        </DoctorProfileLink>
        <Link
          className="doctor-schedule-link"
          to={schedulePath(specialty.id, doctor.id)}
          aria-label={'Đặt lịch hẹn với ' + doctor.fullName}
        >
          <CalendarPlus size={16} strokeWidth={2} aria-hidden="true" />
          <span>Đặt lịch hẹn</span>
        </Link>
      </div>
      <div className="doctor-card__body">
        <h3>
          <DoctorProfileLink
            doctor={doctor}
            specialtyId={specialty.id}
            className="doctor-profile-link"
          >
            <span>{displayName}</span>
          </DoctorProfileLink>
        </h3>
        <ul className="doctor-card__meta">
          <li>
            <GraduationCap size={18} strokeWidth={1.75} aria-hidden="true" />
            <span>{normalizedTitle || 'Bác sĩ chuyên khoa'}</span>
          </li>
          {summary && (
            <li>
              <Building2 size={18} strokeWidth={1.75} aria-hidden="true" />
              <span>{summary}</span>
            </li>
          )}
          <li>
            <Stethoscope size={18} strokeWidth={1.75} aria-hidden="true" />
            <span>{specialty.name}</span>
          </li>
        </ul>
      </div>
    </li>
  );
}
