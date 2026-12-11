import { useEffect, useRef, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { MOCK_SPECIALTIES } from '../api/mocks/specialties.mock';
import { OrganDisplay } from '../components/glass/OrganDisplay';
import { SPECIALTY_ORGANS, SPECIALTY_PATHS } from '../lib/specialty-paths';
import './SpecialtyDirectoryPage.css';

export function SpecialtyDirectoryPage() {
  const heading = useRef<HTMLHeadingElement>(null);
  const grid = useRef<HTMLUListElement>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    heading.current?.focus({ preventScroll: true });
    if (!grid.current || !window.IntersectionObserver) return;
    const items = [...grid.current.children] as HTMLElement[];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          (entry.target as HTMLElement).dataset.reveal = 'visible';
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.15 },
    );
    for (const item of items) {
      item.dataset.reveal = 'pending';
      observer.observe(item);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <section
      className="specialty-directory specialty-directory--catalog"
      aria-labelledby="directory-title"
    >
      <nav className="specialty-directory__breadcrumb" aria-label="Đường dẫn">
        <Link to="/">Trang chủ</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Chuyên khoa</span>
      </nav>
      <div className="specialty-directory__intro">
        <h1 ref={heading} tabIndex={-1} id="directory-title">
          Khám phá các chuyên khoa
        </h1>
        <p>Tìm hiểu phạm vi thăm khám của từng chuyên khoa tại SERELLE.</p>
      </div>
      <ul className="specialty-directory__grid" ref={grid}>
        {MOCK_SPECIALTIES.map(({ id, name, shortDescription }, index) => (
          <li key={id} style={{ '--entry-delay': `${(index % 3) * 55}ms` } as CSSProperties}>
            <Link to={SPECIALTY_PATHS[id]} aria-labelledby={`specialty-name-${id}`}>
              <OrganDisplay organ={SPECIALTY_ORGANS[id]} hoverRotation />
              <div>
                <h2 id={`specialty-name-${id}`}>{name}</h2>
                <p>{shortDescription}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
