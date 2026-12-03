import { useSearchParams } from 'react-router-dom';

export interface PlaceholderPageProps {
  code: string;
  title: string;
}

export function PlaceholderPage({ code, title }: PlaceholderPageProps) {
  const [searchParams] = useSearchParams();
  const dateParam = searchParams.get('date');
  const queryParam = searchParams.get('q');

  return (
    <div className="mx-auto w-full max-w-[1200px] px-6 py-10">
      <section className="rounded-lg border border-line bg-surface p-8">
        <span className="inline-flex h-6 items-center rounded-full bg-jade-soft px-2.5 text-caption-12-medium text-jade-text">
          {code}
        </span>
        <h1 className="mt-3 text-heading-32 text-forest">{title}</h1>
        <p className="mt-2 text-body-14 text-ink-secondary">
          Trang khung sẵn cho chức năng {code}. Giao diện chi tiết sẽ được hoàn thiện theo Figma.
        </p>
        {dateParam && (
          <p className="mt-2 text-caption-12 text-ink-secondary">Ngày đang xem: {dateParam}</p>
        )}
        {queryParam && (
          <p className="mt-2 text-caption-12 text-ink-secondary">Từ khóa tìm kiếm: {queryParam}</p>
        )}
      </section>
    </div>
  );
}
