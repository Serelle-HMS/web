import {
  CalendarDays,
  CalendarPlus,
  Clock,
  MapPin,
  Search,
  Stethoscope,
  UserRound,
  X,
} from 'lucide-react';
import { useEffect, useRef, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MOCK_DOCTOR_CARDS_BY_SPECIALTY, MOCK_SPECIALTIES } from '../api/mocks/specialties.mock';
import { Button, Modal } from '../components';
import { MedicalIcon, type MedicalIconName } from '../components/MedicalIcon';
import { VisitMap } from '../components/VisitMap';
import { useAuth } from '../contexts/AuthContext';
import { SPECIALTY_PATHS } from '../lib/specialty-paths';
import './HomePage.css';
import './Landing.css';

type Specialty = (typeof MOCK_SPECIALTIES)[number];
type DoctorCard = (typeof MOCK_DOCTOR_CARDS_BY_SPECIALTY)[number][number];

interface FeaturedDoctor {
  id: number;
  name: string;
  specialty: string;
  avatarUrl: string;
}

// Dữ liệu tĩnh khớp với server/prisma/seed/data/doctors.json và specialties.mock.ts
const FEATURED_DOCTORS: FeaturedDoctor[] = [
  {
    id: 1,
    name: 'BS. Nguyễn Văn An',
    specialty: 'Tiêu hóa',
    avatarUrl: '/images/doctors/bs-nguyen-van-an.jpg',
  },
  {
    id: 2,
    name: 'BS. Trần Thị Bình',
    specialty: 'Tiêu hóa',
    avatarUrl: '/images/doctors/bs-tran-thi-binh.jpg',
  },
  {
    id: 3,
    name: 'BS. Lê Hoàng Cường',
    specialty: 'Nội tiết',
    avatarUrl: '/images/doctors/bs-le-hoang-cuong.jpg',
  },
  {
    id: 5,
    name: 'BS. Hoàng Minh Đức',
    specialty: 'Da liễu',
    avatarUrl: '/images/doctors/bs-hoang-minh-duc.jpg',
  },
];

const SPECIALTY_ICONS: Record<number, MedicalIconName> = {
  1: 'stomach',
  2: 'thyroid',
  3: 'skin',
  4: 'ear',
  5: 'eye',
  6: 'brain',
};

interface SelectedDoctorModalData {
  card: DoctorCard;
  specialtyId: number;
  specialtyName: string;
}

const careCards: { image: string; icon: MedicalIconName; title: string; href: string }[] = [
  {
    image: 'dew',
    icon: 'clipboard',
    title: 'Chuẩn bị trước buổi khám',
    href: '/huong-dan-dat-lich#chuan-bi',
  },
  {
    image: 'imaging',
    icon: 'imaging',
    title: 'Khám và điều trị chuyên khoa',
    href: '#chuyen-khoa',
  },
  {
    image: 'recovery',
    icon: 'examBed',
    title: 'Không gian thăm khám',
    href: '#noi-ban-se-den',
  },
  {
    image: 'silk',
    icon: 'records',
    title: 'Theo dõi lịch và hồ sơ khám',
    href: '/huong-dan-dat-lich',
  },
];

const journeySteps = [
  { icon: 'calendar', title: 'Chọn lịch khám', detail: 'Chọn chuyên khoa, bác sĩ và giờ khám.' },
  { icon: 'clipboard', title: 'Xác nhận lịch', detail: 'Kiểm tra thông tin và nhận phiếu khám.' },
  { icon: 'stethoscope', title: 'Đến thăm khám', detail: 'Mang theo giấy tờ và phiếu khám.' },
] satisfies { icon: MedicalIconName; title: string; detail: string }[];

function Wave({ top = false, hero = false }: { top?: boolean; hero?: boolean }) {
  return (
    <svg
      className={top ? 'landing-wave upper' : 'landing-wave'}
      viewBox="0 0 1440 90"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d={
          hero
            ? 'M0 52 C215 38 340 16 539 30 C785 47 1060 91 1440 24 V90 H0Z'
            : 'M0 64 C270 -22 383 8 610 48 S1090 108 1440 2 V90 H0Z'
        }
        fill="currentColor"
      />
    </svg>
  );
}

