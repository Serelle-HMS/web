import type { ReactNode } from 'react';
import './CareBanner.css';

interface CareBannerProps {
  title: string;
  photo: 'specialties' | 'team' | 'packages' | 'reading' | 'guide';
  withTools?: boolean;
  imageSrc?: string;
  children?: ReactNode;
}

export function CareBanner({ title, photo, children, withTools, imageSrc }: CareBannerProps) {
  return (
    <header className={withTools ? 'care-banner care-banner--with-tools' : 'care-banner'}>
      <img
        data-photo={photo}
        src={
          imageSrc ??
          (photo === 'team' ? '/images/care/team-banner.jpg' : '/images/care/' + photo + '.webp')
        }
        alt=""
      />
      <div>
        <h1 className="site-title" id="directory-title">
          {title}
        </h1>
        {children && <p>{children}</p>}
      </div>
    </header>
  );
}
