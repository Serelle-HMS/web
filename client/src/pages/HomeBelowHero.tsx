import { useLayoutEffect } from 'react';
import {
  ArrowUpRight,
  Clock3,
  MapPin,
  Mail,
  Plus,
  ArrowRight,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { SpecialtyList } from '../components/SpecialtyList';
import { specialtiesQuery } from '../lib/clinicDoctors';
import { BookingMessage } from './BookingFrame';
import {
  clinicAddress,
  clinicDays,
  clinicDirections,
  clinicMap,
  clinicTimes,
  supportEmail,
} from '../lib/homeContact';
import { HealthArticleHighlights } from './HealthArticlesPage';
import { useAuth } from '../contexts/AuthContext';
import data from '../lib/home-content.json';
import './HomeBelowHero.css';

const { faq } = data;

function Specialties() {
  const specialties = useQuery(specialtiesQuery);
  return (
    <section className="sr-wrap sr-pad" id="sr-chuyen-khoa" aria-labelledby="sr-specialty-title">
      <div className="sr-section-heading">
        <h2 id="sr-specialty-title">Các chuyên khoa</h2>
        <Link className="sr-route" to="/chuyen-khoa">
          Tất cả chuyên khoa <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </div>
      {specialties.data?.length ? (
        <SpecialtyList specialties={specialties.data} carousel />
      ) : specialties.isSuccess ? (
        <p role="status">Hiện chưa có chuyên khoa.</p>
      ) : (
        <BookingMessage
          loading={specialties.isPending}
          error={specialties.error}
          onRetry={() => void specialties.refetch()}
        />
      )}
    </section>
  );
}

function FindDoctor() {
  return (
    <section className="sr-doctors" aria-labelledby="sr-doctors-title">
      <div className="sr-wrap">
        <img src="/images/care/team.webp" alt="" loading="lazy" />
        <div>
          <h2 id="sr-doctors-title">Tìm bác sĩ</h2>
          <p>Tra cứu theo tên hoặc chuyên khoa để xem hồ sơ bác sĩ và chọn giờ khám.</p>
          <Link className="booking-button" to="/doi-ngu-bac-si">
            Đội ngũ bác sĩ <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

function Record() {
  const { user } = useAuth();
  if (user?.role === 'DOCTOR') return null;
  return (
    <section className="sr-home-cta" id="sr-ho-so" aria-labelledby="sr-record-title">
      <div className="sr-wrap sr-home-cta__grid">
        <div className="sr-home-cta__copy">
          <h2 id="sr-record-title">
            Đặt lịch khám
            <br />
            ngay hôm nay
          </h2>
          <p>
            Sức khỏe của bạn luôn là ưu tiên hàng đầu — đặt lịch khám ngay hôm nay để chủ động chọn chuyên khoa, bác sĩ và theo dõi kết quả trực tuyến.
          </p>
          <div className="sr-home-cta__buttons">
            <Link className="sr-cta-pill sr-cta-pill--solid" to="/dat-lich/chuyen-khoa">
              <span>Đặt lịch khám</span>
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <Link className="sr-cta-pill sr-cta-pill--outline" to="/doi-ngu-bac-si">
              <span>Tìm bác sĩ</span>
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="sr-home-cta__visual" aria-hidden="true">
          <svg className="sr-home-cta__cross" viewBox="0 0 320 320" fill="none">
            <path
              d="M112 24C112 10.7452 122.745 0 136 0H184C197.255 0 208 10.7452 208 24V112H24C10.7452 112 0 122.745 0 136V184C0 197.255 10.7452 208 24 208H112V296C112 309.255 122.745 320 136 320H184V112H112V24Z"
              fill="#9dd9e5"
            />
            <path
              d="M184 112H296C309.255 112 320 122.745 320 136V184C320 197.255 309.255 208 296 208H208V296C208 309.255 197.255 320 184 320V112Z"
              fill="#008ca1"
            />
          </svg>
          <img
            src="/images/doctors/doctor-cta-cutout.png"
            alt=""
            className="sr-home-cta__doctor"
            loading="eager"
          />
        </div>
      </div>
    </section>
  );
}

function News() {
  return (
    <section className="sr-pad sr-light" id="sr-bai-viet" aria-labelledby="sr-news-title">
      <div className="sr-wrap">
        <div className="sr-news-heading">
          <h2 id="sr-news-title">Góc sức khỏe</h2>
          <Link to="/bai-viet">
            Tất cả bài viết <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
        <HealthArticleHighlights />
      </div>
    </section>
  );
}
function Location() {
  return (
    <section
      className="sr-wrap sr-pad sr-split grid items-center"
      id="sr-lien-he"
      aria-labelledby="sr-location-title"
    >
      <div>
        <h2 id="sr-location-title">Thông tin phòng khám</h2>
        <dl className="sr-address">
          <div>
            <dt>
              <MapPin aria-hidden="true" />
              Địa chỉ
            </dt>
            <dd>
              {clinicAddress}
              <br />
              <span className="text-body-14">
                Địa điểm minh họa tại Trường Đại học Công nghệ Thông tin.
              </span>
            </dd>
          </div>
          <div>
            <dt>
              <Clock3 aria-hidden="true" />
              Giờ làm việc
            </dt>
            <dd>
              {clinicDays}
              <br />
              {clinicTimes}
            </dd>
          </div>
          <div>
            <dt>
              <Mail aria-hidden="true" />
              Email hỗ trợ
            </dt>
            <dd>
              <a href={'mailto:' + supportEmail}>{supportEmail}</a>
            </dd>
          </div>
        </dl>
        <a className="sr-action" href={clinicDirections} target="_blank" rel="noopener noreferrer">
          <span aria-hidden="true">
            <ArrowUpRight />
          </span>
          Chỉ đường
        </a>
      </div>
      <div className="sr-location">
        <iframe
          title="Bản đồ địa điểm minh họa tại Trường Đại học Công nghệ Thông tin"
          src={clinicMap}
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
    </section>
  );
}
function FAQ() {
  return (
    <section
      className="sr-wrap sr-pad sr-split sr-faq grid"
      id="sr-hoi-dap"
      aria-labelledby="sr-faq-title"
    >
      <div>
        <h2 id="sr-faq-title">Câu hỏi thường gặp</h2>
        <Link className="sr-route" to="/huong-dan-dat-lich">
          Hướng dẫn đặt lịch <ArrowUpRight size={18} aria-hidden="true" />
        </Link>
      </div>
      <div>
        {faq.map(([q, a]) => (
          <details key={q}>
            <summary>
              {q}
              <Plus size={21} />
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
const sectionIds: Record<string, string> = {
  'chuyen-khoa': 'sr-chuyen-khoa',
  'ho-so-dien-tu': 'sr-ho-so',
  'lien-he': 'sr-lien-he',
  'cau-hoi-thuong-gap': 'sr-hoi-dap',
};

export function HomeBelowHero() {
  const { hash, key } = useLocation();
  useLayoutEffect(() => {
    if (!hash) return;
    const id = hash.slice(1);
    document.getElementById(sectionIds[id] ?? id)?.scrollIntoView({ block: 'start' });
  }, [hash, key]);

  return (
    <div className="sr-below">
      <Specialties />
      <FindDoctor />
      <News />
      <Record />
      <Location />
      <FAQ />
    </div>
  );
}
