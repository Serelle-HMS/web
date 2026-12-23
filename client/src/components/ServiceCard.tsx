import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { CatalogService } from '../lib/serviceCatalog';
import { formatServicePrice } from '../lib/health-packages';

export function ServiceCard({
  service,
  catalogSearch = '',
}: {
  service: CatalogService;
  catalogSearch?: string;
}) {
  const { name, price, description, photo, to, type } = service;
  const specialty = type === 'specialty';
  const action = specialty ? 'Đặt lịch khám' : 'Xem chi tiết';

  return (
    <li className="service-card" data-service-type={type}>
      <Link
        className="service-card__link"
        to={to}
        state={specialty ? undefined : { catalogSearch }}
        aria-label={action + ' ' + name}
      >
        <div className="service-card__media">
          <img src={photo} loading="lazy" alt="" />
        </div>
        <div className="service-card__body">
          <p className="service-card__price">
            {price === null ? (
              'Chưa công bố giá'
            ) : (
              <>
                <strong>{formatServicePrice(price)}</strong>
                {specialty && <span> / lượt</span>}
              </>
            )}
          </p>
          <h3>{name}</h3>
          <p className="service-card__description">{description}</p>
          <span className="service-card__more">
            {action} <ArrowRight size={16} aria-hidden="true" />
          </span>
        </div>
      </Link>
    </li>
  );
}
