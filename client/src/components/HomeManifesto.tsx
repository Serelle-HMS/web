import { useEffect, useRef, useState } from 'react';
import { SLOT_CAPACITY } from '../lib/rules';

export function HomeManifesto() {
  const section = useRef<HTMLElement>(null);
  const [pending, setPending] = useState(
    () =>
      'IntersectionObserver' in window &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    const element = section.current;
    if (!element || !pending) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setPending(false);
        observer.disconnect();
      },
      { rootMargin: '0px 0px -30% 0px' },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [pending]);

  return (
    <section
      ref={section}
      className="home-v46__manifesto"
      data-reveal={pending ? 'pending' : undefined}
    >
      <div className="home-v46__light" aria-hidden="true">
        <img src="/images/home/manifesto-sun.svg" alt="" className="home-v46__light-sun" />
        <img src="/images/home/manifesto-window.svg" alt="" className="home-v46__light-window" />
        <img src="/images/home/manifesto-curtain.svg" alt="" className="home-v46__light-curtain" />
      </div>
      <h2>
        <span>Mỗi khung giờ chỉ {SLOT_CAPACITY} người,</span>
        <span>để bác sĩ đủ thời gian</span>
        <span>lắng nghe bạn.</span>
      </h2>
      <div className="home-v46__manifesto-details">
        <img src="/images/home/stethoscope.svg" alt="" />
        <p>
          6 chuyên khoa · Thứ 2 – Thứ 6
          <br />
          Khu phố 34, Phường Linh Xuân, TP. Hồ Chí Minh
        </p>
      </div>
    </section>
  );
}
