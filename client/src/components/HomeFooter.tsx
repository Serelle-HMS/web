import { Link } from 'react-router-dom';
import {
  bookingFaq,
  clinicAddress,
  clinicDirections,
  clinicHours,
  supportEmail,
} from '../lib/homeContact';
import './HomeFooter.css';

export function HomeFooter() {
  return (
    <footer className="home-footer">
      <div className="home-footer__inner">
        <div className="home-footer__groups">
          <div>
            <Link className="home-footer__brand" to="/">
              SERELLE
            </Link>
            <p>Hệ thống đặt lịch và theo dõi lịch khám.</p>
          </div>
          <nav aria-label="Điều hướng chân trang">
            <h2>Điều hướng</h2>
            <Link to="/chuyen-khoa">Chuyên khoa</Link>
            <Link to="/#doi-ngu-bac-si">Đội ngũ bác sĩ</Link>
            <Link to="/huong-dan-dat-lich">Hướng dẫn đặt lịch</Link>
            <Link to="/bai-viet">Góc sức khỏe</Link>
          </nav>
          <nav aria-label="Hỗ trợ và đăng nhập">
            <h2>Hỗ trợ</h2>
            <Link to={bookingFaq}>Câu hỏi thường gặp</Link>
            <a href={`mailto:${supportEmail}`}>Liên hệ hỗ trợ</a>
            <Link to="/dang-nhap">Đăng nhập bác sĩ</Link>
          </nav>
          <div>
            <h2>Thông tin liên hệ</h2>
            <address>{clinicAddress}</address>
            <p>{clinicHours}</p>
            <a href={clinicDirections} target="_blank" rel="noreferrer">
              Chỉ đường trên Google Maps
            </a>
          </div>
        </div>
        <div className="home-footer__bottom">
          <p>© 2026 SERELLE</p>
          <p>Đồ án môn SE347 · Trường Đại học Công nghệ Thông tin</p>
        </div>
      </div>
    </footer>
  );
}
