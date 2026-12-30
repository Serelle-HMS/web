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
  type AssetLoadCallback,
} from '@rive-app/react-webgl2';
import riveWasm from '@rive-app/webgl2/rive.wasm?url';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HeroBird } from './HeroBird';
import './HomeHero.css';

RuntimeLoader.setWasmUrl(riveWasm);

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
const HERO_LAYOUT = new Layout({ fit: Fit.Contain });

/* Ảnh PNG trong suốt 1 x 1. */
const BLANK_PNG = Uint8Array.from(
  atob(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  ),
  (char) => char.charCodeAt(0),
);

/** Con chim trong tệp Rive chỉ bay 0,3 giây nên trông giật; làm trong suốt, HeroBird vẽ thay. */
const hideRiveBird: AssetLoadCallback = (asset) => {
  if (!asset.isImage || !asset.name.startsWith('chim')) return false;
  asset.decode(BLANK_PNG);
  return true;
};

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
  const bird = useRef<HTMLDivElement>(null);
  const clickTimer = useRef<number | undefined>(undefined);
  const [hasWebGL2] = useState(supportsWebGL2);
  const [loadError, setLoadError] = useState(false);
  const [ready, setReady] = useState(false);
  const [pressing, setPressing] = useState(false);
  const [touching, setTouching] = useState(false);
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
          assetLoader: hideRiveBird,
          onLoadError: () => setLoadError(true),
        }
      : null,
  );
  const viewModel = useViewModel(rive, { name: 'HeroVM' });
  const instance = useViewModelInstance(viewModel, { useDefault: true });
  const { setValue: setHover } = useViewModelInstanceBoolean('hover', instance);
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
      // Chim mờ hẳn trước khi chạm thanh menu.
      if (bird.current) {
        bird.current.style.opacity = String(clamp((14 - progress * 100) / 9));
      }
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

  /* Tay chỉ vào nút và chim bay đi chỉ khi chạm đúng nút. */
  function touch(value: boolean) {
    setHover(value);
    setTouching(value);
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
      <div className="home-v46__stage" ref={stage}>
        <div className="home-v46__scene">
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
          {showRive && <HeroBird ref={bird} away={touching} />}
          <button
            ref={booking}
            className="home-v46__booking"
            type="button"
            aria-disabled={pressing}
            onClick={book}
            onPointerEnter={() => touch(true)}
            onPointerLeave={(event) => touch(event.currentTarget === document.activeElement)}
            onFocus={() => touch(true)}
            onBlur={(event) => touch(event.currentTarget.matches(':hover'))}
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
      </div>
    </section>
  );
}
