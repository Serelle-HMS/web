import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Coins,
  Microscope,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import { DetailHero } from '../components/DetailHero';
import { DoctorResults } from '../components/DoctorResults';
import { EmptyState } from '../components';
import { ServiceCard } from '../components/ServiceCard';
import { specialtiesQuery } from '../lib/clinicDoctors';
import { formatServicePrice, healthPackagesQuery } from '../lib/health-packages';
import { normalizeSearchText } from '../lib/normalizeSearchText';
import { packageService } from '../lib/serviceCatalog';
import { SPECIALTY_PATHS } from '../lib/specialty-paths';
import { BookingMessage } from './BookingFrame';
import './PackagesPage.css';
import './PackageDetailPage.css';

const clinicStrengths = [
  {
    icon: Users,
    title: 'Đội ngũ bác sĩ chuyên khoa',
    detail: 'Thăm khám trực tiếp cùng bác sĩ chuyên khoa, tư vấn cặn kẽ từng chỉ số lâm sàng.',
  },
  {
    icon: ClipboardCheck,
    title: 'Danh mục khám khoa học',
    detail: 'Các bước xét nghiệm và chẩn đoán hình ảnh được sắp xếp liền mạch trong một buổi.',
  },
  {
    icon: Microscope,
    title: 'Thiết bị chẩn đoán đồng bộ',
    detail:
      'Quy trình xét nghiệm máu, nước tiểu, siêu âm và X-quang thực hiện ngay tại phòng khám.',
  },
  {
    icon: ShieldCheck,
    title: 'Lưu trữ hồ sơ an toàn',
    detail: 'Kết quả khám và lịch sử sức khỏe được lưu trực tuyến thuận tiện cho lần tái khám.',
  },
] as const;

