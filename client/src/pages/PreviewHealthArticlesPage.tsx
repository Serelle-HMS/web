import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, BookOpen, CalendarDays, Clock, Search } from 'lucide-react';
import type { FormEvent } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { UI_PREVIEW as USE_MOCKS } from '../api/uiPreview';
import { CareBanner } from '../components/CareBanner';
import { EmptyState } from '../components';
import { ListingPagination } from '../components/ListingPagination';
import { HEALTH_ARTICLES_CATALOG, type HealthArticleItem } from '../lib/healthArticlesCatalog';
import { normalizeSearchText } from '../lib/normalizeSearchText';
import { paginate } from '../lib/paginate';
import './HealthArticlesPage.css';

function usePublishedHealthArticles(): HealthArticleItem[] {
  const { data } = useQuery({
    queryKey: ['public', 'articles'],
    queryFn: ({ signal }) => api.get<HealthArticleItem[]>('/api/articles', { signal }),
    enabled: USE_MOCKS,
    initialData: HEALTH_ARTICLES_CATALOG,
    staleTime: 30_000,
  });
  return data;
}

const publishedDate = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'Asia/Ho_Chi_Minh',
});

function ArticleCover({ article }: { article: HealthArticleItem }) {
  return (
    <div className="health-story__cover">
      <img
        src={article.coverImageUrl}
        alt=""
        loading="eager"
        decoding="async"
        className="size-full object-cover"
      />
    </div>
  );
}

function ArticleDate({ article }: { article: HealthArticleItem }) {
  return (
    <time dateTime={article.publishedAt.slice(0, 10)}>
      {publishedDate.format(new Date(article.publishedAt))}
    </time>
  );
}

function ArticlePreview({
  article,
  placement = 'grid',
  librarySearch,
}: {
  article: HealthArticleItem;
  placement?: 'grid' | 'lead' | 'compact';
  librarySearch?: string;
}) {
  return (
    <article className={`health-story health-story--${placement}`}>
      <Link
        className="health-story__link"
        aria-label={'Xem thêm về ' + article.title}
        to={`/bai-viet/${article.slug}`}
        state={librarySearch ? { librarySearch } : undefined}
      >
        <ArticleCover article={article} />
        <div className="health-story__body">
          <div className="health-story__meta">
            <span className="health-story__tag">{article.category}</span>
            {placement !== 'compact' && <ArticleDate article={article} />}
            <span className="health-story__time">{article.readingMinutes} phút đọc</span>
          </div>
          <h3>{article.title}</h3>
          {placement !== 'compact' && <p className="health-story__excerpt">{article.excerpt}</p>}
          <span className="health-story__more">
            Xem thêm <ArrowRight size={16} aria-hidden="true" />
          </span>
        </div>
      </Link>
    </article>
  );
}

export function HealthArticleHighlights() {
  const articles = usePublishedHealthArticles();
  const [lead, ...remaining] = articles.filter((item) => item.isFeatured);
  if (!lead) return null;

  return (
    <div className="health-highlights">
      <ArticlePreview article={lead} placement="lead" />
      <div className="health-highlights__list">
        {remaining.slice(0, 3).map((article) => (
          <ArticlePreview key={article.slug} article={article} placement="compact" />
        ))}
      </div>
    </div>
  );
}

function HealthArticleLibrary() {
  const articles = usePublishedHealthArticles();
  const featured = articles.filter((item) => item.isFeatured);
  const categories = [...new Set(articles.map((item) => item.category))];
  const [params, setParams] = useSearchParams();
  const category = categories.find((item) => item === params.get('category')) ?? '';
  const search = params.get('q') ?? '';
  const query = normalizeSearchText(search);
  const filtered = articles.filter(
    (article) =>
      (!category || article.category === category) &&
      normalizeSearchText(
        [article.title, article.excerpt, article.content, article.specialtyName].join(' '),
      ).includes(query),
  );
  const results = paginate(filtered, params.get('page'), 8);
  const showHighlights = !category && !query && results.page === 1 && featured.length > 0;

  function apply(nextQuery: string, nextCategory: string) {
    const next = new URLSearchParams();
    if (nextQuery) next.set('q', nextQuery);
    if (nextCategory) next.set('category', nextCategory);
    setParams(next);
  }

  function searchArticles(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    apply(String(new FormData(event.currentTarget).get('q') ?? '').trim(), category);
  }

  return (
    <section className="health-library" aria-labelledby="directory-title">
      <CareBanner title="Góc sức khỏe" photo="reading">
        Kiến thức y khoa dễ hiểu giúp bạn chuẩn bị buổi khám, hiểu rõ chỉ số xét nghiệm và chăm sóc
        chủ động mỗi ngày.
      </CareBanner>

      <div className="health-library__container">
        <form
          role="search"
          aria-label="Tìm bài viết"
          className="health-search"
          onSubmit={searchArticles}
          key={search}
        >
          <label className="health-search__field">
            <span className="sr-only">Từ khóa bài viết</span>
            <Search size={19} aria-hidden="true" />
            <input
              type="search"
              name="q"
              placeholder="Tìm chủ đề sức khỏe, triệu chứng hoặc hướng dẫn khám…"
              defaultValue={search}
            />
          </label>
          <button type="submit" className="booking-button health-search__submit">
            Tìm kiếm
          </button>
        </form>

        <section
          aria-labelledby="health-results-title"
          id="health-results"
          className="health-library__section"
        >
          <h2 id="health-results-title" className="sr-only">
            Bài viết sức khỏe
          </h2>

          <fieldset className="health-library__topics">
            <legend className="sr-only">Chủ đề bài viết</legend>
            {['', ...categories].map((item) => (
              <label key={item || 'all'}>
                <input
                  className="sr-only"
                  type="radio"
                  name="health-category"
                  checked={category === item}
                  onChange={() => apply(search, item)}
                />
                <span>{item || 'Tất cả bài viết'}</span>
              </label>
            ))}
          </fieldset>

          {showHighlights && (
            <div className="health-library__featured">
              <h2 className="health-library__subhead">Bài viết nổi bật</h2>
              <HealthArticleHighlights />
            </div>
          )}

          <div className="health-library__all">
            <h2 className="health-library__subhead">
              {category
                ? category
                : query
                  ? `Kết quả tìm kiếm (${filtered.length})`
                  : 'Tất cả bài viết'}
            </h2>
            {results.items.length ? (
              <>
                <div className="health-library__grid">
                  {results.items.map((article) => (
                    <ArticlePreview
                      key={article.slug}
                      article={article}
                      librarySearch={params.toString()}
                    />
                  ))}
                </div>
                <ListingPagination
                  page={results.page}
                  totalPages={results.totalPages}
                  resultsId="health-results"
                />
              </>
            ) : (
              <EmptyState
                title="Không tìm thấy bài viết phù hợp"
                description="Thử từ khóa ngắn hơn hoặc chọn lại tất cả chủ đề."
                action={
                  <button type="button" className="booking-button" onClick={() => apply('', '')}>
                    Xem tất cả bài viết
                  </button>
                }
              />
            )}
          </div>
        </section>
      </div>
    </section>
  );
}

