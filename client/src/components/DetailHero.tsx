import type { ReactNode } from 'react';
import './DetailHero.css';

export function DetailHero({
  children,
  photo,
}: {
  children: ReactNode;
  photo?: { src: string; srcSet?: string; position?: string };
}) {
  return (
    <header className="detail-hero" data-has-photo={Boolean(photo)}>
      <div className="detail-hero__copy">{children}</div>
      {photo && (
        <img
          className="detail-hero__photo"
          src={photo.src}
          srcSet={photo.srcSet}
          sizes={photo.srcSet ? '(min-width: 1240px) 1160px, 100vw' : undefined}
          style={{ objectPosition: photo.position }}
          fetchPriority="high"
          alt=""
        />
      )}
    </header>
  );
}
