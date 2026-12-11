import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { type HomeMotion, mountHomeRive } from './homeRive';
import './HomePage.css';
import { HomeJourney } from './HomeJourney';

const clamp = (value: number) => Math.max(0, Math.min(1, value));

export function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const target = user?.role === 'PATIENT' ? '/dat-lich/chuyen-khoa' : '/dang-nhap';
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const booking = useRef<HTMLButtonElement>(null);
  const tagline = useRef<HTMLDivElement>(null);
  const guide = useRef<HTMLAnchorElement>(null);
  const motion = useRef<HomeMotion | null>(null);
  const clickTimer = useRef<number | undefined>(undefined);
  const [ready, setReady] = useState(false);
  const [pressing, setPressing] = useState(false);

  useEffect(() => {
    const hero = stage.current;
    const surface = canvas.current;
    const button = booking.current;
    const intro = tagline.current;
    const guideLink = guide.current;
    if (!hero || !surface || !button || !intro || !guideLink) return;

    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const compact = window.matchMedia('(max-width: 600px)');
    let release: (() => void) | undefined;
    let frame = 0;

    function update() {
      frame = 0;
      if (!hero || !button || !intro || !guideLink) return;
      const progress = clamp(-hero.getBoundingClientRect().top / hero.offsetHeight);
      motion.current?.scroll(progress * 100);
      if (preference.matches || compact.matches) {
        button.style.opacity = '';
        intro.style.opacity = '';
        button.style.pointerEvents = '';
        intro.style.pointerEvents = '';
        button.tabIndex = guideLink.tabIndex = 0;
        return;
      }
      for (const [element, control] of [
        [button, button],
        [intro, guideLink],
      ] as const) {
        const opacity =
          control === document.activeElement
            ? 1
            : clamp((element.getBoundingClientRect().top - 90) / 70);
        element.style.opacity = String(opacity);
        element.style.pointerEvents = opacity < 0.05 ? 'none' : '';
        control.tabIndex = opacity < 0.05 ? -1 : 0;
      }
    }

    function syncRuntime() {
      release?.();
      release = undefined;
      motion.current = null;
      setReady(false);
      if (!preference.matches && !compact.matches && surface && hero) {
        release = mountHomeRive(surface, hero, (controls) => {
          motion.current = controls;
          setReady(Boolean(controls));
          controls?.hover(document.activeElement === button || Boolean(button?.matches(':hover')));
          update();
        });
      }
      update();
    }

    function queueUpdate() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    preference.addEventListener('change', syncRuntime);
    compact.addEventListener('change', syncRuntime);
    window.addEventListener('scroll', queueUpdate, { passive: true });
    window.addEventListener('resize', queueUpdate);
    syncRuntime();

    return () => {
      release?.();
      motion.current = null;
      cancelAnimationFrame(frame);
      window.clearTimeout(clickTimer.current);
      preference.removeEventListener('change', syncRuntime);
      compact.removeEventListener('change', syncRuntime);
      window.removeEventListener('scroll', queueUpdate);
      window.removeEventListener('resize', queueUpdate);
    };
  }, []);

  function book() {
    if (clickTimer.current !== undefined) return;
    if (!motion.current?.press()) {
      navigate(target);
      return;
    }
    setPressing(true);
    clickTimer.current = window.setTimeout(() => navigate(target), 400);
  }

  return (
    <div className="home-v46">
      <h1 className="sr-only">SERELLE – Chăm sóc sức khỏe, bắt đầu từ sự lắng nghe</h1>
      <section className="home-v46__hero" aria-label="Giới thiệu SERELLE">
        <div
          className="home-v46__stage"
          ref={stage}
          onPointerMove={(event) => {
            if (event.pointerType === 'touch' || !motion.current || !booking.current) return;
            const area = booking.current.getBoundingClientRect();
            const margin = 160 * (event.currentTarget.clientWidth / 1440);
            motion.current.near(
              event.clientX >= area.left - margin &&
                event.clientX <= area.right + margin &&
                event.clientY >= area.top - margin &&
                event.clientY <= area.bottom + margin,
            );
          }}
          onPointerLeave={() => motion.current?.near(false)}
        >
          <img
            className="home-v46__poster"
            src="/images/hero-poster.png"
            alt=""
            width="2880"
            height="1800"
            fetchPriority="high"
            hidden={ready}
          />
          <canvas ref={canvas} className="home-v46__canvas" aria-hidden="true" data-ready={ready} />
          <button
            ref={booking}
            className="home-v46__booking"
            type="button"
            aria-disabled={pressing}
            onClick={book}
            onPointerEnter={() => motion.current?.hover(true)}
            onPointerLeave={(event) =>
              motion.current?.hover(event.currentTarget === document.activeElement)
            }
            onFocus={() => motion.current?.hover(true)}
            onBlur={(event) => motion.current?.hover(event.currentTarget.matches(':hover'))}
          >
            <span className="home-v46__arrow">
              <img src="/images/home/booking-arrow.svg" alt="" />
            </span>
            Đặt lịch khám
          </button>
          <div ref={tagline} className="home-v46__tagline">
            <p>
              Chăm sóc sức khỏe,
              <br />
              bắt đầu từ
              <br />
              sự lắng nghe.
            </p>
            <Link ref={guide} to="/huong-dan-dat-lich">
              Xem cách đặt lịch <img src="/images/home/guide-arrow.svg" alt="" />
            </Link>
          </div>
        </div>
      </section>

      <HomeJourney bookingHref={target} />
    </div>
  );
}