function ArticleRichBody({ content }: { content: string }) {
  const blocks = content.split('\n\n');
  return (
    <div className="health-article-prose">
      {blocks.map((block, index) => {
        if (block.startsWith('## ')) {
          return <h2 key={index}>{block.replace(/^##\s+/, '')}</h2>;
        }
        return <p key={index}>{block}</p>;
      })}
    </div>
  );
}

export function HealthArticlesPage() {
  const articles = usePublishedHealthArticles();
  const { slug } = useParams();
  const { state } = useLocation();
  if (!slug) return <HealthArticleLibrary />;

  const article = articles.find((item) => item.slug === slug);
  const librarySearch = typeof state?.librarySearch === 'string' ? state.librarySearch : '';
  const related = articles.filter((item) => item.slug !== slug).slice(0, 3);

  return (
    <div className="health-article-page">
      <div className="health-article-shell">
        <Link to={{ pathname: '/bai-viet', search: librarySearch }} className="health-article-back">
          <ArrowLeft size={17} aria-hidden="true" />
          Quay lại Góc sức khỏe
        </Link>

        {article ? (
          <article className="health-article-main">
            <header className="health-article-header">
              <div className="health-article-header__meta">
                <span className="health-story__tag">{article.category}</span>
                <span className="health-article-meta-item">
                  <CalendarDays size={15} aria-hidden="true" />
                  <ArticleDate article={article} />
                </span>
                <span className="health-article-meta-item">
                  <Clock size={15} aria-hidden="true" />
                  {article.readingMinutes} phút đọc
                </span>
              </div>
              <h1 className="site-title">{article.title}</h1>
              <p className="health-article-lead">{article.excerpt}</p>
              {article.authorLabel && (
                <p className="health-article-author">
                  <BookOpen size={15} aria-hidden="true" />
                  {article.authorLabel}
                </p>
              )}
            </header>

            <div className="health-article-cover">
              <img src={article.coverImageUrl} alt="" />
            </div>

            <ArticleRichBody content={article.content} />

            <aside className="health-article-cta">
              <div>
                <h2>Cần trao đổi trực tiếp với bác sĩ {article.specialtyName}?</h2>
                <p>
                  Đặt lịch khám trước để lựa chọn khung giờ thuận tiện và không phải chờ đợi tại
                  quầy tiếp nhận.
                </p>
              </div>
              <div className="health-article-cta__actions">
                <Link className="booking-button" to="/dat-lich/chuyen-khoa">
                  Đặt lịch khám <ArrowRight size={17} aria-hidden="true" />
                </Link>
                {article.category === 'Kết quả & Đơn thuốc' && (
                  <Link className="booking-button health-article-cta__secondary" to="/ket-qua-kham">
                    Xem kết quả khám
                  </Link>
                )}
              </div>
            </aside>
          </article>
        ) : (
          <EmptyState
            title="Không tìm thấy bài viết"
            description="Bài viết bạn tìm kiếm hiện không tồn tại hoặc đã được chuyển."
            action={
              <Link className="booking-button" to="/bai-viet">
                Về Góc sức khỏe
              </Link>
            }
          />
        )}
      </div>

      {article && related.length > 0 && (
        <section className="health-article-related" aria-labelledby="related-articles-title">
          <div className="health-article-related__inner">
            <h2 id="related-articles-title">Bài viết liên quan</h2>
            <div className="health-library__grid health-library__grid--3">
              {related.map((item) => (
                <ArticlePreview key={item.slug} article={item} librarySearch={librarySearch} />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
