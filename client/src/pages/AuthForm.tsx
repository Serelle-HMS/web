import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { specialtiesQuery } from '../lib/clinicDoctors';
import { formatDateVN, isWithinBookingWindow } from '../lib/time';
import './AuthForm.css';

export function AuthForm({
  title,
  children,
  variant,
}: {
  title: string;
  children: ReactNode;
  variant?: 'login';
}) {
  const { state } = useLocation();
  const schedule = state?.from?.pathname === '/dat-lich/bac-si';
  const params = new URLSearchParams(state?.from?.search);
  const { data } = useQuery({ ...specialtiesQuery, enabled: schedule });
  const specialty = data?.find((item) => item.id === Number(params.get('specialtyId')));
  const doctor = specialty?.doctors.find(
    (item) => item.id === Number(params.get('preferredDoctorId') ?? params.get('doctorId')),
  );
  const date = params.get('date');
  const isLogin = variant === 'login';
  const fromBooking = state?.from?.pathname?.startsWith('/dat-lich/');
  return (
    <div className={isLogin ? 'auth-layout auth-layout--login' : 'auth-layout'}>
      <section className="auth-form" aria-labelledby="auth-form-title">
        <h1 className="site-title" id="auth-form-title">
          {title}
        </h1>
        {fromBooking && !specialty && (
          <p className="auth-form__description">
            Đăng nhập bằng tài khoản bệnh nhân để tiếp tục đặt lịch.
          </p>
        )}
        {schedule && specialty && (
          <div className="auth-resume">
            <strong>{doctor ? doctor.title + ' ' + doctor.fullName : 'Đặt lịch khám'}</strong>
            <dl className="auth-resume__meta">
              <div>
                <dt>Chuyên khoa</dt>
                <dd>{specialty.name}</dd>
              </div>
              {date && isWithinBookingWindow(date) && (
                <div>
                  <dt>Ngày khám</dt>
                  <dd>{formatDateVN(date)}</dd>
                </div>
              )}
            </dl>
          </div>
        )}
        {children}
      </section>
      {!isLogin && (
        <img className="auth-layout__image" src="/images/clinic/about-care-clean.jpg" alt="" />
      )}
    </div>
  );
}
