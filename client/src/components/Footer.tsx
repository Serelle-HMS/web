import { Link } from 'react-router-dom';
import { HomeFooter } from './HomeFooter';

/**
 * Footer theo Figma v4.6 (Footer 1440×640): chữ SERELLE khổng lồ màu mist, chim bói cá đậu
 * trên chữ R, hàng thông tin ba cột canh đáy. Không còn logo, tranh hàng cây hay khối xanh.
 *
 * Kích thước chữ và vị trí chim tính theo đơn vị cqw (1 cqw = 1% chiều rộng khung 1440 px, nên
 * khung này không được có padding ngang) và co giãn cùng chiều rộng Footer. Hai con số gốc lấy
 * từ Figma là 363 px (cỡ chữ) và 145 px (đỉnh chim).
 */
export function Footer({ home = false }: { home?: boolean }) {
  if (home) return <HomeFooter />;

  return (
    <footer className="mt-auto w-full bg-canvas text-ink">
      <div className="@container relative mx-auto w-full max-w-[1440px] overflow-hidden pb-8">
        {/* Chiều cao dành cho "Khoảng trên" (202) và khung chữ SERELLE (270) của Figma. */}
        <div aria-hidden="true" className="h-[32.778cqw] footer-art-space" />

        <span
          aria-hidden="true"
          className="footer-wordmark pointer-events-none absolute left-[0.278cqw] top-[9.861cqw] select-none whitespace-nowrap font-extrabold leading-none tracking-[-0.04em] text-mist text-[25.208cqw]"
        >
          SERELLE
        </span>
        <img
          src="/images/illustrations/chim-boi-ca-dau.png"
          alt=""
          aria-hidden="true"
          width={126}
          height={134}
          className="footer-bird pointer-events-none absolute left-[33.924%] top-[10.042cqw] w-[4.375%] select-none"
        />

        <div className="footer-details relative mt-12 flex items-end px-4 max-lg:flex-col max-lg:items-start max-lg:gap-8">
          <div className="flex flex-col text-body-14 lg:w-1/2 lg:shrink-0">
            <p>© 2026 SERELLE</p>
            <p>Khu phố 34, Phường Linh Xuân, TP. Hồ Chí Minh</p>
            <p>hotro@serelle.vn</p>
            <p>Thứ 2 – Thứ 6, 07:00–11:00 và 13:00–17:00</p>
          </div>

          <nav aria-label="Liên kết chân trang" className="flex flex-col text-body-14 lg:flex-1">
            <Link to="/dat-lich/chuyen-khoa" className="w-fit hover:underline">
              Đặt lịch khám
            </Link>
            <Link to="/huong-dan-dat-lich" className="w-fit hover:underline">
              Hướng dẫn đặt lịch
            </Link>
            <Link to="/bai-viet" className="w-fit hover:underline">
              Bài viết sức khỏe
            </Link>
          </nav>

          <div className="flex flex-col text-body-14 lg:items-end lg:text-right">
            <p>Đồ án môn SE347</p>
            <p>Trường Đại học Công nghệ Thông tin</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
