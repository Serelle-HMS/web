import { CalendarDays, ChevronRight } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { MedicalIcon, type MedicalIconName } from '../components/MedicalIcon';
import { useAuth } from '../contexts/AuthContext';
import './HomePage.css';
import './Landing.css';
import './GuidePage.css';

interface BookingStep {
  number: string;
  title: string;
  description: string;
  meta: string;
  icon: MedicalIconName;
}

const BOOKING_STEPS: BookingStep[] = [
  {
    number: '01',
    title: 'Chọn chuyên khoa',
    description:
      'Mở Đặt lịch khám và chọn 1 trong 6 chuyên khoa phù hợp với nhu cầu thăm khám (Tiêu hóa, Nội tiết, Da liễu, Tai mũi họng, Mắt, Thần kinh).',
    meta: '6 chuyên khoa · Chọn theo nhu cầu',
    icon: 'stethoscope',
  },
  {
    number: '02',
    title: 'Chọn bác sĩ, ngày và giờ',
    description:
      'Xem thông tin bác sĩ đang phụ trách phòng khám, chọn ngày từ Thứ 2 đến Thứ 6 (trước tối đa 30 ngày) và một khung 2 tiếng. Mỗi bác sĩ nhận tối đa 15 lượt trong một khung giờ.',
    meta: 'Thứ 2 – Thứ 6 · Tối đa 15 lượt / khung',
    icon: 'calendar',
  },
  {
    number: '03',
    title: 'Xác nhận và thanh toán',
    description:
      'Kiểm tra thông tin lịch hẹn, xác nhận tình trạng thẻ BHYT và chọn chuyển khoản QR hoặc ví SERELLE Pay. Hai hình thức thanh toán đều được mô phỏng trong đồ án.',
    meta: 'Chuyển khoản QR hoặc ví điện tử',
    icon: 'payment',
  },
  {
    number: '04',
    title: 'Nhận phiếu và đi khám',
    description:
      'Sau khi thanh toán thành công, bạn nhận số thứ tự và phiếu khám qua email. Hệ thống nhắc trước một ngày. Sau buổi khám, xem lại kết quả và đơn thuốc trong mục Kết quả khám.',
    meta: 'Phiếu điện tử · Nhắc lịch trước 1 ngày',
    icon: 'clipboard',
  },
];

const QUICK_NOTES = [
  {
    title: 'Giờ khám',
    description:
      'Thứ 2 – Thứ 6, các khung 07:00–09:00, 09:00–11:00, 13:00–15:00, 15:00–17:00. Nghỉ Thứ 7 và Chủ nhật.',
    icon: 'hours',
  },
  {
    title: 'Hủy lịch',
    description:
      'Vào Lịch hẹn để hủy phiếu chờ thanh toán hoặc phiếu đã thanh toán còn ở trạng thái Chờ khám. Phiếu đã thanh toán được hoàn tiền (mô phỏng).',
    icon: 'cancelBooking',
  },
  {
    title: 'Hóa đơn',
    description:
      'Bạn có thể tải hóa đơn PDF trong Lịch hẹn sau khi thanh toán thành công. Phiếu đã hoàn tiền không còn hóa đơn để tải.',
    icon: 'receipt',
  },
] as const;

const PREPARATION_ITEMS = [
  {
    title: 'Giấy tờ tùy thân',
    description:
      'Mang theo CCCD gắn chip hoặc xuất trình định danh VNeID khi làm thủ tục tại quầy.',
    icon: 'clipboard',
  },
  {
    title: 'Thời gian có mặt',
    description: 'Đến trước khung giờ hẹn 10 phút và chuẩn bị số thứ tự trong email xác nhận.',
    icon: 'hours',
  },
  {
    title: 'Hồ sơ y tế sẵn có',
    description:
      'Mang theo toa thuốc đang dùng hoặc kết quả xét nghiệm gần nhất để bác sĩ đối chiếu.',
    icon: 'records',
  },
] as const;

function Wave({ top = false, hero = false }: { top?: boolean; hero?: boolean }) {
  return (
    <svg
      className={top ? 'landing-wave upper' : 'landing-wave'}
      viewBox="0 0 1440 90"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d={
          hero
            ? 'M0 52 C215 38 340 16 539 30 C785 47 1060 91 1440 24 V90 H0Z'
            : 'M0 64 C270 -22 383 8 610 48 S1090 108 1440 2 V90 H0Z'
        }
        fill="currentColor"
      />
    </svg>
  );
}

