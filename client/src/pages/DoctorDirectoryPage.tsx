import { Search } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import type { FormEvent } from 'react';
import { CareBanner } from '../components/CareBanner';
import { DoctorResults } from '../components/DoctorResults';
import { SpecialtySelect } from '../components/SpecialtySelect';
import { specialtiesQuery } from '../lib/clinicDoctors';
import './DoctorDirectoryPage.css';

export function DoctorDirectoryPage() {
  const [params, setParams] = useSearchParams();
  const { data: specialties = [] } = useQuery(specialtiesQuery);
  const query = params.get('q') ?? '';
  const specialtyId = specialties.find(({ id }) => String(id) === params.get('specialtyId'))?.id;

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const q = String(data.get('q') ?? '').trim();
    const specialty = String(data.get('specialtyId') ?? '');
    const next = new URLSearchParams();
    if (q) next.set('q', q);
    if (specialty) next.set('specialtyId', specialty);
    setParams(next);
  }

  return (
    <section className="doctor-directory" aria-labelledby="directory-title">
      <CareBanner title="Đội ngũ bác sĩ" photo="team">
        Tìm bác sĩ theo tên hoặc chuyên khoa để xem hồ sơ và lịch khám.
      </CareBanner>
      <section className="doctor-directory__intro" aria-label="Bộ lọc bác sĩ">
        <form
          key={query + ':' + specialtyId}
          onSubmit={search}
          className="directory-search"
          role="search"
          aria-label="Tìm bác sĩ"
        >
          <label className="directory-field directory-search__name">
            <span className="directory-field__label">Tên bác sĩ</span>
            <span className="directory-field__control">
              <Search size={19} aria-hidden="true" />
              <input type="search" name="q" placeholder="Nhập tên bác sĩ" defaultValue={query} />
            </span>
          </label>
          <SpecialtySelect
            specialties={specialties}
            name="specialtyId"
            defaultValue={specialtyId === undefined ? '' : String(specialtyId)}
          />
          <button className="booking-button directory-search__submit" type="submit">
            Tìm kiếm
          </button>
        </form>
        {(specialtyId || query) && (
          <button className="doctor-directory__clear" onClick={() => setParams({})} type="button">
            Xóa bộ lọc
          </button>
        )}
      </section>
      <DoctorResults query={query} specialtyId={specialtyId} showAll />
    </section>
  );
}