export function HomePage() {
  const { user } = useAuth();
  const landing = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const page = landing.current;
    if (!page || !window.IntersectionObserver) return;
    const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (motion.matches) entry.target.classList.add('has-entered');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08 },
    );
    page
      .querySelectorAll('.landing-services, .home-team, .journey, .home-visit')
      .forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);
  const [searchQuery, setSearchQuery] = useState('');
  const [modalDoctor, setModalDoctor] = useState<SelectedDoctorModalData | null>(null);

  const bookHref = user?.role === 'PATIENT' ? '/dat-lich/chuyen-khoa' : '/dang-nhap';

  const allDoctorsBySpecialty = useMemo(() => {
    const map = new Map<number, SelectedDoctorModalData>();
    for (const specialty of MOCK_SPECIALTIES) {
      const cards = MOCK_DOCTOR_CARDS_BY_SPECIALTY[specialty.id] ?? [];
      for (const card of cards) {
        map.set(card.id, { card, specialtyId: specialty.id, specialtyName: specialty.name });
      }
    }
    return map;
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { specialties: [] as Specialty[], doctors: [] as SelectedDoctorModalData[] };

    const matchedSpecialties = MOCK_SPECIALTIES.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.shortDescription.toLowerCase().includes(q) ||
        s.scope.some((item) => item.toLowerCase().includes(q)),
    ).slice(0, 3);
    const matchedSpecialtyIds = new Set(matchedSpecialties.map((s) => s.id));

    const matchedDoctors = Array.from(allDoctorsBySpecialty.values())
      .filter(
        ({ card, specialtyId, specialtyName }) =>
          matchedSpecialtyIds.has(specialtyId) ||
          `${card.title} ${card.fullName}`.toLowerCase().includes(q) ||
          specialtyName.toLowerCase().includes(q) ||
          card.experience.toLowerCase().includes(q) ||
          card.scopeText.toLowerCase().includes(q) ||
          card.tags.some((t) => t.toLowerCase().includes(q)),
      )
      .slice(0, 4);

    return { specialties: matchedSpecialties, doctors: matchedDoctors };
  }, [searchQuery, allDoctorsBySpecialty]);

  const openDoctorModal = (doctorId: number) => {
    const found = allDoctorsBySpecialty.get(doctorId);
    if (found) setModalDoctor(found);
  };

  return (
    <div className="home-page" ref={landing}>
      <section className="home-hero" aria-labelledby="home-hero-title">
        <div className="home-shell home-hero__content">
          <div className="landing-eyebrow">Chăm sóc sức khỏe toàn diện</div>
          <h1 id="home-hero-title">
            <span>Chăm sóc sức khỏe,</span>{' '}
            <span>
              bắt đầu từ <em>sự lắng nghe.</em>
            </span>
          </h1>
          <p>Tìm hiểu chuyên khoa, gặp bác sĩ và chuẩn bị cho buổi khám của bạn tại SERELLE.</p>
          <div className="home-hero__action">
            <Link
              to={bookHref}
              className="home-hero__booking"
              aria-describedby={user?.role === 'PATIENT' ? undefined : 'home-booking-note'}
            >
              <CalendarDays size={18} aria-hidden="true" />
              Đặt lịch khám
            </Link>
            {user?.role !== 'PATIENT' && (
              <p id="home-booking-note" className="sr-only">
                Đăng nhập để chọn lịch.
              </p>
            )}
          </div>
          <aside className="hero-facts" aria-label="Thông tin thăm khám">
            <div>
              <Stethoscope />
              <span>
                <b>{MOCK_SPECIALTIES.length}</b>Chuyên khoa
              </span>
            </div>
            <div>
              <Clock />
              <span>
                <b>07:00</b>Bắt đầu tiếp nhận
              </span>
            </div>
            <div>
              <CalendarPlus />
              <span>
                <b>Thứ 2–6</b>Ngày làm việc
              </span>
            </div>
          </aside>
        </div>
        <div className="home-hero__photo">
          <img
            src="/images/landing/doctor-holding-patient-hand.png"
            alt="Bác sĩ mặc áo blouse trắng nhẹ nhàng nắm tay bệnh nhân"
            className="home-hero__image"
            width={884}
            height={664}
            fetchPriority="high"
          />
        </div>
        <div className="home-shell home-access">
          <div className="home-search" role="search" aria-label="Tra cứu tại SERELLE">
            <label className="sr-only" htmlFor="home-directory-search">
              Tìm chuyên khoa, triệu chứng hoặc bác sĩ
            </label>
            <div className="home-search__field">
              <Search size={18} aria-hidden="true" />
              <input
                id="home-directory-search"
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') setSearchQuery('');
                }}
                placeholder="Tìm bác sĩ, khoa, triệu chứng"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Xóa từ khóa tìm kiếm"
                >
                  <X size={17} aria-hidden="true" />
                </button>
              )}
            </div>
            {searchQuery.trim() && (
              <div className="home-search__results">
                {searchResults.specialties.length === 0 && searchResults.doctors.length === 0 ? (
                  <p role="status" className="text-body-14 text-ink-muted">
                    Không tìm thấy kết quả cho “{searchQuery}”.
                  </p>
                ) : (
                  <>
                    {searchResults.specialties.map((item) => (
                      <Link
                        key={item.id}
                        to={SPECIALTY_PATHS[item.id]}
                        onClick={() => setSearchQuery('')}
                      >
                        <span>
                          {item.name}
                          <small>Chuyên khoa</small>
                        </span>
                      </Link>
                    ))}
                    {searchResults.doctors.map(({ card, specialtyName }) => (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => {
                          openDoctorModal(card.id);
                          setSearchQuery('');
                        }}
                      >
                        <span>
                          {card.title} {card.fullName}
                          <small>{specialtyName}</small>
                        </span>
                      </button>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>
          <nav aria-label="Tra cứu trước khi đặt lịch" className="home-index">
            <a href="#chuyen-khoa">
              <Stethoscope size={17} strokeWidth={1.55} aria-hidden="true" />
              <span>Chuyên khoa</span>
            </a>
            <a href="#bac-si">
              <UserRound size={17} strokeWidth={1.55} aria-hidden="true" />
              <span>Bác sĩ</span>
            </a>
            <a href="#noi-ban-se-den">
              <MapPin size={17} strokeWidth={1.55} aria-hidden="true" />
              <span>Thông tin đến khám</span>
            </a>
          </nav>
        </div>
        <Wave hero />
      </section>

      <section id="dich-vu" className="home-shell landing-services">
        <div className="landing-intro">
          <p className="landing-eyebrow">Dịch vụ của chúng tôi</p>
          <h2 className="home-title">Chăm sóc toàn diện và bền vững</h2>
          <p className="home-lead">
            Từ chuẩn bị buổi khám đến theo dõi hồ sơ, tìm thông tin phù hợp cho từng lần thăm khám.
          </p>
          <a className="outline-link" href="#chuyen-khoa">
            Khám phá chuyên khoa
          </a>
        </div>
        <div className="care-cards">
          {careCards.map(({ image, icon, title, href }) => (
            <a className={'care-card care-' + image} key={image} href={href}>
              <img src={'/images/landing/' + image + '.webp'} alt="" loading="lazy" />
              <span className="care-caption">
                <MedicalIcon name={icon} />
                <strong>{title}</strong>
              </span>
            </a>
          ))}
        </div>
      </section>
      <section
        id="chuyen-khoa"
        className="specialty-ribbon"
        aria-labelledby="specialty-ribbon-title"
      >
        <Wave top />
        <div className="home-shell ribbon-inner">
          <div>
            <p className="landing-eyebrow">Chuyên khoa nổi bật</p>
            <h2 id="specialty-ribbon-title">Hệ thống chuyên khoa tại SERELLE</h2>
          </div>
          <div className="ribbon-links">
            {MOCK_SPECIALTIES.map((item) => (
              <Link key={item.id} to={SPECIALTY_PATHS[item.id]}>
                <MedicalIcon name={SPECIALTY_ICONS[item.id]} />
                {item.name}
              </Link>
            ))}
          </div>
        </div>
        <Wave />
      </section>
      <div className="home-team">
        <section
          id="bac-si"
          className="home-shell home-section"
          aria-labelledby="home-doctors-title"
        >
          <div className="home-team__intro">
            <p className="landing-eyebrow">Đội ngũ bác sĩ</p>
            <h2 id="home-doctors-title">
              Vững chuyên môn,
              <br />
              tận tâm đồng hành
            </h2>
            <p className="home-lead">Gặp các bác sĩ phụ trách thăm khám tại SERELLE.</p>
            <Link to="/doi-ngu-bac-si" className="outline-link">
              Xem toàn bộ đội ngũ
            </Link>
          </div>
          <div className="home-doctors">
            {FEATURED_DOCTORS.map((doctor) => (
              <article key={doctor.id}>
                <div className="home-doctors__portrait">
                  <img
                    src={doctor.avatarUrl}
                    alt={'Ảnh minh họa cho hồ sơ ' + doctor.name}
                    width={720}
                    height={900}
                    loading="lazy"
                  />
                  <Link
                    to={bookHref}
                    className="home-doctors__booking"
                    aria-label={'Đặt lịch hẹn với ' + doctor.name}
                  >
                    <CalendarDays size={15} aria-hidden="true" />
                    Đặt lịch hẹn
                  </Link>
                </div>
                <h3>{doctor.name}</h3>
                <p>Chuyên khoa {doctor.specialty}</p>
              </article>
            ))}
          </div>
        </section>
      </div>

      <section className="journey">
        <Wave top />
        <div className="home-shell journey-glass">
          <div>
            <p className="landing-eyebrow">Hành trình đặt lịch</p>
            <h2>Đặt lịch dễ dàng, chăm sóc trọn vẹn</h2>
          </div>
          <ol>
            {journeySteps.map(({ icon, title, detail }, index) => (
              <li key={title}>
                <MedicalIcon name={icon} />
                <strong>
                  0{index + 1}. {title}
                </strong>
                <span>{detail}</span>
              </li>
            ))}
          </ol>
        </div>
        <Wave />
      </section>
      <div className="home-shell">
        <section
          id="noi-ban-se-den"
          className="home-section home-visit"
          aria-labelledby="home-visit-title"
        >
          <div className="home-visit__copy">
            <h2 id="home-visit-title" className="home-title">
              Nơi bạn sẽ đến
            </h2>
            <dl className="home-visit__facts">
              <div>
                <dt>
                  <MedicalIcon name="location" />
                  Địa chỉ
                </dt>
                <dd>
                  <VisitMap />
                </dd>
              </div>
              <div>
                <dt>
                  <MedicalIcon name="hours" />
                  Giờ tiếp nhận
                </dt>
                <dd>
                  Thứ 2 – Thứ 6<br />
                  07:00–11:00 và 13:00–17:00
                </dd>
              </div>
            </dl>
          </div>
          <div className="home-visit__gallery">
            <figure>
              <img
                src="/images/clinic/sanh-cho.jpg"
                alt="Ảnh minh họa khu vực sảnh chờ"
                width={1200}
                height={900}
                loading="lazy"
              />
              <figcaption>Minh họa sảnh chờ tầng 1</figcaption>
            </figure>
            <figure>
              <img
                src="/images/clinic/phong-kham.jpg"
                alt="Ảnh minh họa phòng khám chuyên khoa"
                width={900}
                height={1200}
                loading="lazy"
              />
              <figcaption>Minh họa phòng khám Tiêu hóa</figcaption>
            </figure>
          </div>
        </section>
      </div>

      <div className="home-shell landing-end">
        <h2>Sức khỏe trọn vẹn cùng SERELLE.</h2>
        <Link to={bookHref}>
          <CalendarDays size={17} aria-hidden="true" />
          Đặt lịch ngay
        </Link>
      </div>

      <Modal
        open={modalDoctor !== null}
        onClose={() => setModalDoctor(null)}
        title={modalDoctor ? `${modalDoctor.card.title} ${modalDoctor.card.fullName}` : ''}
        maxWidthClass="max-w-[580px]"
        actions={
          <Button variant="ghost" size="md" onClick={() => setModalDoctor(null)}>
            Đóng
          </Button>
        }
      >
        {modalDoctor && (
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-4">
              {modalDoctor.card.avatarUrl ? (
                <div className="h-24 w-20 shrink-0 overflow-hidden rounded-[14px] border border-line bg-mist">
                  <img
                    src={modalDoctor.card.avatarUrl}
                    alt="Ảnh minh họa hồ sơ bác sĩ"
                    className="h-full w-full object-cover object-top mix-blend-multiply"
                  />
                </div>
              ) : (
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[14px] border border-line bg-sage-50 font-display text-[24px] text-forest">
                  {modalDoctor.card.fullName.split(' ').pop()?.slice(0, 2).toUpperCase()}
                </div>
              )}

              <div className="flex flex-col gap-1">
                <span className="inline-flex w-fit rounded-full bg-jade-soft px-3 py-0.5 text-caption-12-medium text-jade-text">
                  Chuyên khoa {modalDoctor.specialtyName}
                </span>
                <p className="text-body-14-medium text-forest">{modalDoctor.card.floor}</p>
                <p className="text-body-14 text-ink-secondary">{modalDoctor.card.experience}</p>
              </div>
            </div>

            <div className="flex flex-col gap-2 border-t border-line pt-4">
              <span className="text-body-14-medium text-forest">Phạm vi chuyên môn</span>
              <p className="text-body-14 text-ink-secondary">{modalDoctor.card.scopeText}</p>
            </div>

            <div className="flex flex-wrap gap-2">
              {modalDoctor.card.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-line bg-canvas px-3 py-1 text-caption-12-medium text-forest"
                >
                  {tag}
                </span>
              ))}
            </div>

            <div className="flex items-center gap-2.5 rounded-[12px] bg-mist/60 px-4 py-3 text-caption-12 text-ink-secondary">
              <Clock size={15} className="shrink-0 text-jade" />
              <span>Lịch tiếp nhận: Thứ 2 – Thứ 6 (07:00–11:00 và 13:00–17:00)</span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
