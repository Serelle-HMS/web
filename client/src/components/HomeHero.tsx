import {
  Fit,
  Layout,
  RuntimeLoader,
  useRive,
  useViewModel,
  useViewModelInstance,
  useViewModelInstanceBoolean,
  useViewModelInstanceNumber,
  useViewModelInstanceTrigger,
} from '@rive-app/react-webgl2';
import riveWasm from '@rive-app/webgl2/rive.wasm?url';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './HomeHero.css';

RuntimeLoader.setWasmUrl(riveWasm);

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
const HERO_LAYOUT = new Layout({ fit: Fit.Contain });

function supportsWebGL2() {
  if (typeof WebGL2RenderingContext === 'undefined') return false;
  try {
    const context = document.createElement('canvas').getContext('webgl2');
    context?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(context);
  } catch {
    return false;
  }
}

function clamp(value: number) {
  return Math.max(0, Math.min(1, value));
}

export function HomeHero() {
  const navigate = useNavigate();
  const stage = useRef<HTMLDivElement>(null);
  const booking = useRef<HTMLButtonElement>(null);
  const tagline = useRef<HTMLDivElement>(null);
  const guide = useRef<HTMLAnchorElement>(null);
  const clickTimer = useRef<number | undefined>(undefined);
  const [hasWebGL2] = useState(supportsWebGL2);
  const [loadError, setLoadError] = useState(false);
  const [ready, setReady] = useState(false);
  const [pressing, setPressing] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(
    () => window.matchMedia(REDUCED_MOTION).matches,
  );
  const canRender = hasWebGL2 && !loadError && !prefersReducedMotion;
  const { rive, canvas, RiveComponent } = useRive(
    canRender
      ? {
          src: '/rive/serelle-home.riv',
          artboard: 'Hero',
          stateMachine: 'HeroSM',
          autoplay: false,
          autoBind: false,
          layout: HERO_LAYOUT,
          onLoadError: () => setLoadError(true),
        }
      : null,
  );
  const viewModel = useViewModel(rive, { name: 'HeroVM' });
  const instance = useViewModelInstance(viewModel, { useDefault: true });
  const { setValue: setHover } = useViewModelInstanceBoolean('hover', instance);
  const { setValue: setNear } = useViewModelInstanceBoolean('near', instance);
  const { setValue: setReducedMotion } = useViewModelInstanceBoolean('reduceMotion', instance);
  const { setValue: setScroll } = useViewModelInstanceNumber('scroll', instance);
  const { trigger: firePress } = useViewModelInstanceTrigger('press', instance);

  useEffect(() => {
    const hero = stage.current;
    if (!hero || !rive || !instance || !canRender) return;

    const motion = instance.boolean('reduceMotion');
    const scroll = instance.number('scroll');
    if (!motion || !scroll) {
      const frame = requestAnimationFrame(() => setLoadError(true));
      return () => cancelAnimationFrame(frame);
    }
    // Bind the initial preference before playing the first frame.
    motion.value = window.matchMedia(REDUCED_MOTION).matches;
    scroll.value = motion.value
      ? 0
      : clamp(-hero.getBoundingClientRect().top / hero.offsetHeight) * 100;
    rive.bindViewModelInstance(instance);
    rive.play();
    const frame = requestAnimationFrame(() => setReady(true));

    let visible = true;
    const syncPlayback = () => {
      if (visible && !document.hidden) rive.play();
      else rive.pause();
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        syncPlayback();
      },
      { threshold: 0.01 },
    );
    observer.observe(hero);
    document.addEventListener('visibilitychange', syncPlayback);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener('visibilitychange', syncPlayback);
    };
  }, [canRender, rive, instance]);

  useEffect(() => {
    if (!canvas) return;
    const handleContextLost = () => setLoadError(true);
    canvas.addEventListener('webglcontextlost', handleContextLost);
    return () => canvas.removeEventListener('webglcontextlost', handleContextLost);
  }, [canvas]);

  useEffect(() => {
    const hero = stage.current;
    const button = booking.current;
    const intro = tagline.current;
    const guideLink = guide.current;
    if (!hero || !button || !intro || !guideLink) return;

    const preference = window.matchMedia(REDUCED_MOTION);
    let frame = 0;
    const update = () => {
      frame = 0;
      const progress = clamp(-hero.getBoundingClientRect().top / hero.offsetHeight);
      setScroll(preference.matches ? 0 : progress * 100);
      for (const [element, control] of [
        [button, button],
        [intro, guideLink],
      ] as const) {
        const opacity =
          preference.matches || control === document.activeElement
            ? 1
            : clamp(Math.max(1 - progress * 5, (element.getBoundingClientRect().top - 90) / 70));
        element.style.opacity = String(opacity);
        element.style.pointerEvents = opacity < 0.05 ? 'none' : '';
        control.tabIndex = opacity < 0.05 ? -1 : 0;
      }
    };
    const queueUpdate = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const syncMotion = () => {
      setPrefersReducedMotion(preference.matches);
      setReducedMotion(preference.matches);
      queueUpdate();
    };
    syncMotion();
    preference.addEventListener('change', syncMotion);
    window.addEventListener('scroll', queueUpdate, { passive: true });
    window.addEventListener('resize', queueUpdate);
    return () => {
      cancelAnimationFrame(frame);
      preference.removeEventListener('change', syncMotion);
      window.removeEventListener('scroll', queueUpdate);
      window.removeEventListener('resize', queueUpdate);
    };
  }, [setReducedMotion, setScroll]);

  useEffect(() => () => window.clearTimeout(clickTimer.current), []);

  function updateProximity(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'touch' || !booking.current || !ready) return;
    const area = booking.current.getBoundingClientRect();
    const margin = 160 * (event.currentTarget.clientWidth / 1440);
    setNear(
      event.clientX >= area.left - margin &&
        event.clientX <= area.right + margin &&
        event.clientY >= area.top - margin &&
        event.clientY <= area.bottom + margin,
    );
  }

  function book() {
    if (clickTimer.current !== undefined) return;
    const target = '/dat-lich/chuyen-khoa';
    if (!ready || loadError || window.matchMedia(REDUCED_MOTION).matches) {
      void navigate(target);
      return;
    }
    firePress();
    setPressing(true);
    clickTimer.current = window.setTimeout(() => void navigate(target), 400);
  }

  const showRive = canRender && Boolean(rive) && ready;
  return (
    <section aria-label="Giới thiệu SERELLE">
      <h1 className="sr-only">SERELLE – Chăm sóc sức khỏe, bắt đầu từ sự lắng nghe</h1>
      <div
        className="home-v46__stage"
        ref={stage}
        onPointerMove={updateProximity}
        onPointerLeave={() => setNear(false)}
      >
        <picture className="home-v46__poster" hidden={showRive}>
          <source srcSet="/images/hero-poster-artboard.webp" type="image/webp" />
          <img
            src="/images/hero-poster.png"
            alt=""
            width="2880"
            height="1800"
            fetchPriority="high"
          />
        </picture>
        {canRender && (
          <div className="home-v46__canvas" aria-hidden="true" data-ready={showRive}>
            <RiveComponent />
          </div>
        )}
        <button
          ref={booking}
          className="home-v46__booking"
          type="button"
          aria-disabled={pressing}
          onClick={book}
          onPointerEnter={() => setHover(true)}
          onPointerLeave={(event) => setHover(event.currentTarget === document.activeElement)}
          onFocus={() => setHover(true)}
          onBlur={(event) => setHover(event.currentTarget.matches(':hover'))}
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
  );
}
