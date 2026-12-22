import { useQuery } from '@tanstack/react-query';
import ReactMarkdown from 'react-markdown';
import { Link, useParams } from 'react-router-dom';
import { ApiError, apiClient } from '../api/client';
import type { ArticleDetail } from '../api/types';
import { Button, EmptyState } from '../components';
import { useAuth } from '../contexts/AuthContext';
import { formatShortDateVN } from '../lib/time';
import { ArticleCard } from './ArticlesPage';

export function ArticleDetailPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const article = useQuery({
    queryKey: ['articles', slug],
    queryFn: ({ signal }) =>
      apiClient.get<ArticleDetail>(`/api/articles/${encodeURIComponent(slug ?? '')}`, { signal }),
    enabled: Boolean(slug),
    retry: false,
  });
  if (!slug || (article.error instanceof ApiError && article.error.status === 404))
    return (
      <EmptyState
        title="Không tìm thấy bài viết"
        description="Bài viết không tồn tại hoặc đã được gỡ."
        action={
          <Link to="/bai-viet" className="text-forest underline">
            Về danh sách bài viết
          </Link>
        }
      />
    );
  if (article.isPending)
    return (
      <p role="status" className="p-8">
        Đang tải bài viết...
      </p>
    );
  if (article.isError)
    return (
      <div className="p-8">
        <p role="alert">
          {article.error instanceof ApiError
            ? article.error.message
            : 'Không thể tải bài viết. Vui lòng thử lại.'}
        </p>
        <Button onClick={() => void article.refetch()}>Thử lại</Button>
      </div>
    );
  const data = article.data;
  return (
    <div className="mx-auto max-w-[1100px] space-y-8 px-6 py-10">
      <Link to="/bai-viet" className="text-forest underline">
        Tất cả bài viết
      </Link>
      <article className="space-y-6">
        <header>
          <p className="text-ink-secondary">
            {data.specialty.name} · {formatShortDateVN(data.publishedAt.slice(0, 10))}
          </p>
          <h1 className="mt-2 text-heading-32 text-forest">{data.title}</h1>
        </header>
        <img
          src={data.coverImageUrl}
          alt=""
          className="max-h-[500px] w-full rounded-lg object-cover"
        />
        <div className="space-y-4 text-body-16 [&_h2]:mt-6 [&_h2]:text-heading-24 [&_h3]:text-heading-20 [&_li]:ml-5 [&_li]:list-disc [&_p]:my-4">
          <ReactMarkdown>{data.content}</ReactMarkdown>
        </div>
        <p className="font-semibold">Đội ngũ SERELLE</p>
        <p className="text-ink-secondary">
          Nội dung chỉ để tham khảo, không thay thế chẩn đoán của bác sĩ.
        </p>
        <Link
          to={
            user?.role === 'PATIENT'
              ? `/dat-lich/chuyen-khoa?specialtyId=${data.specialty.id}`
              : '/dang-nhap'
          }
          className="inline-block rounded-full bg-forest px-6 py-3 text-ink-on-brand"
        >
          Đặt lịch khám
        </Link>
      </article>
      {data.relatedArticles.length > 0 && (
        <section>
          <h2 className="mb-4 text-heading-24 text-forest">Bài viết liên quan</h2>
          <div className="grid grid-cols-3 gap-5">
            {data.relatedArticles.map((item) => (
              <ArticleCard key={item.id} article={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
