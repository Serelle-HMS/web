import { CalendarDays, ClipboardList, FileText, NotebookPen, Pill } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MOCK_SPECIALTIES } from '../api/mocks/specialties.mock';
import type { Specialty } from '../api/types';
import { OrganDisplay } from '../components/glass/OrganDisplay';
import { useAuth } from '../contexts/AuthContext';
import { SPECIALTY_ORGANS, SPECIALTY_PATHS } from '../lib/specialty-paths';
import { SPECIALTY_DOCTOR_PROFILES } from '../lib/specialty-doctor-profiles';
import { SPECIALTY_TAB_CONTENT } from '../lib/specialty-tab-content';
import './SpecialtyPage.css';

const tabs = [
  { id: 'scope', label: 'Phạm vi thăm khám' },
  { id: 'doctors', label: 'Bác sĩ phụ trách' },
  { id: 'notes', label: 'Lưu ý' },
] as const;

function SpecialtyTabs({ specialty, bookingHref }: { specialty: Specialty; bookingHref: string }) {
  const [active, setActive] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const doctors = SPECIALTY_DOCTOR_PROFILES[specialty.id] ?? [];
  const { scope, notes } = SPECIALTY_TAB_CONTENT[specialty.id];
  const noteIcons = [ClipboardList, Pill, FileText, NotebookPen];

  function handleTabKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = tabs.length - 1;
    const next = {
      ArrowLeft: index === 0 ? last : index - 1,
      ArrowRight: index === last ? 0 : index + 1,
      Home: 0,
      End: last,
    }[event.key as 'ArrowLeft' | 'ArrowRight' | 'Home' | 'End'];
    if (next === undefined) return;
    event.preventDefault();
    setActive(next);
    buttons.current[next]?.focus({ preventScroll: true });
  }

  return (
    <>
      <div className="specialty-detail__tablist" role="tablist" aria-label="Thông tin chuyên khoa">
        {tabs.map(({ id, label }, index) => (
          <button
            key={id}
            ref={(node) => {
              buttons.current[index] = node;
            }}
            type="button"
            role="tab"
            id={`detail-tab-${id}`}
            aria-controls={`detail-panel-${id}`}
            aria-selected={active === index}
            tabIndex={active === index ? 0 : -1}
            onClick={() => setActive(index)}
            onKeyDown={(event) => handleTabKey(event, index)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="specialty-detail__panels">
        <section
          className="specialty-detail__panel"
          role="tabpanel"
          id="detail-panel-scope"
          aria-labelledby="detail-tab-scope"
          hidden={active !== 0}
          tabIndex={active === 0 ? 0 : -1}
        >
          <div className="specialty-detail__panel-intro">
            <h2>Phạm vi thăm khám</h2>
          </div>
          <ul className="specialty-detail__grid">
            {scope.map(({ Icon, title, items }) => (
              <li key={title} className="specialty-detail__info">
                <Icon aria-hidden="true" size={30} strokeWidth={1.5} />
                <div>
                  <h3>{title}</h3>
                  <ul className="specialty-detail__conditions">
                    {items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ul>
        </section>
        <section
          className="specialty-detail__panel"
          role="tabpanel"
          id="detail-panel-doctors"
          aria-labelledby="detail-tab-doctors"
          hidden={active !== 1}
          tabIndex={active === 1 ? 0 : -1}
        >
          <div className="specialty-detail__panel-intro">
            <h2>Bác sĩ phụ trách</h2>
            <p>Hồ sơ minh họa từ BVĐK Tâm Anh.</p>
          </div>
          <ul className="specialty-detail__doctors">
            {doctors.map((doctor) => (
              <li key={doctor.slug}>
                <div className="specialty-detail__portrait">
                  <img src={`/images/doctors/${doctor.image}.webp`} alt="" loading="lazy" />
                  <Link
                    className="specialty-detail__booking"
                    to={bookingHref}
                    aria-label={`Đặt lịch hẹn chuyên khoa ${specialty.name} tại SERELLE`}
                  >
                    <CalendarDays size={16} aria-hidden="true" />
                    Đặt lịch hẹn
                  </Link>
                </div>
                <h3>
                  <a href={`https://tamanhhospital.vn/chuyen-gia/${doctor.slug}/`}>{doctor.name}</a>
                </h3>
                <p>{specialty.name}</p>
              </li>
            ))}
          </ul>
        </section>
        <section
          className="specialty-detail__panel"
          role="tabpanel"
          id="detail-panel-notes"
          aria-labelledby="detail-tab-notes"
          hidden={active !== 2}
          tabIndex={active === 2 ? 0 : -1}
        >
          <div className="specialty-detail__panel-intro">
            <h2>Chuẩn bị trước khi khám</h2>
          </div>
          <ul className="specialty-detail__grid">
            {notes.map(({ title, detail }, index) => {
              const Icon = noteIcons[index];
              return (
                <li key={title} className="specialty-detail__info">
                  <Icon aria-hidden="true" size={30} strokeWidth={1.5} />
                  <div>
                    <h3>{title}</h3>
                    <p>{detail}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </>
  );
}

export function SpecialtyPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const bookingHref = user?.role === 'PATIENT' ? '/dat-lich/chuyen-khoa' : '/dang-nhap';
  const specialty = MOCK_SPECIALTIES.find(
    ({ id }) => SPECIALTY_PATHS[id] === `/chuyen-khoa/${slug}`,
  );
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    heading.current?.focus({ preventScroll: true });
  }, [slug]);

  return (
    <section className="specialty-detail" aria-labelledby="specialty-detail-title">
      <div className="specialty-detail__inner">
        <nav className="specialty-detail__breadcrumb" aria-label="Đường dẫn">
          <Link to="/">Trang chủ</Link>
          <span aria-hidden="true">/</span>
          <Link to="/chuyen-khoa">Chuyên khoa</Link>
          {specialty && (
            <>
              <span aria-hidden="true">/</span>
              <span aria-current="page">{specialty.name}</span>
            </>
          )}
        </nav>
        <div className="specialty-detail__hero">
          <div>
            {specialty && <p className="story-kicker specialty-detail__kicker">Chuyên khoa</p>}
            <h1 ref={heading} id="specialty-detail-title" tabIndex={-1}>
              {specialty?.name ?? 'Không tìm thấy chuyên khoa'}
            </h1>
            {specialty && (
              <>
                <p>{specialty.shortDescription}</p>
                <Link className="specialty-detail__booking" to={bookingHref}>
                  Đặt lịch khám
                </Link>
              </>
            )}
          </div>
          {specialty && <OrganDisplay key={specialty.id} organ={SPECIALTY_ORGANS[specialty.id]} />}
        </div>
        {specialty && (
          <SpecialtyTabs key={specialty.id} specialty={specialty} bookingHref={bookingHref} />
        )}
      </div>
    </section>
  );
}
