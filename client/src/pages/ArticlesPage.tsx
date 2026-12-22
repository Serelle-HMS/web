import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { ApiError, apiClient } from '../api/client';
import type { Article, ArticleListResponse, Specialty } from '../api/types';
import { Button, EmptyState } from '../components';
import { formatShortDateVN } from '../lib/time';

export function ArticleCard({ article }: { article: Article }) {
  return (
    <article className="overflow-hidden rounded-lg border border-line bg-surface">
      <Link to={`/bai-viet/${encodeURIComponent(article.slug)}`}>
        <img src={article.coverImageUrl} alt="" className="h-48 w-full object-cover" />
        <div className="space-y-2 p-5">
          <p className="text-body-14 text-ink-secondary">
            {article.specialty.name} · {formatShortDateVN(article.publishedAt.slice(0, 10))}
          </p>
          <h2 className="text-heading-20 text-forest">{article.title}</h2>
          <p className="text-body-14 text-ink-secondary">{article.excerpt}</p>
          <p className="text-body-14">{article.readingMinutes} phút đọc</p>
        </div>
      </Link>
    </article>
  );
}

export function ArticlesPage() {
  const [params, setParams] = useSearchParams();
  const specialtyId = params.get('specialtyId') ?? '';
  const articles = useQuery({
    queryKey: ['articles', { specialtyId }],
    queryFn: ({ signal }) =>
      apiClient.get<ArticleListResponse>(
        `/api/articles${specialtyId ? `?${new URLSearchParams({ specialtyId })}` : ''}`,
        { signal },
      ),
    placeholderData: keepPreviousData,
    retry: false,
  });
  const specialties = useQuery({
    queryKey: ['specialties'],
    queryFn: ({ signal }) => apiClient.get<Specialty[]>('/api/specialties', { signal }),
    retry: false,
  });
  const error = articles.error ?? specialties.error;
  if (articles.isPending || specialties.isPending)
    return (
      <p role="status" className="p-8">
        Đang tải bài viết...
      </p>
    );
  if (error || !articles.data || !specialties.data)
    return (
      <div className="p-8">
        <p role="alert">
          {error instanceof ApiError ? error.message : 'Không thể tải bài viết. Vui lòng thử lại.'}
        </p>
        <Button
          onClick={() => {
            void articles.refetch();
            void specialties.refetch();
          }}
        >
          Thử lại
        </Button>
      </div>
    );
  const { counts, items } = articles.data;
  const featured = items.find((item) => item.isFeatured);
  return (
    <div className="mx-auto max-w-[1200px] space-y-8 px-6 py-10">
      <header>
        <h1 className="text-heading-32 text-forest">Bài viết sức khỏe</h1>
        <p className="mt-2 text-ink-secondary">Thông tin sức khỏe từ đội ngũ SERELLE.</p>
      </header>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          aria-pressed={!specialtyId}
          onClick={() => setParams({})}
          className="rounded-full border border-line px-4 py-2"
        >
          Tất cả ({counts.all})
        </button>
        {specialties.data.map((specialty) => (
          <button
            key={specialty.id}
            type="button"
            aria-pressed={specialtyId === String(specialty.id)}
            onClick={() => setParams({ specialtyId: String(specialty.id) })}
            className="rounded-full border border-line px-4 py-2 aria-pressed:bg-sage"
          >
            {specialty.name} (
            {counts.bySpecialty.find((entry) => entry.specialtyId === specialty.id)?.count ?? 0})
          </button>
        ))}
      </div>
      {articles.isPlaceholderData ? (
        <p role="status">Đang tải bài viết...</p>
      ) : !items.length ? (
        <EmptyState title="Chưa có bài viết" description="Hiện không có bài viết phù hợp." />
      ) : (
        <>
          {featured && (
            <section>
              <h2 className="mb-4 text-heading-24 text-forest">Bài viết nổi bật</h2>
              <ArticleCard article={featured} />
            </section>
          )}
          <section>
            <h2 className="mb-4 text-heading-24 text-forest">Bài viết</h2>
            <div className="grid grid-cols-3 gap-5">
              {items
                .filter((item) => item.id !== featured?.id)
                .map((item) => (
                  <ArticleCard key={item.id} article={item} />
                ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
