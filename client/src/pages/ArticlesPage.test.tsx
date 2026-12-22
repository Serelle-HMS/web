import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Article, ArticleDetail, Specialty } from '../api/types';
import { apiError } from '../test/mockApi';
import { renderWithProviders } from '../test/render';
import { ArticleDetailPage } from './ArticleDetailPage';
import { ArticlesPage } from './ArticlesPage';

const specialty: Specialty = {
  id: 1,
  name: 'Nội khoa',
  shortDescription: '',
  price: 100000,
  scope: [],
  note: '',
  doctors: [],
};
const article: Article = {
  id: 1,
  slug: 'bai-viet',
  title: 'Bài viết sức khỏe',
  excerpt: 'Giới thiệu',
  coverImageUrl: '/cover.jpg',
  specialty: { id: 1, name: 'Nội khoa' },
  readingMinutes: 3,
  publishedAt: '2026-12-01',
  isFeatured: true,
};
const detail: ArticleDetail = {
  ...article,
  content: '## Nội dung\n\nThông tin bài viết.',
  specialty: { id: 1, name: 'Nội khoa', price: 100000, doctors: [] },
  relatedArticles: [],
};

describe('ArticlesPage', () => {
  it('shows the featured article and counts from the API to guests', async () => {
    const { user } = renderWithProviders(<ArticlesPage />, {
      route: '/bai-viet',
      api: {
        'GET /api/articles': {
          body: {
            counts: { all: 3, bySpecialty: [{ specialtyId: 1, count: 2 }] },
            items: [article],
          },
        },
        'GET /api/specialties': { body: [specialty] },
      },
    });
    expect(await screen.findByRole('link', { name: /Bài viết sức khỏe/ })).toHaveAttribute(
      'href',
      '/bai-viet/bai-viet',
    );
    await user.click(screen.getByRole('button', { name: 'Nội khoa (2)' }));
    expect(screen.getByRole('button', { name: 'Nội khoa (2)' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
  it('renders markdown and sends guests to login', async () => {
    renderWithProviders(<ArticleDetailPage />, {
      route: '/bai-viet/bai-viet',
      path: '/bai-viet/:slug',
      api: { 'GET /api/articles/bai-viet': { body: detail } },
    });
    expect(await screen.findByRole('heading', { name: 'Nội dung' })).toBeInTheDocument();
    expect(screen.getByText('Đội ngũ SERELLE')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Đặt lịch khám' })).toHaveAttribute(
      'href',
      '/dang-nhap',
    );
  });
  it('provides a return link for a missing article', async () => {
    renderWithProviders(<ArticleDetailPage />, {
      route: '/bai-viet/missing',
      path: '/bai-viet/:slug',
      api: { 'GET /api/articles/missing': apiError(404, 'NOT_FOUND') },
    });
    expect(await screen.findByRole('link', { name: 'Về danh sách bài viết' })).toHaveAttribute(
      'href',
      '/bai-viet',
    );
  });
  it('hides previous articles while the specialty filter is loading', async () => {
    let finish: (() => void) | undefined;
    const counts = { all: 1, bySpecialty: [{ specialtyId: 1, count: 1 }] };
    const { user } = renderWithProviders(<ArticlesPage />, {
      route: '/bai-viet',
      api: {
        'GET /api/specialties': { body: [specialty] },
        'GET /api/articles': ({ url }) =>
          new URL(url, 'http://localhost').searchParams.has('specialtyId')
            ? new Promise((resolve) => {
                finish = () => resolve({ body: { counts, items: [] } });
              })
            : { body: { counts, items: [article] } },
      },
    });
    expect(await screen.findByRole('link', { name: /Bài viết sức khỏe/ })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Nội khoa (1)' }));
    expect(screen.getByRole('status')).toHaveTextContent('Đang tải bài viết');
    expect(screen.queryByRole('link', { name: /Bài viết sức khỏe/ })).not.toBeInTheDocument();
    finish?.();
    expect(await screen.findByRole('heading', { name: 'Chưa có bài viết' })).toBeInTheDocument();
  });
});
