import { Link } from 'react-router-dom';
import { Logo } from './Logo';

export interface FooterProps {
  /** Hiện dải tranh hàng cây màu nước phía trên khối xanh rừng (mặc định có). */
  showTreeline?: boolean;
}

export function Footer({ showTreeline = true }: FooterProps) {
  return (
    <footer className="mt-auto flex w-full flex-col bg-canvas">
      {showTreeline && (
        <div className="relative h-[300px] w-full overflow-hidden">
          <img
            src="/images/illustrations/hang-cay-footer.png"
            alt=""
            aria-hidden="true"
            className="h-full w-full object-cover mix-blend-multiply"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-canvas via-canvas/45 to-transparent"
          />
        </div>
      )}

      <div className="w-full bg-forest text-ink-on-brand">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-10 px-[120px] py-16 max-xl:px-10">
          <div className="flex items-start justify-between gap-12">
            <div className="flex max-w-[340px] flex-col gap-4">
              <Logo tone="ivory" />
              <p className="text-body-14 text-ink-on-brand-muted">
                Đặt lịch khám trực tuyến và lưu hồ sơ sức khỏe ở một nơi.
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <h4 className="text-title-16 text-ink-on-brand">Khám phá</h4>
              <ul className="flex flex-col gap-3 text-body-14 text-ink-on-brand-muted">
                <li>
                  <Link to="/dat-lich/chuyen-khoa" className="hover:text-ink-on-brand">
                    Đặt lịch khám
                  </Link>
                </li>
                <li>
                  <Link to="/huong-dan-dat-lich" className="hover:text-ink-on-brand">
                    Hướng dẫn đặt lịch
                  </Link>
                </li>
                <li>
                  <Link to="/bai-viet" className="hover:text-ink-on-brand">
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
      </div>
    </footer>
  );
}
