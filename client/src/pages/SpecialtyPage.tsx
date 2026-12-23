import { ArrowLeft, CalendarDays, ClipboardList, FileText, NotebookPen, Pill } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import type { Specialty } from '../api/types';
import { SPECIALTY_PATHS } from '../lib/specialty-paths';
import { QuickCareBar } from '../components/QuickCareBar';
import { DoctorResults } from '../components/DoctorResults';
import { schedulePath, specialtiesQuery } from '../lib/clinicDoctors';
import { SPECIALTY_TAB_CONTENT } from '../lib/specialty-tab-content';
import { BookingMessage } from './BookingFrame';
import { formatServicePrice } from '../lib/health-packages';
import './SpecialtyPage.css';

// Banner and overview pairs from hoanmy.com/danh-sach-chuyen-khoa/{slug}/.
const specialtyPhotos: Record<number, [string, string]> = {
  1: ['gan-tuy-mat', 'webp'],
  2: ['noi-tiet', 'webp'],
  3: ['da-lieu', 'jpg'],
  4: ['tai-mui-hong', 'jpg'],
  5: ['mat', 'jpg'],
  6: ['ngoai-than-kinh', 'webp'],
};

const overviewText: Record<number, string> = {
  1: 'Bạn có thể đến khám khi bị đau vùng thượng vị, trào ngược, đầy bụng hoặc rối loạn tiêu hóa kéo dài. Bác sĩ cũng tư vấn xét nghiệm vi khuẩn HP và theo dõi các bệnh gan mật.',
  2: 'Bác sĩ khám và theo dõi người bệnh đái tháo đường tuýp 1, tuýp 2, bệnh tuyến giáp và rối loạn mỡ máu.',
  3: 'Bác sĩ khám các tình trạng như viêm da cơ địa, mề đay, mụn trứng cá và nấm da, đồng thời hướng dẫn cách chăm sóc da phù hợp.',
  4: 'Khoa tiếp nhận người bệnh bị viêm mũi xoang mạn tính, viêm amidan, khàn tiếng, ù tai hoặc viêm tai giữa.',
  5: 'Bạn có thể đến khoa Mắt để kiểm tra cận thị, viễn thị, loạn thị, khám viêm kết mạc, khô mắt hoặc tầm soát tăng nhãn áp.',
  6: 'Khoa tiếp nhận người bệnh bị đau đầu, đau nửa đầu, mất ngủ kéo dài, rối loạn tiền đình hoặc đau dây thần kinh.',
};

function photoPath(id: number, role: 'banner' | 'overview') {
  const [slug, ext] = specialtyPhotos[id];
  return `/images/specialty-detail/${slug}-${role}.${ext}`;
}

function SpecialtyContent({ specialty }: { specialty: Specialty }) {
  const { scope, notes } = SPECIALTY_TAB_CONTENT[specialty.id];
  const noteIcons = [ClipboardList, Pill, FileText, NotebookPen];
  const [params] = useSearchParams();
  const section = params.get('tab');
  useEffect(() => {
    if (section === 'doctors' || section === 'notes') {
      document.getElementById('detail-panel-' + section)?.scrollIntoView();
    }
  }, [section]);

  return (
    <>
      <div className="specialty-detail__content">
        <img
          className="specialty-detail__overview"
          src={photoPath(specialty.id, 'overview')}
          alt=""
        />
        <section className="specialty-detail__main">
          <h2 className="sr-only">Phạm vi khám</h2>
          <p>{overviewText[specialty.id]}</p>
          <details>
            <summary>Chi tiết phạm vi khám</summary>
            {scope.map(({ title, items }) => (
              <div key={title}>
                <h3>{title}</h3>
                <ul className="specialty-detail__conditions">
                  {items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </details>
          <p className="specialty-detail__price">
            Phí khám <strong>{formatServicePrice(specialty.price)} / lượt</strong>
          </p>
        </section>
      </div>
      <section id="detail-panel-doctors" className="specialty-detail__section">
        <h2>Bác sĩ khoa {specialty.name}</h2>
        <DoctorResults specialtyId={specialty.id} layout="portraits" />
      </section>
      <section id="detail-panel-notes" className="specialty-detail__section">
        <h2>Chuẩn bị trước khi khám</h2>
        <ul className="specialty-detail__grid">
          {notes.map(({ title, detail }, index) => {
            const Icon = noteIcons[index];
            return (
              <li key={title} className="specialty-detail__info">
                <Icon aria-hidden="true" size={22} strokeWidth={1.6} />
                <div>
                  <h3>{title}</h3>
                  <p>{detail}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
export function SpecialtyPage() {
  const { slug } = useParams();
  const specialties = useQuery(specialtiesQuery);
  const specialty = specialties.data?.find(
    ({ id }) => SPECIALTY_PATHS[id] === `/chuyen-khoa/${slug}`,
  );
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    heading.current?.focus({ preventScroll: true });
  }, [slug]);
  return (
    <section className="specialty-detail" aria-labelledby="specialty-detail-title">
      <div className="specialty-detail__inner">
        <div className="specialty-detail__hero">
          {specialty && (
            <img
              className="specialty-detail__banner"
              src={photoPath(specialty.id, 'banner')}
              alt=""
              fetchPriority="high"
            />
          )}
          <div className="specialty-detail__copy">
            <Link className="specialty-detail__back" to="/chuyen-khoa">
              <ArrowLeft size={17} aria-hidden /> Quay lại
            </Link>
            <h1 className="site-title" ref={heading} id="specialty-detail-title" tabIndex={-1}>
              {specialty?.name ??
                (specialties.isSuccess ? 'Không tìm thấy chuyên khoa' : 'Chuyên khoa')}
            </h1>
            {specialty && <p>{specialty.shortDescription}</p>}
            {specialty && (
              <Link className="booking-button" to={schedulePath(specialty.id)}>
                <CalendarDays size={20} aria-hidden /> Đặt lịch khám
              </Link>
            )}
          </div>
        </div>
        {specialty && (
          <>
            <QuickCareBar bookingPath={schedulePath(specialty.id)} />
            <SpecialtyContent key={specialty.id} specialty={specialty} />
          </>
        )}
        {(specialties.isPending || specialties.isError) && (
          <BookingMessage
            loading={specialties.isPending}
            error={specialties.error}
            onRetry={() => void specialties.refetch()}
          />
        )}
      </div>
    </section>
  );
}