export function PackageDetailPage() {
  const { slug } = useParams();
  const { state } = useLocation();
  const legacySpecialty = Object.values(SPECIALTY_PATHS).includes('/chuyen-khoa/' + slug);
  const packages = useQuery({ ...healthPackagesQuery, enabled: !legacySpecialty });
  const specialtiesQueryResult = useQuery(specialtiesQuery);
  const healthPackage = packages.data?.find((item) => item.slug === slug);
  const catalogSearch = typeof state?.catalogSearch === 'string' ? state.catalogSearch : '';
  const catalog = { pathname: '/goi-kham', search: catalogSearch ? '?' + catalogSearch : '' };

  if (legacySpecialty) return <Navigate to={catalog} replace />;

  if (packages.isPending || (packages.isError && !packages.data)) {
    return (
      <section className="package-detail">
        <div className="package-detail__container py-12">
          <BookingMessage
            loading={packages.isPending}
            error={packages.error}
            onRetry={() => void packages.refetch()}
          />
        </div>
      </section>
    );
  }

  if (!healthPackage) {
    return (
      <section className="package-detail">
        <div className="package-detail__container py-12">
          <EmptyState
            title="Không tìm thấy gói khám"
            description="Quay lại danh sách để xem các gói khám hiện có."
            action={
              <Link className="booking-button" to={catalog}>
                Tất cả gói khám
              </Link>
            }
          />
        </div>
      </section>
    );
  }

  const {
    name,
    description,
    audience,
    items,
    specialties,
    price: amount,
    photo,
    originalPhoto,
  } = healthPackage;
  const price = amount === null ? null : formatServicePrice(amount);
  const packageBookingTo = `/dat-lich/chuyen-khoa?packageId=${encodeURIComponent(healthPackage.slug)}`;
  const related = (packages.data ?? [])
    .filter((item) => item.slug !== healthPackage.slug)
    .slice(0, 3)
    .map(packageService);

  const matchedSpecialty = (specialtiesQueryResult.data ?? []).find((item) =>
    specialties.some((pkgSpec) => normalizeSearchText(pkgSpec) === normalizeSearchText(item.name)),
  );

  return (
    <article aria-labelledby="package-detail-title" className="package-detail booking-flow">
      <DetailHero
        photo={
          slug === 'tam-soat-phoi'
            ? { src: '/images/packages/lung-screening.webp', position: 'center 49%' }
            : { src: photo, srcSet: `${photo} 880w, ${originalPhoto.src} ${originalPhoto.width}w` }
        }
      >
        <h1 className="site-title" id="package-detail-title">
          {name}
        </h1>
        <p>{description}</p>
      </DetailHero>

      <div className="package-detail__container">
        <div className="package-detail__layout">
          <aside className="package-detail__summary" aria-labelledby="package-price-title">
            <h2 id="package-price-title">{name}</h2>
            <dl>
              <div>
                <dt>
                  <Users aria-hidden="true" size={16} /> Đối tượng
                </dt>
                <dd>{audience}</dd>
              </div>
              <div>
                <dt>
                  <CheckCircle2 aria-hidden="true" size={16} /> Phạm vi
                </dt>
                <dd>{items.length} hạng mục</dd>
              </div>
              <div>
                <dt>
                  <Coins aria-hidden="true" size={16} /> Giá gói
                </dt>
                <dd className="package-detail__price-val">{price ?? 'Liên hệ tư vấn'}</dd>
              </div>
            </dl>
            <Link className="booking-button" to={packageBookingTo}>
              Đặt lịch gói khám <ArrowRight aria-hidden="true" size={18} />
            </Link>
          </aside>

          <div className="package-detail__content">
            <section aria-labelledby="package-intro-title">
              <h2 id="package-intro-title">Giới thiệu</h2>
              <p>{description}</p>
              <dl className="package-detail__meta-strip">
                <div>
                  <dt>Đối tượng áp dụng</dt>
                  <dd>{audience}</dd>
                </div>
                <div>
                  <dt>Chuyên khoa liên quan</dt>
                  <dd>{specialties.join(', ')}</dd>
                </div>
              </dl>
            </section>

            <section aria-labelledby="package-scope-title">
              <h2 id="package-scope-title">Gói khám bao gồm</h2>
              <div className="package-detail__table-wrap">
                <table className="package-detail__scope" aria-labelledby="package-scope-title">
                  <thead>
                    <tr>
                      <th scope="col">STT</th>
                      <th scope="col">Hạng mục khám &amp; xét nghiệm</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, index) => (
                      <tr key={item}>
                        <td>{index + 1}</td>
                        <td>{item}</td>
                      </tr>
                    ))}
                  </tbody>
                  {price && (
                    <tfoot>
                      <tr>
                        <td colSpan={2}>
                          <div className="package-detail__table-total">
                            <span>Giá gói</span>
                            <strong>{price}</strong>
                          </div>
                        </td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </section>

            <section aria-labelledby="package-why-title">
              <h2 id="package-why-title">Tại sao chọn SERELLE?</h2>
              <ul className="package-detail__why-list">
                {clinicStrengths.map(({ icon: Icon, title, detail }) => (
                  <li key={title} className="package-detail__why-item">
                    <span className="package-detail__why-icon">
                      <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <div>
                      <h3>{title}</h3>
                      <p>{detail}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </div>

      <section
        className="package-detail__band package-detail__band--tinted package-detail__related"
        aria-labelledby="package-related-title"
      >
        <div className="package-detail__container">
          <h2 id="package-related-title">Gói khám khác</h2>
          <ul className="service-grid">
            {related.map((item) => (
              <ServiceCard key={item.to} service={item} catalogSearch={catalogSearch} />
            ))}
          </ul>
          <div className="package-detail__band-actions">
            <Link className="booking-button" to={packageBookingTo}>
              <CalendarDays size={18} aria-hidden="true" /> Đặt lịch gói khám
            </Link>
            <Link className="booking-button booking-button--outline" to={catalog}>
              Tất cả gói khám <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section
        className="package-detail__band package-detail__doctors"
        aria-labelledby="package-doctors-title"
      >
        <div className="package-detail__container">
          <h2 id="package-doctors-title">Đội ngũ bác sĩ tận tâm</h2>
          <DoctorResults specialtyId={matchedSpecialty?.id} layout="portraits" />
        </div>
      </section>
    </article>
  );
}
