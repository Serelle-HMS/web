import { Check, ChevronDown, Search } from 'lucide-react';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { MOCK_SPECIALTIES } from '../api/mocks/specialties.mock';
import type { SelectOption } from '../components/Select';
import { DOCTOR_DIRECTORY_DETAILS } from '../lib/doctor-directory-details';
import { SPECIALTY_DOCTOR_PROFILES } from '../lib/specialty-doctor-profiles';
import './DoctorDirectoryPage.css';

const pageSize = 8;
const hospitalUrl = 'https://tamanhhospital.vn';
const referenceDoctors = MOCK_SPECIALTIES.flatMap((specialty) =>
  (SPECIALTY_DOCTOR_PROFILES[specialty.id] ?? []).map((profile) => ({
    key: profile.slug,
    name: profile.name,
    specialty,
    image: `/images/doctors/${profile.image}.webp`,
    profileUrl: `${hospitalUrl}/chuyen-gia/${profile.slug}/`,
    ...DOCTOR_DIRECTORY_DETAILS[profile.slug],
  })),
);

const specialtyOptions: SelectOption[] = [
  { value: '', label: 'Tất cả chuyên khoa' },
  ...MOCK_SPECIALTIES.map(({ id, name }) => ({ value: String(id), label: name })),
];

function SpecialtyDropdown({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const listId = useId();
  const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const selectedIndex = specialtyOptions.findIndex((option) => option.value === value);

  useEffect(() => {
    if (!open) return;
    function closeOnOutsidePointer(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', closeOnOutsidePointer);
    return () => document.removeEventListener('pointerdown', closeOnOutsidePointer);
  }, [open]);

  function select(index: number) {
    onChange(specialtyOptions[index].value);
    setOpen(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const lastIndex = specialtyOptions.length - 1;
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        const next = open ? activeIndex + (event.key === 'ArrowDown' ? 1 : -1) : selectedIndex;
        setActiveIndex(Math.min(lastIndex, Math.max(0, next)));
        setOpen(true);
        break;
      }
      case 'Home':
      case 'End':
        if (!open) return;
        event.preventDefault();
        setActiveIndex(event.key === 'Home' ? 0 : lastIndex);
        break;
      case 'Enter':
      case ' ':
        if (!open) return;
        event.preventDefault();
        select(activeIndex);
        break;
      case 'Escape':
        if (!open) return;
        event.preventDefault();
        setOpen(false);
        break;
    }
  }

  return (
    <div className="doctor-directory__dropdown" ref={root}>
      <button
        type="button"
        role="combobox"
        aria-label="Chuyên khoa"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${activeIndex}` : undefined}
        className="doctor-directory__trigger"
        onClick={() => {
          setActiveIndex(selectedIndex);
          setOpen(!open);
        }}
        onBlur={() => setOpen(false)}
        onKeyDown={handleKeyDown}
      >
        {specialtyOptions[selectedIndex].label}
        <ChevronDown size={18} strokeWidth={1.75} aria-hidden="true" />
      </button>
      <ul
        id={listId}
        role="listbox"
        aria-label="Chuyên khoa"
        aria-hidden={!open}
        data-open={open}
        className="doctor-directory__options"
      >
        {specialtyOptions.map((option, index) => (
          <li
            key={option.value}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={option.value === value}
            data-highlighted={index === activeIndex}
            onPointerMove={() => setActiveIndex(index)}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => select(index)}
          >
            {option.label}
            {option.value === value && <Check size={15} strokeWidth={1.8} aria-hidden="true" />}
          </li>
        ))}
      </ul>
    </div>
  );
}

function normalizeName(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').trim();
}

export function DoctorDirectoryPage() {
  const [query, setQuery] = useState('');
  const [specialtyId, setSpecialtyId] = useState('');
  const [page, setPage] = useState(1);
  const heading = useRef<HTMLHeadingElement>(null);
  const results = useRef<HTMLUListElement>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    heading.current?.focus({ preventScroll: true });
  }, []);

  const matches = referenceDoctors.filter(
    (doctor) =>
      (!specialtyId || String(doctor.specialty.id) === specialtyId) &&
      normalizeName(doctor.name).includes(normalizeName(query)),
  );
  const pageCount = Math.ceil(matches.length / pageSize);
  const visible = matches.slice((page - 1) * pageSize, page * pageSize);

  function changePage(next: number) {
    setPage(next);
    results.current?.focus({ preventScroll: true });
    results.current?.scrollIntoView({ block: 'start' });
  }

  return (
    <section className="doctor-directory" aria-labelledby="doctor-directory-title">
      <div className="doctor-directory__inner">
        <nav className="doctor-directory__breadcrumb" aria-label="Đường dẫn">
          <Link to="/">Trang chủ</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Đội ngũ bác sĩ</span>
        </nav>
        <h1 id="doctor-directory-title" ref={heading} tabIndex={-1}>
          Đội ngũ bác sĩ
        </h1>
        <p className="doctor-directory__intro">Tìm bác sĩ theo tên hoặc chuyên khoa.</p>

        <p className="doctor-directory__source">Hồ sơ và chân dung tham khảo từ BVĐK Tâm Anh.</p>

        <div className="doctor-directory__filters" role="search" aria-label="Tìm bác sĩ">
          <label className="doctor-directory__search">
            <Search aria-hidden="true" size={20} />
            <span className="sr-only">Tên bác sĩ</span>
            <input
              type="search"
              placeholder="Tìm theo tên bác sĩ"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
            />
          </label>
          <SpecialtyDropdown
            value={specialtyId}
            onChange={(value) => {
              setSpecialtyId(value);
              setPage(1);
            }}
          />
        </div>

        {visible.length === 0 ? (
          <p className="doctor-directory__empty">
            Không tìm thấy bác sĩ phù hợp. Hãy thử tên khác hoặc đổi chuyên khoa.
          </p>
        ) : (
          <ul
            ref={results}
            tabIndex={-1}
            className="doctor-directory__grid"
            aria-label="Danh sách bác sĩ"
          >
            {visible.map((doctor) => (
              <li key={doctor.key} className="doctor-directory__card">
                <div className="doctor-directory__portrait" data-profile={doctor.key}>
                  <img src={doctor.image} alt="" loading="lazy" decoding="async" />
                </div>
                <div className="doctor-directory__copy">
                  <h3>
                    <a href={doctor.profileUrl}>{doctor.name}</a>
                  </h3>
                  <p className="doctor-directory__specialty">{doctor.specialty.name}</p>
                  <dl>
                    <div>
                      <dt>Kinh nghiệm</dt>
                      <dd>{doctor.experience}</dd>
                    </div>
                    <div>
                      <dt>Chuyên môn</dt>
                      <dd>{doctor.focus}</dd>
                    </div>
                  </dl>
                </div>
              </li>
            ))}
          </ul>
        )}

        {pageCount > 1 && (
          <nav className="doctor-directory__pagination" aria-label="Phân trang bác sĩ">
            <button type="button" disabled={page === 1} onClick={() => changePage(page - 1)}>
              Trước
            </button>
            {Array.from({ length: pageCount }, (_, index) => index + 1).map((number) => (
              <button
                type="button"
                key={number}
                aria-label={`Trang ${number}`}
                aria-current={page === number ? 'page' : undefined}
                onClick={() => changePage(number)}
              >
                {number}
              </button>
            ))}
            <button
              type="button"
              disabled={page === pageCount}
              onClick={() => changePage(page + 1)}
            >
              Sau
            </button>
          </nav>
        )}
      </div>
    </section>
  );
}
