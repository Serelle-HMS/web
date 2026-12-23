import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import './ListingPagination.css';

export function ListingPagination({
  page,
  totalPages,
  resultsId,
}: {
  page: number;
  totalPages: number;
  resultsId: string;
}) {
  const [params] = useSearchParams();
  if (totalPages <= 1) return null;

  function destination(number: number) {
    const next = new URLSearchParams(params);
    if (number > 1) next.set('page', String(number));
    else next.delete('page');
    return { search: next.toString(), hash: '#' + resultsId };
  }

  function onPaginate() {
    requestAnimationFrame(() => document.getElementById(resultsId)?.scrollIntoView());
  }

  return (
    <nav aria-label="Phân trang" className="listing-pagination">
      {page > 1 && (
        <Link to={destination(page - 1)} onClick={onPaginate} aria-label="Trang trước">
          <ArrowLeft size={18} aria-hidden="true" />
        </Link>
      )}
      {Array.from({ length: totalPages }, (_, index) => {
        const number = index + 1;
        return (
          <Link
            key={number}
            to={destination(number)}
            onClick={onPaginate}
            aria-label={`Trang ${number}`}
            aria-current={number === page ? 'page' : undefined}
          >
            {number}
          </Link>
        );
      })}
      {page < totalPages && (
        <Link to={destination(page + 1)} onClick={onPaginate} aria-label="Trang sau">
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
      )}
    </nav>
  );
}
