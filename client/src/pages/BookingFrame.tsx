import { type ReactNode, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../api/client';
import { USE_MOCKS } from '../api/mocks';
import { Stepper } from '../components';
import './BookingJourney.css';

export function BookingFrame({
  title,
  subtitle,
  step,
  children,
  bookingRecord = false,
  demoPlacement = 'header',
}: {
  title: string;
  subtitle?: string;
  step?: 1 | 2 | 3 | 4;
  children: ReactNode;
  bookingRecord?: boolean;
  demoPlacement?: 'header' | 'footer';
}) {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [title]);

  const demoNotice =
    USE_MOCKS && (step || bookingRecord) ? (
      <p
        className={
          demoPlacement === 'footer' ? 'booking-muted booking-ticket-demo' : 'booking-muted'
        }
      >
        Bản demo SERELLE · Hồ sơ bác sĩ tham khảo từ BVĐK Tâm Anh. Lịch và thanh toán là mô phỏng.
      </p>
    ) : null;

  return (
    <section className="booking-flow" aria-label={title}>
      {step && (
        <div className="booking-progress">
          <Stepper currentStep={step} />
          <p>Bước {step}/4</p>
        </div>
      )}
      <header className="booking-heading">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
        {demoPlacement === 'header' && demoNotice}
      </header>
      {children}
      {demoPlacement === 'footer' && demoNotice}
    </section>
  );
}

export function BookingMessage({
  loading,
  error,
  onRetry,
}: {
  loading?: boolean;
  error?: unknown;
  onRetry?: () => void;
}) {
  if (loading)
    return (
      <p className="booking-panel" role="status">
        Đang tải thông tin…
      </p>
    );
  const message =
    error instanceof ApiError ? error.message : 'Không tải được thông tin. Vui lòng thử lại.';
  return (
    <div className="booking-panel">
      <p role="alert">{message}</p>
      {onRetry && (
        <button
          type="button"
          className="booking-button booking-button--secondary"
          onClick={onRetry}
        >
          Thử lại
        </button>
      )}
    </div>
  );
}

export function BookingBack({ to, children = 'Quay lại' }: { to: string; children?: ReactNode }) {
  return (
    <Link className="booking-button booking-button--secondary" to={to}>
      {children}
    </Link>
  );
}