export function GuidePage() {
  const { user } = useAuth();
  const { hash } = useLocation();
  const preparation = useRef<HTMLElement>(null);

  useEffect(() => {
    if (hash === '#chuan-bi') {
      preparation.current?.scrollIntoView();
    }
  }, [hash]);

  const bookHref = user?.role === 'PATIENT' ? '/dat-lich/chuyen-khoa' : '/dang-nhap';

  return (
    <div className="home-page guide-page">
      {/* 1. Compact Cinematic Hero (Zero extra nav buttons or duplicate CTA) */}
      <section className="guide-hero" aria-labelledby="guide-hero-title">
        <div className="guide-hero__photo">
          <img
            src="/images/clinic/sanh-cho.jpg"
            alt="Không gian sảnh chờ tầng 1 tại phòng khám SERELLE"
            className="guide-hero__image"
            width={1600}
            height={1200}
          />
        </div>

        <div className="home-shell guide-hero__content">
          <nav aria-label="Breadcrumb" className="guide-breadcrumb">
            <Link to="/">Trang chủ</Link>
            <ChevronRight size={14} strokeWidth={1.75} aria-hidden="true" />
            <span aria-current="page">Hướng dẫn đặt lịch</span>
          </nav>

          <p className="landing-eyebrow">Hướng dẫn đặt lịch</p>
          <h1 id="guide-hero-title">
            Đặt lịch khám trong <em>4 bước</em>
          </h1>
          <p className="guide-hero__lead">
            Chọn chuyên khoa, bác sĩ và khung giờ trước khi đến phòng khám. Không cần giấy tờ rườm
            rà hay nhập số thẻ BHYT khi đặt hẹn.
          </p>
        </div>

        <Wave hero />
      </section>

      {/* 2. 4-Step Horizontal Editorial Journey */}
      <section
        id="quy-trinh"
        className="home-shell guide-journey"
        aria-labelledby="guide-steps-title"
      >
        <div className="guide-section-header">
          <p className="landing-eyebrow">Quy trình từng bước</p>
          <h2 id="guide-steps-title" className="home-title">
            Chi tiết 4 bước đặt khám
          </h2>
        </div>

        <ol className="guide-journey__track">
          {BOOKING_STEPS.map(({ number, title, description, meta, icon }) => (
            <li key={number} className="guide-step">
              <div className="guide-step__top">
                <span className="guide-step__number">{number}</span>
                <MedicalIcon name={icon} />
              </div>

              <span className="guide-step__meta">{meta}</span>
              <h3 className="guide-step__title">{title}</h3>
              <p className="guide-step__desc">{description}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* 3. Preparation Band — 3-Column Frosted Forest Strip with Organic Waves */}
      <section
        id="chuan-bi"
        ref={preparation}
        aria-labelledby="preparation-title"
        className="journey guide-prep"
      >
        <Wave top />
        <div className="home-shell journey-glass">
          <div className="guide-prep__intro">
            <p className="landing-eyebrow">Trước khi đến</p>
            <h2 id="preparation-title">Cần chuẩn bị trước buổi khám</h2>
            <p className="guide-prep__lead">
              Chuẩn bị sẵn giấy tờ và hồ sơ liên quan giúp việc tiếp nhận tại quầy diễn ra nhanh
              gọn.
            </p>
          </div>

          <ul className="guide-prep__grid">
            {PREPARATION_ITEMS.map(({ title, description, icon }) => (
              <li key={title} className="guide-prep__item">
                <MedicalIcon name={icon} />
                <h3>{title}</h3>
                <p>{description}</p>
              </li>
            ))}
          </ul>
        </div>
        <Wave />
      </section>

      <section id="luu-y" className="home-shell guide-notes" aria-labelledby="guide-notes-title">
        <figure className="guide-notes__frame">
          {/* National Cancer Institute, Unsplash License: https://unsplash.com/photos/tl447mekwuQ */}
          <img
            src="/images/clinic/nci-doctor-consultation.webp"
            alt="Bác sĩ cầm hồ sơ và trò chuyện với bệnh nhân trong phòng khám"
            width={1400}
            height={912}
            loading="lazy"
          />
        </figure>

        <div className="guide-notes__content">
          <p className="landing-eyebrow">Quy định tiếp nhận</p>
          <h2 id="guide-notes-title" className="home-title">
            Lưu ý nhanh
          </h2>
          <p className="home-lead">
            Thông tin về khung giờ khám trong tuần, chính sách hủy lịch hoàn tiền và cách tải hóa
            đơn điện tử.
          </p>

          <div className="guide-notes__list">
            {QUICK_NOTES.map((note) => (
              <article key={note.title} className="guide-notes__row">
                <MedicalIcon name={note.icon} />
                <div>
                  <h3>{note.title}</h3>
                  <p>{note.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Single Pre-Footer Booking Banner (Only "Đặt lịch khám" CTA on the page) */}
      <section className="home-shell landing-end guide-end" aria-labelledby="guide-end-title">
        <div className="guide-end__copy">
          <p className="landing-eyebrow">Đặt hẹn trực tuyến</p>
          <h2 id="guide-end-title">Đã sẵn sàng cho buổi khám của bạn?</h2>
          <p className="guide-end__sub">
            Chọn chuyên khoa, bác sĩ và khung giờ phù hợp trong hệ thống đặt lịch SERELLE.
          </p>
        </div>

        <Link to={bookHref}>
          <CalendarDays size={18} aria-hidden="true" />
          Đặt lịch khám
        </Link>
      </section>
    </div>
  );
}
