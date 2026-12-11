import { Link } from 'react-router-dom';
import { bookingFaq, supportEmail } from '../lib/homeContact';

const doctors = [
  {
    name: 'TS.BS. Đỗ Minh Hùng',
    specialty: 'Nội soi và phẫu thuật tiêu hóa',
    portrait: 'doctor-hung',
  },
  { name: 'TS.BS. Nguyễn Thị Minh Đức', specialty: 'Thần kinh', portrait: 'doctor-duc' },
  {
    name: 'TS.BS.CKII Nguyễn Văn Hưng',
    specialty: 'Ngoại thần kinh và cột sống',
    portrait: 'doctor-nguyen',
  },
];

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
          <h2 id="home-team-title">Đội ngũ bác sĩ tận tâm, giàu kinh nghiệm.</h2>
          <p className="editorial-description">
            Hồ sơ bác sĩ tham khảo từ Bệnh viện Đa khoa Tâm Anh.
          </p>
          <a className="editorial-link" href="https://tamanhhospital.vn/chuyen-gia/">
            Xem tất cả bác sĩ
          </a>
        </div>
        <ul className="team-roster">
          {doctors.map(({ name, specialty, portrait }) => (
            <li key={portrait}>
              <div className="team-portrait">
                <img
                  src={`/images/doctors/${portrait}.webp`}
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <h3>{name}</h3>
              <p>{specialty}</p>
            </li>
          ))}
        </ul>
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
