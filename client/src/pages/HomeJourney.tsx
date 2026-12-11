import { useEffect, useRef } from 'react';
import { ArrowRight, Brain, ChevronRight, Eye, Stethoscope } from 'lucide-react';
import { Link } from 'react-router-dom';
import { OrganDisplay } from '../components/glass/OrganDisplay';
import type { Organ } from '../components/glass/anatomy';
import { MOCK_SPECIALTIES } from '../api/mocks/specialties.mock';
import { HomeEditorial } from './HomeEditorial';
import './HomeJourney.css';

const organs: Record<number, Organ> = {
  1: 'stomach',
  2: 'thyroid',
  3: 'skin',
  4: 'ear',
  5: 'eye',
  6: 'brain',
};
function BookingLayers({ href }: { href: string }) {
  return (
    <div className="booking-layers" aria-label="Minh họa các bước chọn lịch">
      <div className="booking-sheet disciplines">
        <strong>Chọn chuyên khoa</strong>
        {[
          { Icon: Brain, label: 'Thần kinh' },
          { Icon: Eye, label: 'Mắt' },
          { Icon: Stethoscope, label: 'Tiêu hóa' },
        ].map(({ Icon, label }) => {
          return (
            <div className="choice" key={label}>
              <Icon size={18} />
              {label}
              <ChevronRight size={13} />
            </div>
          );
        })}
      </div>
      <div className="booking-sheet calendar">
        <strong>Chọn ngày khám</strong>
        <p>Tháng 4, 2026</p>
        <div className="dates">
          {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d) => (
            <small key={d}>{d}</small>
          ))}
          <i />
          <i />
          {Array.from({ length: 30 }, (_, i) => (
            <span key={i} className={i === 15 ? 'chosen' : ''}>
              {i + 1}
            </span>
          ))}
        </div>
      </div>
      <div className="booking-sheet slots">
        <strong>Chọn khung giờ</strong>
        <div className="times">
          {['07:00', '08:00', '09:00', '10:00'].map((t) => (
            <span key={t} className={t === '09:00' ? 'chosen' : ''}>
              {t}
            </span>
          ))}
        </div>
        <Link to={href}>
          Tiếp tục <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  );
}

const clamp = (n: number) => Math.max(0, Math.min(1, n));
export function HomeJourney({ bookingHref }: { bookingHref: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current!;
    const scenes = Array.from(root.querySelectorAll<HTMLElement>('[data-scene]'));
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    function update() {
      frame = 0;
      for (const scene of scenes) {
        const { top, height } = scene.getBoundingClientRect();
        const p = clamp((innerHeight - top) / (height + innerHeight));
        scene.style.setProperty('--p', preference.matches ? '.64' : p.toFixed(5));
      }
    }
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const resize = new ResizeObserver(queue);
    resize.observe(root);
    update();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    preference.addEventListener('change', queue);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
      preference.removeEventListener('change', queue);
    };
  }, []);
  return (
    <div className="serelle-journey" ref={ref}>
      <section className="booking-scene" data-scene>
        <div className="booking-stage story-width">
          <div className="story-intro">
            <p className="story-kicker">Đặt lịch trực tuyến</p>
            <h2>
              Lịch khám
              <br />
              trong tầm tay.
            </h2>
            <p>Chọn chuyên khoa, ngày và thời gian phù hợp với bạn, chỉ trong vài bước.</p>
          </div>
          <BookingLayers href={bookingHref} />
        </div>
      </section>
      <section className="specialties story-width" data-scene id="chuyen-khoa">
        <h2>Hệ thống chuyên khoa tại SERELLE</h2>
        <ul>
          {MOCK_SPECIALTIES.map((s) => (
            <li key={s.id}>
              <OrganDisplay organ={organs[s.id]} />
              <span>{s.name}</span>
            </li>
          ))}
        </ul>
      </section>
      <HomeEditorial />
    </div>
  );
}
