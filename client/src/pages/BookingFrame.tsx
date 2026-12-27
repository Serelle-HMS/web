import { type ReactNode, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../api/client';
import { CareBanner } from '../components/CareBanner';
import './BookingJourney.css';

export function BookingFrame({
  title,
  subtitle,
  step,
  children,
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

  const demoNotice = null;

  return (
    <section
      className={step ? 'booking-flow booking-flow--steps' : 'booking-flow'}
      aria-label={title}
    >
      {step === 1 ? (
        <CareBanner title={title} photo="guide">
          {subtitle ?? 'Chọn chuyên khoa để xem bác sĩ, giờ khám và chi phí.'}
        </CareBanner>
      ) : (
        <header className="booking-heading">
          {step && (
            <nav aria-label="Tiến trình đặt khám" className="mb-6">
              <ol className="booking-template-progress">
                <li className="booking-step-complete">
                  <b aria-hidden="true">✓</b> Thông tin lịch khám
                </li>
                <li aria-current="step">
                  <b aria-hidden="true">2</b> Xác nhận &amp; thanh toán
                </li>
              </ol>
            </nav>
          )}
          <h1 className="site-title">{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </header>
      )}
      {demoPlacement === 'header' && demoNotice}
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
    error instanceof ApiError
      ? error.status === 404
        ? 'Chưa thể truy cập mục này. Hãy thử lại sau.'
        : error.message
      : 'Chưa tải được thông tin. Kiểm tra kết nối và thử lại.';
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
