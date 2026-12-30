import { Link } from 'react-router-dom';
import { FEATURES } from '../lib/features';
import './AboutUsPage.css';

function HLetterGraphic() {
  return (
    <svg
      className="main-letter main-letter--h"
      viewBox="0 0 232 210"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="h-shadow-l"
          x1="52"
          y1="199"
          x2="52"
          y2="210"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopOpacity="0.05" />
          <stop offset="1" stopOpacity="0" />
        </linearGradient>
        <linearGradient
          id="h-shadow-r"
          x1="180"
          y1="199"
          x2="180"
          y2="210"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopOpacity="0.05" />
          <stop offset="1" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M18 199.062L0 210H108L88 199.062H18Z" fill="url(#h-shadow-l)" />
      <path d="M144 199.062L126 210H232L214 199.062H144Z" fill="url(#h-shadow-r)" />
      <path d="M36 0H69.2V85H162.8V0H196V199.945H162.8V113H69.2V199.945H36V0Z" fill="#6e56cf" />
    </svg>
  );
}

function LLetterGraphic() {
  return (
    <svg
      className="main-letter main-letter--l"
      viewBox="0 0 205 210"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="l-shadow"
          x1="102"
          y1="199"
          x2="102"
          y2="210"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopOpacity="0.05" />
          <stop offset="1" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M48 199.062L8 210H196L156 199.062H48Z" fill="url(#l-shadow)" />
      <path d="M48 0H81.2V171.919H164V199.945H48V0Z" fill="#6e56cf" />
    </svg>
  );
}

const CLINIC_SPACES = [
  {
    title: 'Sảnh tiếp nhận & lễ tân',
    caption: 'Quầy tiếp nhận đặt lịch nhanh, màn hình điều phối số thứ tự và khu chờ thông thoáng.',
    image: '/images/clinic/serelle-hospital-lobby.jpg',
    to: '/huong-dan-dat-lich',
  },
  {
    title: 'Phòng khám & nội soi chuyên khoa',
    caption: 'Trang bị hệ thống nội soi, siêu âm và dụng cụ thăm khám chuyên biệt cho từng khoa.',
    image: '/images/specialty-detail/tai-mui-hong-overview.jpg',
    to: '/chuyen-khoa',
  },
  {
    title: 'Gói tầm soát sức khỏe bài bản',
    caption:
      'Các hạng mục xét nghiệm máu, nước tiểu và chẩn đoán hình ảnh phối hợp trong một buổi.',
    image: '/images/packages/hm-tt25-nu.webp',
    to: '/goi-kham',
  },
  {
    title: 'Đội ngũ bác sĩ chuyên khoa',
    caption: 'Bác sĩ giàu kinh nghiệm trực tiếp tư vấn lâm sàng và theo dõi hồ sơ bệnh án lâu dài.',
    image: '/images/specialty-detail/gan-tuy-mat-banner.webp',
    to: '/doi-ngu-bac-si',
  },
  {
    title: 'Hồ sơ & kết quả khám trực tuyến',
    caption: 'Xem lại lịch hẹn, kết quả khám, đơn thuốc và hóa đơn của bạn sau khi đăng nhập.',
    image: '/images/care/hm-doi-chieu-ket-qua-theo-thoi-gian.webp',
    to: '/ket-qua-kham',
  },
] as const;

/* Luôn hiện 4 thẻ: khi gói khám đang tắt thì thẻ hồ sơ trực tuyến thế chỗ thẻ gói khám. */
const VISIBLE_CLINIC_SPACES = CLINIC_SPACES.filter((space) => {
  if (space.to === '/goi-kham') return FEATURES.healthPackages;
  if (space.to === '/ket-qua-kham') return !FEATURES.healthPackages;
  return true;
});

export function AboutUsPage() {
  return (
    <article className="about-page" aria-labelledby="about-hero-title">
      <header className="about-hero">
        <img
          className="about-hero__photo"
          src="/images/clinic/serelle-hospital-lobby.jpg"
          alt="Sảnh tiếp đón Phòng khám Đa khoa SERELLE"
          fetchPriority="high"
        />
        <div className="about-hero__inner">
          <div className="about-hero__copy">
            <h1 className="site-title" id="about-hero-title">
              Về chúng tôi
            </h1>
            <p>
              Phòng khám Đa khoa SERELLE kết hợp chuẩn mực y khoa hiện đại với quy trình tiếp nhận
              khoa học, nhẹ nhàng và minh bạch.
            </p>
          </div>
        </div>
      </header>

      <section className="about-split" aria-labelledby="about-welcome-title">
        <div className="about-split__media">
          <img
            src="/images/clinic/serelle-about-exterior.jpg"
            alt="Bác sĩ Phòng khám Đa khoa SERELLE trước sảnh chính"
          />
        </div>
        <div className="about-split__panel about-split__panel--tinted">
          <div className="about-split__content">
            <h2 id="about-welcome-title">
              Chào mừng đến với SERELLE
              <br />
              Phòng khám Đa khoa ngoại trú tận tâm &amp; chuẩn mực
            </h2>
            <p>
              SERELLE hướng đến trải nghiệm chăm sóc sức khỏe lấy người bệnh làm trung tâm với chi
              phí công khai và quy trình đặt lịch rõ ràng. Từ tiếp nhận, sàng lọc tiền sử dị ứng đến
              trả kết quả và đơn thuốc đều được kết nối liền mạch trên một hồ sơ thống nhất.
            </p>
            <p>
              Quy tụ 30 bác sĩ thuộc 6 chuyên khoa lâm sàng cùng 8 gói tầm soát tổng quát, SERELLE
              tối ưu thời gian thăm khám để mỗi buổi hẹn đều diễn ra chu đáo, không vội vã.
            </p>
          </div>
        </div>
      </section>

      <section
        className="about-split about-split--reverse"
        aria-labelledby="about-philosophy-title"
      >
        <div className="about-split__panel">
          <div className="about-split__content">
            <h2 id="about-philosophy-title">Sứ mệnh &amp; Cội nguồn SERELLE</h2>
            <p>
              Tên gọi <strong>SERELLE</strong> là sự giao thoa giữa tinh thần <em>Serene</em> (tĩnh
              tại, an yên) và triết lý y học Hy Lạp cổ đại <strong>Iatrikē (Ἰατρική)</strong> — nghệ
              thuật chăm sóc, chữa lành bằng tri thức chuẩn xác kết hợp lòng thấu cảm.
            </p>
            <p>
              Lấy biểu tượng nữ thần sức khỏe <em>Hygeia</em> làm kim chỉ nam, chúng tôi đồng hành
              cùng người bệnh từ bước phòng ngừa chủ động đến điều trị chuyên khoa, giữ cho mọi lần
              thăm khám luôn bình an và đáng tin cậy.
            </p>
          </div>
        </div>
        <div className="about-split__media">
          <img
            src="/images/clinic/about-care-clean.jpg"
            alt="Điều dưỡng SERELLE ân cần thăm hỏi người bệnh tại phòng khám"
          />
        </div>
      </section>

      {/* CARE-style typography + exact watercolor lotus system adapted for SERELLE (H · E · A · L) */}
      <section className="section-about-care" aria-labelledby="about-values-title">
        <header className="about-care-intro">
          <p className="about-eyebrow">Giá trị cốt lõi · Iatrikē &amp; Hygeia</p>
          <h2 id="about-values-title">Triết lý chăm sóc H · E · A · L tại SERELLE</h2>
        </header>

        <div className="care-layout">
          {/* Letter H */}
          <div className="care-block">
            <div className="letter-img letter-h">
              <img src="/images/about-lotus/letter-e.png" alt="" className="mold" />
              <HLetterGraphic />
              <img src="/images/about-lotus/c-asset-1.png" alt="" className="decor decor-1" />
              <img src="/images/about-lotus/c-asset-2.png" alt="" className="decor decor-2" />
              <img src="/images/about-lotus/c-asset-3.png" alt="" className="decor decor-3" />
              <img src="/images/about-lotus/c-asset-4.png" alt="" className="decor decor-4" />
            </div>
            <div className="care-letter-content">
              <h3 className="care-title">
                Hài hòa <br />
                <span className="teal-txt">thể chất &amp; tinh thần</span>
              </h3>
              <p className="desc txt-center">
                Theo tinh thần Hygeia của y học Hy Lạp, sức khỏe bền vững khởi nguồn từ cân bằng
                toàn diện cả thể chất lẫn tâm lý người bệnh.
              </p>
            </div>
          </div>

          {/* Letter E */}
          <div className="care-block">
            <div className="letter-img letter-e">
              <img src="/images/about-lotus/letter-e.png" alt="" className="mold" />
              <img src="/images/about-lotus/e-letter.svg" alt="" className="main-letter" />
              <img src="/images/about-lotus/e-asset-1.png" alt="" className="decor decor-1" />
              <img src="/images/about-lotus/e-asset-2.png" alt="" className="decor decor-2" />
            </div>
            <div className="care-letter-content">
              <h3 className="care-title">
                Êm dịu <br />
                <span className="teal-txt">trong từng buổi khám</span>
              </h3>
              <p className="desc txt-center">
                Lắng nghe kiên nhẫn và giải thích cặn kẽ từng chỉ số để người bệnh luôn thấy an tâm,
                được tôn trọng trong mọi khoảnh khắc.
              </p>
            </div>
          </div>

          {/* Letter A */}
          <div className="care-block">
            <div className="letter-img letter-a">
              <img src="/images/about-lotus/letter-a.png" alt="" className="mold" />
              <img src="/images/about-lotus/a-letter.svg" alt="" className="main-letter" />
              <img src="/images/about-lotus/a-asset-1.png" alt="" className="decor decor-1" />
              <img src="/images/about-lotus/a-asset-2.png" alt="" className="decor decor-2" />
              <img src="/images/about-lotus/a-asset-3.png" alt="" className="decor decor-3" />
              <img src="/images/about-lotus/a-asset-4.png" alt="" className="decor decor-4" />
              <img src="/images/about-lotus/a-asset-5.png" alt="" className="decor decor-5" />
            </div>
            <div className="care-letter-content">
              <h3 className="care-title">
                An toàn <br />
                <span className="teal-txt">và chuẩn xác lâm sàng</span>
              </h3>
              <p className="desc txt-center">
                Khởi nguồn từ Iatrikē, mọi đơn thuốc và chỉ định đều được đối chiếu dị ứng, bệnh sử
                và phác đồ y khoa minh bạch.
              </p>
            </div>
          </div>

          {/* Letter L */}
          <div className="care-block">
            <div className="letter-img letter-l">
              <img src="/images/about-lotus/letter-r.png" alt="" className="mold" />
              <LLetterGraphic />
              <img src="/images/about-lotus/r-asset-1.png" alt="" className="decor decor-1" />
              <img src="/images/about-lotus/r-asset-2.png" alt="" className="decor decor-2" />
            </div>
            <div className="care-letter-content">
              <h3 className="care-title">
                Liên kết <br />
                <span className="teal-txt">đồng hành dài lâu</span>
              </h3>
              <p className="desc txt-center">
                Lưu giữ xuyên suốt lịch sử khám, đơn thuốc và kết quả qua từng lần hẹn giúp bác sĩ
                chăm sóc liên tục và hiệu quả.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="about-stats" aria-labelledby="about-stats-title">
        <div className="about-container">
          <h2 id="about-stats-title">Phòng khám Đa khoa SERELLE qua những con số</h2>
          <div className="about-stats__grid">
            <p className="about-stats__lead">
              Mọi chuyên khoa và hồ sơ khám trên SERELLE được chuẩn hóa theo quy trình ngoại trú
              khép kín, rõ ràng từng bước.
            </p>
            <dl className="about-stats__numbers">
              <div>
                <dt>Chuyên khoa lâm sàng trọng điểm</dt>
                <dd>6</dd>
              </div>
              <div>
                <dt>Bác sĩ chuyên khoa trực tiếp thăm khám</dt>
                <dd>30</dd>
              </div>
              {FEATURES.healthPackages && (
                <div>
                  <dt>Gói khám sức khỏe &amp; tầm soát bài bản</dt>
                  <dd>8</dd>
                </div>
              )}
              <div>
                <dt>Hồ sơ, đơn thuốc &amp; lịch hẹn trực tuyến</dt>
                <dd>100%</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <section className="about-spaces" aria-labelledby="about-spaces-title">
        <div className="about-container">
          <header className="about-spaces__head">
            <h2 id="about-spaces-title">Cơ sở vật chất &amp; dịch vụ của SERELLE</h2>
            <p>
              Không gian tiếp nhận chuyên nghiệp, phòng khám chuyên khoa sạch sẽ và quy trình tầm
              soát sức khỏe bài bản.
            </p>
          </header>

          <ul className="about-spaces__grid">
            {VISIBLE_CLINIC_SPACES.map((space) => (
              <li key={space.title} className="about-space-card">
                <Link to={space.to}>
                  <div className="about-space-card__media">
                    <img src={space.image} alt="" loading="eager" />
                  </div>
                  <div className="about-space-card__body">
                    <h3>{space.title}</h3>
                    <p>{space.caption}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </article>
  );
}
