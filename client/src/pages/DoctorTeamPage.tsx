import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

export function DoctorTeamPage() {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    heading.current?.focus({ preventScroll: true });
  }, []);

  return (
    <section className="home-shell py-16" aria-labelledby="doctor-team-title">
      <h1
        id="doctor-team-title"
        ref={heading}
        tabIndex={-1}
        className="text-heading-40 text-forest outline-none"
      >
        Đội ngũ bác sĩ
      </h1>
      <p className="mt-3 text-body-16 text-ink-secondary">
        Thông tin đội ngũ bác sĩ đang được cập nhật.
      </p>
      <Link
        to="/#bac-si"
        className="mt-6 inline-block text-body-14-medium text-jade-text hover:underline"
      >
        Về Trang chủ
      </Link>
    </section>
  );
}
