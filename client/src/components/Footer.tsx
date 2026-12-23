import { ArrowRight, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { clinicAddress, clinicDays, clinicTimes, supportEmail } from '../lib/homeContact';
import { Logo } from './Logo';
import './HomeFooter.css';

export function Footer() {
  const { user } = useAuth();
  return (
    <footer className="home-footer">
      <div className="home-footer__inner">
        <div className="home-footer__groups">
          <section aria-label="SERELLE">
            <Link className="home-footer__brand" to="/" aria-label="SERELLE, về trang chủ">
              <Plus size={24} strokeWidth={3} aria-hidden="true" />
              <Logo tone="ivory" />
            </Link>
            <p>Đặt lịch khám và theo dõi hồ sơ sức khỏe của bạn.</p>
            {user?.role !== 'DOCTOR' && (
              <Link className="home-footer__booking" to="/dat-lich/chuyen-khoa">
                Đặt lịch khám <ArrowRight size={17} aria-hidden="true" />
              </Link>
            )}
          </section>
          <nav aria-label="Khám bệnh">
            <h2>Khám bệnh</h2>
            <Link to="/chuyen-khoa">Chuyên khoa</Link>
            <Link to="/doi-ngu-bac-si">Đội ngũ bác sĩ</Link>
            {user?.role !== 'DOCTOR' && <Link to="/dat-lich/chuyen-khoa">Đặt lịch khám</Link>}
          </nav>
          <nav aria-label="Hỗ trợ">
            <h2>Hỗ trợ</h2>
            <Link to="/ve-chung-toi">Về chúng tôi</Link>
            <Link to="/huong-dan-dat-lich">Hướng dẫn đặt lịch</Link>
            <Link to="/bai-viet">Góc sức khỏe</Link>
            <Link to="/#sr-hoi-dap">Câu hỏi thường gặp</Link>
          </nav>
          <section aria-labelledby="footer-contact">
            <h2 id="footer-contact">Liên hệ</h2>
            <address>
              <a href={'mailto:' + supportEmail}>{supportEmail}</a>
              <p>{clinicAddress}</p>
              <p>
                {clinicDays}
                <br />
                {clinicTimes}
              </p>
            </address>
          </section>
        </div>
        <div className="home-footer__bottom">
          <span>
            <span>© 2026 SERELLE</span> ·{' '}
            <span>Đồ án môn SE347, Trường Đại học Công nghệ Thông tin</span>
          </span>
          {!user && <Link to="/dang-nhap">Đăng nhập cho bác sĩ</Link>}
        </div>
      </div>
    </footer>
  );
}
