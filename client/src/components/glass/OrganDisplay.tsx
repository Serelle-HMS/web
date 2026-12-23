import { useEffect, useRef } from 'react';
import type { Organ } from './anatomy';
import type { createStudio } from './studio';

export function OrganDisplay({
  organ,
  hoverRotation = false,
}: {
  organ: Organ;
  hoverRotation?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !window.IntersectionObserver) return;
    const link = hoverRotation ? canvas.closest('a') : null;
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    let studio: ReturnType<typeof createStudio> = null;
    let ready = false;
    let active = false;
    let disposed = false;
    let frame = 0;
    let angle = 0;
    let startAngle = 0;
    let targetAngle = 0;
    let started = 0;
    const draw = (now: number) => {
      frame = 0;
      if (!studio || !ready || !active || disposed || preference.matches) return;
      if (hoverRotation) {
        const progress = Math.min(1, (now - started) / 320);
        angle = startAngle + (targetAngle - startAngle) * (1 - (1 - progress) ** 3);
        studio.draw(angle);
        if (progress < 1) queue();
      } else {
        const progress = 1 - canvas.getBoundingClientRect().top / innerHeight;
        studio.draw((progress - 0.5) * 0.25);
      }
      canvas.style.opacity = '1';
    };
    const queue = () => {
      if (active && !frame) frame = requestAnimationFrame(draw);
    };
    function rotate(nextAngle: number) {
      if (preference.matches) return;
      startAngle = angle;
      targetAngle = nextAngle;
      started = performance.now();
      queue();
    }
    const enter = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' || event.pointerType === 'pen') rotate(0.21);
    };
    const leave = () => rotate(0);
    async function sync() {
      if (disposed || preference.matches || !active) {
        canvas!.style.opacity = '0';
        return;
      }
      try {
        const { createStudio } = await import('./studio');
        if (disposed || preference.matches || !active) return;
        if (!studio) {
          studio = createStudio(canvas!);
          await studio?.select(organ, 300);
          ready = true;
        }
        queue();
      } catch {
        canvas!.style.opacity = '0';
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      active = entry.isIntersecting;
      void sync();
    });
    const lost = () => {
      active = false;
      canvas.style.opacity = '0';
    };
    canvas.addEventListener('webglcontextlost', lost);
    observer.observe(canvas);
    if (!hoverRotation) window.addEventListener('scroll', queue, { passive: true });
    link?.addEventListener('pointerenter', enter);
    link?.addEventListener('pointerleave', leave);
    preference.addEventListener('change', sync);
    return () => {
      disposed = true;
      observer.disconnect();
      window.removeEventListener('scroll', queue);
      link?.removeEventListener('pointerenter', enter);
      link?.removeEventListener('pointerleave', leave);
      preference.removeEventListener('change', sync);
      canvas.removeEventListener('webglcontextlost', lost);
      cancelAnimationFrame(frame);
      studio?.dispose();
    };
  }, [organ, hoverRotation]);
  return (
    <div className="specimen">
      <img
        src={'/images/specialties/' + organ + '.webp'}
        width="300"
        height="300"
        loading={hoverRotation ? 'lazy' : undefined}
        alt=""
      />
      <canvas ref={ref} aria-hidden="true" />
    </div>
  );
}
