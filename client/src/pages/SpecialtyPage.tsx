import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

export function SpecialtyPage({ name }: { name: string }) {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    heading.current?.focus({ preventScroll: true });
  }, [name]);

  return (
    <section className="home-shell py-16">
      <Link to="/" className="text-body-14-medium text-jade-text hover:underline">
        Trang chủ
      </Link>
      <h1 ref={heading} tabIndex={-1} className="mt-4 text-heading-40 text-forest outline-none">
        Chuyên khoa {name}
      </h1>
      <p className="mt-3 text-body-16 text-ink-secondary">
        Thông tin chi tiết của chuyên khoa đang được cập nhật.
      </p>
    </section>
  );
}
