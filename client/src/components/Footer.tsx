import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { clinicAddress, clinicHours, supportEmail } from '../lib/homeContact';
import './HomeFooter.css';

// Chữ "SERELLE" (Plus Jakarta Sans ExtraBold, giãn chữ −4%) đã đổi sẵn thành đường nét:
// không phải tải thêm phông và luôn vừa khít bề ngang ở mọi màn hình.
const WORDMARK_PATH =
  'M304 769Q234 769 172 744Q111 718 66 671Q22 624 0 560L127 503Q155 564 204 599Q254 634 314 634Q346 634 369 624Q392 614 405 596Q418 579 418 555Q418 529 402 510Q386 492 352 481L206 433Q117 404 72 350Q27 297 27 222Q27 156 60 106Q92 56 150 28Q209 0 285 0Q352 0 409 23Q466 46 508 88Q549 130 570 189L444 246Q423 194 381 164Q339 135 285 135Q254 135 230 145Q206 155 193 174Q180 192 180 216Q180 242 197 262Q214 281 248 292L391 338Q481 367 526 419Q570 471 570 546Q570 611 536 662Q502 712 442 740Q383 769 304 769ZM640 757V12H1141V147H795V316H1121V451H795V622H1141V757ZM1189 757V12H1474Q1551 12 1610 39Q1670 66 1704 119Q1738 172 1738 250Q1738 326 1703 380Q1668 433 1609 460L1779 757H1605L1454 487H1344V757ZM1344 352H1475Q1508 352 1532 339Q1556 326 1570 303Q1583 280 1583 250Q1583 219 1570 196Q1556 173 1532 160Q1508 147 1475 147H1344ZM1816 757V12H2317V147H1971V316H2297V451H1971V622H2317V757ZM2365 757V12H2520V622H2835V757ZM2872 757V12H3027V622H3342V757ZM3379 757V12H3880V147H3534V316H3860V451H3534V622H3880V757Z';

/** Tiêu đề, nút đặt lịch, liên kết và thông tin canh giữa; chữ SERELLE mờ dần xuống đáy trang. */
export function Footer() {
  const { user } = useAuth();
  return (
    <footer className="site-footer">
      <div className="site-footer__info">
        <h2 className="site-footer__headline">Chăm sóc sức khỏe, bắt đầu từ sự lắng nghe</h2>
        {user?.role !== 'DOCTOR' && (
          <Link className="site-footer__cta" to="/dat-lich/chuyen-khoa">
            Đặt lịch khám
          </Link>
        )}

        <nav aria-label="Liên kết chân trang">
          <Link to="/huong-dan-dat-lich">Hướng dẫn đặt lịch</Link>
          <Link to="/bai-viet">Bài viết sức khỏe</Link>
          <Link to="/ve-chung-toi">Về chúng tôi</Link>
          <a href={'mailto:' + supportEmail}>{supportEmail}</a>
        </nav>

        <div className="site-footer__meta">
          <p>{clinicAddress}</p>
          <p>{clinicHours}</p>
          <p>© 2026 SERELLE · Đồ án môn SE347, Trường Đại học Công nghệ Thông tin</p>
        </div>
      </div>

      <div className="site-footer__mark">
        <svg
          className="site-footer__wordmark"
          viewBox="0 0 3880 769"
          aria-hidden="true"
          focusable="false"
        >
          <defs>
            <path id="site-footer-word" d={WORDMARK_PATH} />
            <linearGradient
              id="site-footer-fade"
              gradientUnits="userSpaceOnUse"
              x1="0"
              y1="0"
              x2="0"
              y2="769"
            >
              <stop className="site-footer__fade-from" offset="0.35" />
              <stop className="site-footer__fade-mid" offset="0.8" />
              <stop className="site-footer__fade-to" offset="1" />
            </linearGradient>
            {/* Nhòe dần về chân: bản nét mờ đi đúng lúc bản nhòe hiện lên. */}
            <filter id="site-footer-blur" x="-3%" y="-10%" width="106%" height="130%">
              <feGaussianBlur stdDeviation="28" />
            </filter>
            <linearGradient id="site-footer-sharp-ramp" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0.48" stopColor="#fff" />
              <stop offset="0.76" stopColor="#000" />
            </linearGradient>
            <linearGradient id="site-footer-soft-ramp" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0.3" stopColor="#000" />
              <stop offset="0.56" stopColor="#fff" />
            </linearGradient>
            {['sharp', 'soft'].map((layer) => (
              <mask
                key={layer}
                id={`site-footer-${layer}`}
                maskUnits="userSpaceOnUse"
                x="-120"
                y="-80"
                width="4120"
                height="980"
              >
                <rect width="3880" height="769" fill={`url(#site-footer-${layer}-ramp)`} />
                {layer === 'soft' && (
                  <rect x="-120" y="769" width="4120" height="140" fill="#fff" />
                )}
              </mask>
            ))}
          </defs>
          <g mask="url(#site-footer-sharp)">
            <use href="#site-footer-word" fill="url(#site-footer-fade)" />
          </g>
          <g mask="url(#site-footer-soft)">
            <use
              href="#site-footer-word"
              fill="url(#site-footer-fade)"
              filter="url(#site-footer-blur)"
            />
          </g>
        </svg>
        <img
          className="site-footer__bird"
          src="/images/illustrations/chim-boi-ca-dau.png"
          alt=""
          aria-hidden="true"
          width={126}
          height={134}
        />
      </div>
    </footer>
  );
}
