import { ChevronRight, House } from 'lucide-react';
import { Link, type To } from 'react-router-dom';
import './DetailBreadcrumb.css';

export function DetailBreadcrumb({
  parent,
  current,
}: {
  parent: { label: string; to: To };
  current?: string;
}) {
  return (
    <nav className="detail-breadcrumb" aria-label="Đường dẫn">
      <ol>
        <li>
          <Link to="/">
            <House size={15} aria-hidden="true" /> Trang chủ
          </Link>
        </li>
        <li>
          <ChevronRight size={14} aria-hidden="true" />
          <Link to={parent.to}>{parent.label}</Link>
        </li>
        {current && (
          <li>
            <ChevronRight size={14} aria-hidden="true" />
            <span aria-current="page">{current}</span>
          </li>
        )}
      </ol>
    </nav>
  );
}
