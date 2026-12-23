import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { CareBanner } from '../components/CareBanner';
import { EmptyState } from '../components';
import { ListingPagination } from '../components/ListingPagination';
import { ServiceCard } from '../components/ServiceCard';
import { ServiceCatalogFilter, type ServiceFilters } from '../components/ServiceCatalogFilter';
import { specialtiesQuery } from '../lib/clinicDoctors';
import { healthPackagesQuery, PACKAGE_CONSULTATION_PHOTO } from '../lib/health-packages';
import { normalizeSearchText } from '../lib/normalizeSearchText';
import { paginate } from '../lib/paginate';
import {
  packageService,
  serviceTypes,
  specialtyService,
  type ServiceType,
} from '../lib/serviceCatalog';
import { BookingMessage } from './BookingFrame';
import './PackagesPage.css';

function catalogParams(type: ServiceType, { specialty, query }: ServiceFilters) {
  const params = new URLSearchParams();
  if (type !== 'all') params.set('type', type);
  if (specialty) params.set('specialty', specialty);
  if (query) params.set('q', query);
  return params;
}

export function PackagesPage() {
  const { hash } = useLocation();
  const [params, setParams] = useSearchParams();
  const specialties = useQuery(specialtiesQuery);
  const packages = useQuery(healthPackagesQuery);
  const legacyType =
    hash === '#kham-theo-chuyen-khoa'
      ? 'specialty'
      : hash === '#package-catalog-list'
        ? 'package'
        : undefined;
  const type =
    serviceTypes.find(({ value }) => value === params.get('type'))?.value ?? legacyType ?? 'all';

  useEffect(() => {
    if (legacyType) document.getElementById('service-catalog')?.scrollIntoView();
  }, [legacyType]);

  const packageServices = (packages.data ?? []).map(packageService);
  const singleVisits = (specialties.data ?? []).map(specialtyService);
  const services = [
    ...packageServices.flatMap((service, index) =>
      singleVisits[index] ? [service, singleVisits[index]] : [service],
    ),
    ...singleVisits.slice(packageServices.length),
  ];
  const specialtyOptions = [...new Set(services.flatMap((service) => service.specialties))].sort(
    (a, b) => a.localeCompare(b, 'vi'),
  );
  const filters: ServiceFilters = {
    specialty: params.get('specialty') ?? '',
    query: params.get('q') ?? '',
  };
  const query = normalizeSearchText(filters.query);
  const visible = services.filter(
    (service) =>
      (type === 'all' || service.type === type) &&
      (!filters.specialty || service.specialties.includes(filters.specialty)) &&
      service.searchText.includes(query),
  );
  const results = paginate(visible, params.get('page'), 8);
  const returnSearch = catalogParams(type, filters);
  if (results.page > 1) returnSearch.set('page', String(results.page));
  const usesSpecialties = type !== 'package';
  const usesPackages = type !== 'specialty';
  const loading =
    (usesSpecialties && specialties.isPending) || (usesPackages && packages.isPending);
  const failedQuery =
    usesPackages && packages.isError
      ? packages
      : usesSpecialties && specialties.isError
        ? specialties
        : undefined;

  return (
    <section aria-labelledby="directory-title" className="package-catalog">
      <CareBanner title="Gói khám" photo="packages" imageSrc={PACKAGE_CONSULTATION_PHOTO}>
        So sánh nội dung và chi phí của từng gói sức khỏe hoặc lượt khám chuyên khoa.
      </CareBanner>
      <section aria-label="Danh mục dịch vụ" id="service-catalog" className="listing-results">
        <nav className="service-catalog__tabs" aria-label="Loại dịch vụ">
          {serviceTypes.map(({ value, label }) => (
            <Link
              key={value}
              to={{ search: catalogParams(value, filters).toString() }}
              aria-current={type === value ? 'true' : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
        <ServiceCatalogFilter
          value={filters}
          specialties={specialtyOptions}
          onApply={(next) => setParams(catalogParams(type, next))}
        />
        <div id="package-results" className="listing-results">
          {loading || failedQuery ? (
            <div className="service-catalog__status">
              <BookingMessage
                loading={loading}
                error={failedQuery?.error}
                onRetry={failedQuery ? () => void failedQuery.refetch() : undefined}
              />
            </div>
          ) : null}
          {!loading &&
            (results.items.length ? (
              <>
                <ul className="service-grid">
                  {results.items.map((service) => (
                    <ServiceCard
                      key={service.to}
                      service={service}
                      catalogSearch={returnSearch.toString()}
                    />
                  ))}
                </ul>
                <ListingPagination
                  page={results.page}
                  totalPages={results.totalPages}
                  resultsId="package-results"
                />
              </>
            ) : (
              !failedQuery && (
                <EmptyState
                  title="Không tìm thấy dịch vụ"
                  description="Thử từ khóa khác hoặc chọn tất cả chuyên khoa."
                />
              )
            ))}
        </div>
      </section>
    </section>
  );
}
