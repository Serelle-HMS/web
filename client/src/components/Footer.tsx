import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="mt-auto bg-forest text-ink-on-brand">
      <div className="mx-auto grid max-w-[1200px] grid-cols-3 gap-12 px-6 py-12">
        <div>
          <p className="font-display text-[24px] leading-[32px] font-semibold tracking-wider">
            SERELLE
          </p>
          <p className="mt-3 text-[14px] leading-[22px] text-ink-on-brand-muted">
            Chăm sóc sức khỏe, bắt đầu từ sự lắng nghe.
          </p>
        </div>

        <div>
          <h4 className="text-[14px] leading-[22px] font-semibold text-ink-on-brand">
            Liên kết nhanh
          </h4>
          <ul className="mt-3 flex flex-col gap-2 text-[14px] leading-[22px] text-ink-on-brand-muted">
            <li>
              <Link to="/" className="hover:text-ink-on-brand">
                Trang chủ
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

        <div>
          <h4 className="text-[14px] leading-[22px] font-semibold text-ink-on-brand">
            Phòng khám SERELLE
          </h4>
          <p className="mt-3 text-[14px] leading-[22px] text-ink-on-brand-muted">
            Khu phố 34, Phường Linh Xuân, TP. Hồ Chí Minh
          </p>
          <p className="mt-1 text-[14px] leading-[22px] text-ink-on-brand-muted">
            Thứ 2 – Thứ 6, 07:00 – 11:00 và 13:00 – 17:00
          </p>
          <p className="mt-1 text-[14px] leading-[22px] text-ink-on-brand-muted">
            hotro@serelle.vn
          </p>
        </div>
      </div>
    </footer>
  );
}
