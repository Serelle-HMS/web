import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Specialty } from '../api/types';
import { SPECIALTY_PATHS, specialtyPhoto } from '../lib/specialty-paths';
import './SpecialtyList.css';

export function SpecialtyList({
  specialties,
  carousel = false,
}: {
  specialties: Specialty[];
  carousel?: boolean;
}) {
  const track = useRef<HTMLUListElement>(null);
  const [atStart, setStart] = useState(true);
  const [atEnd, setEnd] = useState(true);

  useEffect(() => {
    const list = track.current;
    if (!carousel || !list) return;
    function measure() {
      if (!list) return;
      setStart(list.scrollLeft < 2);
      setEnd(list.scrollLeft + list.clientWidth >= list.scrollWidth - 2);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    list.addEventListener('scroll', measure);
    measure();
    return () => {
      observer.disconnect();
      list.removeEventListener('scroll', measure);
    };
  }, [carousel, specialties]);

  function move(direction: number) {
    const list = track.current;
    if (!list || list.children.length < 2) return;
    const step =
      list.children[1].getBoundingClientRect().left - list.children[0].getBoundingClientRect().left;
    list.scrollBy({ left: direction * step });
  }

  return (
    <div
      className={carousel ? 'specialty-gallery specialty-gallery--carousel' : 'specialty-gallery'}
    >
      <ul ref={track} className="specialty-list">
        {specialties.map(({ id, name, shortDescription }) => (
          <li key={id}>
            <Link
              className="specialty-tile"
              to={SPECIALTY_PATHS[id] ?? '/doi-ngu-bac-si?specialtyId=' + id}
            >
              <img src={specialtyPhoto(id)} alt="" loading="lazy" />
              <strong>{name}</strong>
              <ArrowRight className="specialty-tile__arrow" aria-hidden="true" />
              <span className="specialty-tile__description">{shortDescription}</span>
              <span className="specialty-tile__more">
                Tìm hiểu thêm <ArrowRight size={18} aria-hidden="true" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {carousel && !(atStart && atEnd) && (
        <div className="specialty-controls">
          <button
            type="button"
            disabled={atStart}
            onClick={() => move(-1)}
            aria-label="Chuyên khoa trước"
          >
            <ArrowLeft size={19} />
          </button>
          <button
            type="button"
            disabled={atEnd}
            onClick={() => move(1)}
            aria-label="Chuyên khoa tiếp theo"
          >
            <ArrowRight size={19} />
          </button>
        </div>
      )}
    </div>
  );
}
