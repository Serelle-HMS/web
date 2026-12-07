import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Logo } from './Logo';

export interface FooterProps {
  className?: string;
}

export function Footer({ className = '' }: FooterProps) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const isHomePage = pathname === '/';
  const usesLandingShell = isHomePage || pathname === '/huong-dan-dat-lich';
  const bookHref = user?.role === 'PATIENT' ? '/dat-lich/chuyen-khoa' : '/dang-nhap';

  return (
    <footer className={`mt-auto w-full bg-forest text-ink-on-brand ${className}`.trim()}>
      <div
        className={[
          'mx-auto flex flex-col gap-10 py-16 max-sm:py-12',
          usesLandingShell ? 'home-shell' : 'max-w-[1440px] px-[120px] max-xl:px-10 max-sm:px-6',
        ].join(' ')}
      >
        <div className="flex flex-wrap items-start justify-between gap-x-12 gap-y-8">
          <div className="flex max-w-[340px] flex-col gap-4">
            <Logo tone="ivory" />
            <p className="text-body-14 text-ink-on-brand-muted">
              Đặt lịch khám trực tuyến và lưu hồ sơ sức khỏe ở một nơi.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <h4 className="text-title-16 text-ink-on-brand">Khám phá</h4>
            <ul className="flex flex-col gap-3 text-body-14 text-ink-on-brand-muted">
              {!usesLandingShell && (
                <li>
                  <Link to={bookHref} className="transition-colors hover:text-ink-on-brand">
                    Đặt lịch khám
                  </Link>
                </li>
              )}
              <li>
                <Link
                  to="/huong-dan-dat-lich"
                  className="transition-colors hover:text-ink-on-brand"
                >
                  Hướng dẫn đặt lịch
                </Link>
              </li>
              <li>
                <Link to="/bai-viet" className="transition-colors hover:text-ink-on-brand">
                  Bài viết sức khỏe
                </Link>
              </li>
            </ul>
          </div>

          <div className="flex flex-col gap-2.5">
            <h4 className="text-title-16 text-ink-on-brand">Liên hệ</h4>
            <p className="text-body-14 text-ink-on-brand-muted">
              Khu phố 34, Phường Linh Xuân, TP. Hồ Chí Minh
            </p>
            <p className="text-body-14 text-ink-on-brand-muted">hotro@serelle.vn</p>
            <p className="text-body-14 text-ink-on-brand-muted">
              Thứ 2 – Thứ 6, 07:00–11:00 và 13:00–17:00
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-5">
          <div className="h-px w-full bg-forest-raised" />
          <p className="text-caption-12 text-ink-on-brand-muted">
            © 2026 SERELLE. Đồ án môn SE347, Trường Đại học Công nghệ Thông tin.
          </p>
        </div>
      </div>
    </footer>
  );
}
