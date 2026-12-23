import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useClinicDirectory } from '../lib/clinicDoctors';
import { normalizeSearchText } from '../lib/normalizeSearchText';
import { DoctorCard } from './PublicDoctorCard';

const pageSize = 8;

function DoctorCarousel({ children }: { children: ReactNode }) {
  const track = useRef<HTMLUListElement>(null);
  const [scrollable, setScrollable] = useState(false);
  useEffect(() => {
    const list = track.current;
    if (!list) return;
    const observer = new ResizeObserver(() =>
      setScrollable(list.scrollWidth > list.clientWidth + 1),
    );
    observer.observe(list);
    return () => observer.disconnect();
  }, [children]);

  function move(direction: number) {
    const list = track.current;
    if (!list || list.children.length < 2) return;
    const step =
      list.children[1].getBoundingClientRect().left - list.children[0].getBoundingClientRect().left;
    const end = list.scrollWidth - list.clientWidth;
    let left = list.scrollLeft + step * direction;
    if (direction > 0 && list.scrollLeft >= end - 1) left = 0;
    if (direction < 0 && list.scrollLeft <= 1) left = end;
    list.scrollTo({ left });
  }
  return (
    <div className="doctor-carousel">
      <ul ref={track} className="doctor-grid doctor-grid--portraits">
        {children}
      </ul>
      {scrollable && (
        <>
          <button type="button" aria-label="Bác sĩ trước" onClick={() => move(-1)}>
            <ArrowLeft size={20} />
          </button>
          <button type="button" aria-label="Bác sĩ tiếp theo" onClick={() => move(1)}>
            <ArrowRight size={20} />
          </button>
        </>
      )}
    </div>
  );
}

export function DoctorResults({
  specialtyId,
  query = '',
  showAll = false,
  layout = 'horizontal',
}: {
  specialtyId?: number;
  query?: string;
  showAll?: boolean;
  layout?: 'horizontal' | 'portraits';
}) {
  const gridClass = layout === 'portraits' ? 'doctor-grid doctor-grid--portraits' : 'doctor-grid';
  const [params, setParams] = useSearchParams();
  const section = useRef<HTMLElement>(null);
  const clinic = useClinicDirectory(specialtyId);
  const search = normalizeSearchText(query);
  const matches = clinic.entries.filter(({ doctor }) =>
    normalizeSearchText(doctor.title + ' ' + doctor.fullName).includes(search),
  );
  const total = matches.length;
  const unpaged = showAll || layout === 'portraits';
  const pages = unpaged ? 1 : Math.ceil(total / pageSize);
  const requested = Number(params.get('page'));
  const page =
    Number.isSafeInteger(requested) && requested > 0 && requested <= pages ? requested : 1;
  const start = (page - 1) * pageSize;
  const roster = unpaged ? matches : matches.slice(start, start + pageSize);
  const cards = roster.map((entry) => (
    <DoctorCard key={entry.doctor.id} entry={entry} layout={layout} />
  ));
  function go(n: number) {
    const next = new URLSearchParams(params);
    if (n > 1) next.set('page', String(n));
    else next.delete('page');
    setParams(next);
    section.current?.focus({ preventScroll: true });
    section.current?.scrollIntoView({ block: 'start' });
  }
  if (clinic.pending)
    return (
      <div role="status" className={gridClass}>
        <span className="sr-only">Đang tải danh sách bác sĩ…</span>
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="doctor-card doctor-card--loading" aria-hidden="true">
            <span className="doctor-card__media" />
            <span className="doctor-card__body">
              <span />
              <span />
            </span>
          </div>
        ))}
      </div>
    );
  return (
    <section
      ref={section}
      tabIndex={-1}
      className="doctor-results"
      aria-label={showAll ? 'Kết quả tìm bác sĩ' : 'Danh sách bác sĩ'}
    >
      {clinic.failed && (
        <div className="directory-notice" role="alert">
          Chưa tải được đầy đủ danh sách bác sĩ.{' '}
          <button type="button" onClick={clinic.retry}>
            Thử lại
          </button>
        </div>
      )}
      {!total && !clinic.failed && (
        <div className="directory-notice">
          <h2>Không tìm thấy bác sĩ phù hợp</h2>
          <p>
            {search
              ? 'Thử nhập tên ngắn hơn hoặc đổi chuyên khoa.'
              : 'Chuyên khoa này chưa có bác sĩ trong danh sách.'}
          </p>
        </div>
      )}
      {roster.length > 0 && (
        <>
          {showAll && <h2 className="sr-only">Danh sách bác sĩ</h2>}
          {layout === 'portraits' ? (
            <DoctorCarousel>{cards}</DoctorCarousel>
          ) : (
            <ul className={gridClass}>{cards}</ul>
          )}
        </>
      )}
      {pages > 1 && (
        <nav className="doctor-pagination" aria-label="Trang kết quả">
          <button
            type="button"
            disabled={page === 1}
            onClick={() => go(page - 1)}
            aria-label="Trang trước"
          >
            <ChevronLeft size={17} />
          </button>
          {Array.from({ length: pages }, (_, index) => (
            <button
              type="button"
              key={index}
              onClick={() => go(index + 1)}
              aria-label={'Trang ' + (index + 1)}
              aria-current={page === index + 1 ? 'page' : undefined}
            >
              {index + 1}
            </button>
          ))}
          <button
            type="button"
            disabled={page === pages}
            onClick={() => go(page + 1)}
            aria-label="Trang sau"
          >
            <ChevronRight size={17} />
          </button>
        </nav>
      )}
    </section>
  );
}
