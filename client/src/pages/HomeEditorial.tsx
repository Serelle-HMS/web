import { Link } from 'react-router-dom';
import { bookingFaq, supportEmail } from '../lib/homeContact';

export function HomeEditorial() {
  return (
    <>
      <section
        className="home-team story-width"
        data-scene
        id="doi-ngu-bac-si"
        aria-labelledby="home-team-title"
      >
        <div className="story-intro">
          <p className="story-kicker">Đội ngũ bác sĩ</p>
          <h2 id="home-team-title">Tìm bác sĩ theo chuyên khoa.</h2>
          <p className="editorial-description">Xem hồ sơ bác sĩ và chọn lịch khám phù hợp.</p>
          <Link className="editorial-link" to="/doi-ngu-bac-si">
            Xem tất cả bác sĩ
          </Link>
        </div>
      </section>
      <section
        className="home-support story-width"
        id="ho-tro"
        aria-labelledby="home-support-title"
      >
        <div className="story-intro">
          <p className="story-kicker">Hỗ trợ</p>
          <h2 id="home-support-title">Luôn sẵn sàng hỗ trợ bạn.</h2>
          <p>Mọi thông tin cần thiết trước khi bạn bắt đầu tại SERELLE.</p>
        </div>
        <ul className="support-links">
          <li>
            <div>
              <h3>Câu hỏi thường gặp</h3>
              <p>Tìm hiểu về đặt lịch và quy trình thăm khám.</p>
            </div>
            <Link className="editorial-link" to={bookingFaq}>
              Tìm hiểu thêm
            </Link>
          </li>
          <li>
            <div>
              <h3>Liên hệ hỗ trợ</h3>
              <p>Gửi email nếu bạn cần thêm thông tin.</p>
            </div>
            <a className="editorial-link" href={`mailto:${supportEmail}`}>
              Liên hệ
            </a>
          </li>
        </ul>
      </section>
    </>
  );
}
