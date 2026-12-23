import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { SpecialtySelect } from '../components/SpecialtySelect';
import { CareBanner } from '../components/CareBanner';
import { SpecialtyList } from '../components/SpecialtyList';
import { specialtiesQuery } from '../lib/clinicDoctors';
import { BookingMessage } from './BookingFrame';
import './SpecialtyDirectoryPage.css';

export function SpecialtyDirectoryPage() {
  const specialties = useQuery(specialtiesQuery);
  const [filter, setFilter] = useState<number>();
  const list = specialties.data ?? [];
  const visible = list.filter(({ id }) => filter === undefined || id === filter);

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get('specialty');
    setFilter(list.find(({ id }) => String(id) === value)?.id);
    document.getElementById('specialties-overview')?.scrollIntoView({ block: 'start' });
  }

  return (
    <section className="specialty-directory" aria-labelledby="directory-title">
      <CareBanner title="Chuyên khoa" photo="specialties" withTools={list.length > 0} />
      {list.length ? (
        <div className="specialty-directory__entry">
          <form
            className="directory-search directory-search--specialty"
            role="search"
            aria-label="Tìm chuyên khoa"
            onSubmit={search}
          >
            <SpecialtySelect
              key={filter ?? 'all'}
              name="specialty"
              specialties={list}
              defaultValue={filter === undefined ? '' : String(filter)}
            />
            <button className="booking-button directory-search__submit" type="submit">
              <Search size={17} aria-hidden="true" /> Tìm kiếm
            </button>
          </form>
        </div>
      ) : null}
      {visible.length ? (
        <section id="specialties-overview" aria-labelledby="specialties-overview-title">
          <div className="specialty-directory__intro">
            <h2 id="specialties-overview-title" className="care-results-heading">
              {filter === undefined ? 'Các chuyên khoa' : visible[0].name}
            </h2>
            <p>Xem phạm vi khám, bác sĩ và những điều cần chuẩn bị trước buổi khám.</p>
            {filter !== undefined && (
              <button
                className="specialty-directory__clear"
                type="button"
                onClick={() => setFilter(undefined)}
              >
                Xem tất cả chuyên khoa
              </button>
            )}
          </div>
          <SpecialtyList specialties={visible} />
        </section>
      ) : specialties.isSuccess ? (
        <p role="status">Hiện chưa có chuyên khoa.</p>
      ) : (
        <BookingMessage
          loading={specialties.isPending}
          error={specialties.error}
          onRetry={() => void specialties.refetch()}
        />
      )}
    </section>
  );
}
